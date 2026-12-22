# 買餸 · 今晚食乜餸

Each version lives in its own folder (`v1/`, `v2/`, …) and earlier folders are never edited.
Netlify publishes the folder named in `netlify.toml` (currently `v43`).

- `v1/` first build, local trial mode only
- `v1-preview/` phone preview copy of v1 (skips login)
- `v2/` v1 connected to the Supabase project, schema with grants
- `v3/` v2 + rename and red delete buttons on each dish in the menu
- `v4/` v3 + lucky draw on the home page, cart dashboard and badge, shared ingredients merged by default, seasonings in their own section
- `v5/` v4 + servings picker as a scroll-wheel select that starts at 請選擇
- `v6/` v5 + home as three vertical bands, pull-up 抽一抽 curtain with a ~3 s ball-machine animation
- `v7/` v6 + sign-up wording: username example molly_yau, 可以點稱呼？ label
- `v8/` v7 + household items editable (name, emoji, photo, delete), list item names editable
- `v9/` v8 + fixed-size 屋企有 button, list sections 生活用品 and 飲品同零食
- `v10/` v9 + calculator 數量 field, 單位 wheel picker, page stays still when tapping add-ons
- `v11/` v10 + list 編輯 shows only ✕, 數量 edited from a row button + sheet, auto-reload on new version
- `v12/` v11 + ball machine gravity follows phone tilt (DeviceOrientation, iOS permission on first tap)
- `v13/` v12 + automatic Cantonese measure words (js/units.js), no unit picker
- `v14/` v13 + 數量 wheel on tap, swipe right to delete with undo, 編輯 = rename only, long-press chips to edit
- `v15/` v14 + share as text, picture or tickable PDF (placeholder layout), drinks countable by the pack
- `v16/` v15 + 結帳 button, last trip saved (one only, synced) with 全部再加入清單, two-column 數量 wheel (number + unit)
- `v17/` v16 + menu 改名/刪除 only in 編輯 mode
- `v18/` v17 + slot-wheel 人數, more dish categories, 其他 needs no text
- `v19/` v18 + swipe left = delete (red, right side), swipe right = 入籃 (green), wheel steps per item, 人數 1–10 + type
- `v20/` v19 + one combined list grouped by type, long-press drag to reorder, 結帳 empties the list, 組合 (presets)
- `v21/` v20 + long-press the number wheel and slide left/right to fine-tune
- `v22/` v21 + tilt is an opt-in switch (no automatic motion prompt), draw continues from current ball positions
- `v23/` v22 without the Google sign-in button (email only)
- `v24/` fixes iPhone "Response served by service worker has redirections" on Cloudflare Pages
- `v25/` quantity fine-tune long-press works anywhere on the wheels, not only on the number
- `v26/` long-press a 組合 to see what is inside
- `v27/` swipe left to delete the last-trip record or one of its items
- `v28/` edit a 組合 (pencil in 編輯 mode)
- `v29/` (branch preview-photos only) built-in item photos preview
- `v30/` long-press a 組合 → 編輯 on the list page; 編輯 mode shows ✕ only
- `v31/` 材料庫: tap adds one to the list, long-press edits, badge shows qty + unit
- `v32/` wider wheel pop-ups, wheels reach the edges (scroll beside the number)
- `v33/` built-in item photos (Codex set 1) live; new items 肥牛卷 羊肉卷 豬肉卷 響鈴
- `v34/` sideways slide on the qty wheel turns the wheel to a preset number when it reaches one
- `v35/` 菜單 filter chips: pick several, tap again to remove
- `v36/` 菜單 category row is a sideways wheel linked to a grouped dish list
- `v37/` 菜單 wheel sideways-only, one stop at a time, no tug-of-war with the list; picture size slider 4/2/1 per row with 設做預設
- `v38/` 菜單 tap = add a portion (badge), hold = open dish; dish page shows/changes portions on the list
- `v39/` 人數 wheel sideways ±1 with preset snap; smooth size slider; 菜單 no jump to top
- `v40/` 材料庫 edit sheet shows and changes the amount on the list with the list wheel
- `v41/` shopping list in shop units: spoons/ml of seasonings become 1 支/樽/包, counts round up
- `v41/` also: 菜單 / 材料庫 press-and-slide sideways to change the amount; hold still 0.6 s to edit
- `v42/` fix: seasonings in any recipe unit → 1 shop unit; 薑片 → 嚿, 蒜粒 → 個; g of meat → 斤; badge stays in card
- `v43/` item photos batch 2 and 3 (256×256 WebP), 7 new items: 日式納豆 乳酪 花生 白蘿蔔 洗碗海綿 保鮮袋 香口膠
