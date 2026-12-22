-- 買餸 app: Supabase schema, row-level security and storage.
-- Run once in Supabase: SQL Editor → New query → paste → Run.
-- Every user can only read and write their own rows (RLS on user_id = auth.uid()).

-- ---------- Profiles ----------
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  username text,
  display_name text,
  avatar text,                     -- 'preset:🐱:#efe6d6' or 'path:<storage path>'
  updated_at timestamptz not null default now()
);
-- usernames unique, case-insensitive
create unique index if not exists profiles_username_key on public.profiles (lower(username));

alter table public.profiles enable row level security;
drop policy if exists "own profile select" on public.profiles;
drop policy if exists "own profile insert" on public.profiles;
drop policy if exists "own profile update" on public.profiles;
create policy "own profile select" on public.profiles for select using (id = auth.uid());
create policy "own profile insert" on public.profiles for insert with check (id = auth.uid());
create policy "own profile update" on public.profiles for update using (id = auth.uid()) with check (id = auth.uid());

-- Create a profile row when someone signs up (email or Google).
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  wanted text := nullif(trim(new.raw_user_meta_data ->> 'username'), '');
begin
  if wanted is not null and exists (select 1 from public.profiles where lower(username) = lower(wanted)) then
    wanted := null;  -- taken: user picks another one in 個人資料
  end if;
  insert into public.profiles (id, username, display_name, avatar)
  values (
    new.id,
    wanted,
    coalesce(new.raw_user_meta_data ->> 'display_name', new.raw_user_meta_data ->> 'full_name', split_part(new.email, '@', 1)),
    'preset:🐱:#efe6d6'
  )
  on conflict (id) do nothing;
  return new;
end $$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- Lets the sign-up form check a username without exposing other profiles.
create or replace function public.username_available(p_username text)
returns boolean language sql security definer set search_path = public stable as $$
  select not exists (
    select 1 from public.profiles
    where lower(username) = lower(trim(p_username))
      and id is distinct from auth.uid()
  );
$$;
grant execute on function public.username_available(text) to anon, authenticated;

-- ---------- Synced tables (same shape) ----------
-- data: the record as JSON. updated_at: when it was edited on the device.
-- synced_at: set by the server, used for incremental pulls.

create or replace function public.sync_row_guard()
returns trigger language plpgsql as $$
begin
  -- latest edit wins: ignore an incoming update that is older than what we have
  if tg_op = 'UPDATE' and new.updated_at < old.updated_at then
    return old;
  end if;
  new.synced_at := now();
  return new;
end $$;

do $$
declare t text;
begin
  foreach t in array array['ingredients', 'dishes', 'list_items', 'household_items'] loop
    execute format($f$
      create table if not exists public.%1$I (
        user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
        id text not null,
        data jsonb not null default '{}'::jsonb,
        updated_at timestamptz not null default now(),
        deleted boolean not null default false,
        synced_at timestamptz not null default now(),
        primary key (user_id, id)
      );
      create index if not exists %1$I_synced_idx on public.%1$I (user_id, synced_at);
      alter table public.%1$I enable row level security;
      drop policy if exists "own rows" on public.%1$I;
      create policy "own rows" on public.%1$I for all
        using (user_id = auth.uid()) with check (user_id = auth.uid());
      drop trigger if exists %1$I_guard on public.%1$I;
      create trigger %1$I_guard before insert or update on public.%1$I
        for each row execute function public.sync_row_guard();
    $f$, t);
  end loop;
end $$;

-- Realtime: push changes to the user's other devices.
do $$
declare t text;
begin
  foreach t in array array['ingredients', 'dishes', 'list_items', 'household_items'] loop
    begin
      execute format('alter publication supabase_realtime add table public.%I', t);
    exception when duplicate_object then null;
    end;
  end loop;
end $$;

-- ---------- Photo storage ----------
-- Private bucket. Files live under <user id>/..., and only that user can touch them.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('photos', 'photos', false, 1048576, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update set file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "own photos select" on storage.objects;
drop policy if exists "own photos insert" on storage.objects;
drop policy if exists "own photos update" on storage.objects;
drop policy if exists "own photos delete" on storage.objects;
create policy "own photos select" on storage.objects for select
  using (bucket_id = 'photos' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "own photos insert" on storage.objects for insert
  with check (bucket_id = 'photos' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "own photos update" on storage.objects for update
  using (bucket_id = 'photos' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "own photos delete" on storage.objects for delete
  using (bucket_id = 'photos' and (storage.foldername(name))[1] = auth.uid()::text);

-- ---------- Grants ----------
-- Needed because this project was created with automatic grants turned off.
-- RLS above still limits every signed-in user to their own rows.
grant usage on schema public to anon, authenticated;
grant select, insert, update, delete on
  public.profiles, public.ingredients, public.dishes, public.list_items, public.household_items
  to authenticated;
grant execute on function public.username_available(text) to anon, authenticated;
