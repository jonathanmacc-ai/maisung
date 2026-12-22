# 買餸 · 今晚食乜餸

Each version lives in its own folder (`v1/`, `v2/`, …) and earlier folders are never edited.
Netlify publishes the folder named in `netlify.toml` (currently `v5`).

- `v1/` first build, local trial mode only
- `v1-preview/` phone preview copy of v1 (skips login)
- `v2/` v1 connected to the Supabase project, schema with grants
- `v3/` v2 + rename and red delete buttons on each dish in the menu
- `v4/` v3 + lucky draw on the home page, cart dashboard and badge, shared ingredients merged by default, seasonings in their own section
- `v5/` v4 + servings picker as a scroll-wheel select that starts at 請選擇
