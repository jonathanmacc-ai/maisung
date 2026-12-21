# 買餸 · 今晚食乜餸

Each version lives in its own folder (`v1/`, `v2/`, …) and earlier folders are never edited.
Netlify publishes the folder named in `netlify.toml` (currently `v2`).

- `v1/` first build, local trial mode only
- `v1-preview/` phone preview copy of v1 (skips login)
- `v2/` v1 connected to the Supabase project, schema with grants
