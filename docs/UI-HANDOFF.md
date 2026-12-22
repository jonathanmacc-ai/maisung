# 買餸 app: UI redesign handoff (for Codex)

You are redesigning the **look** of an existing, working PWA. The logic, data and sync already work and are in use. Change how it looks and feels; do not change what it does.

- Repo: `github.com/jonathanmacc-ai/maisung` (private). Live site: https://maisungapp.pages.dev (Cloudflare Pages, auto-deploys main; Netlify paused on v20)
- Current version: `v27/` (always check `netlify.toml` for the newest). Owner: Jonathan Mak (Cantonese and English).
- Users: about 20 to 30 friends, almost all on **iPhone, Safari, installed via "Add to Home Screen"**.

## 1. Hard rules

1. **Never edit an existing version folder.** Copy the newest folder (the one `netlify.toml` publishes, now `v27/`) to the next free number (`v28/`) and work only there. When done, point `publish` in `netlify.toml` to your folder, and bump `VERSION` in your folder's `sw.js` (e.g. `maisung-v28.0.0`) and `APP_VERSION` in `js/config.js`.
2. **No build step.** Plain HTML, CSS and ES modules served as static files. No npm, bundler, framework, or CDN UI kit. Netlify serves the folder as-is.
3. **Zero running cost.** Free tiers only. No paid fonts or services.
4. **UI labels stay in Cantonese** (traditional Chinese, Hong Kong wording). Keep the exact names in section 5.
5. **Don't touch the data layer**: `js/store.js`, `js/cloud.js`, `js/images.js`, `js/drag.js`, `js/config.js` (except APP_VERSION), `supabase/schema.sql`. If a new design truly needs a change there, list it in your summary instead of making it.
6. **Keep every element id and `data-*` attribute** the views wire up (see section 6), or update the matching JS in the same view file. Breaking one silently breaks a feature.
7. If you add or rename a file, add it to the `SHELL` list in `sw.js` so the app still opens offline.

## 2. Style direction

- **Japanese-style minimal**: calm, plenty of whitespace, soft paper-like backgrounds, one accent colour, thin lines, no clutter. First version is meant to be simple and plain.
- **Themes are a core feature.** The owner wants users to pick colours, fonts, button shape and button press effect. Every colour, font, radius and press effect must come from CSS variables in `css/tokens.css`. No hard-coded colours in `app.css` (one known exception today: the red delete button in `.card-actions .act-del`; feel free to move it to a `--danger` token).
- Current themes (keep them, restyle freely, add more if you like): `washi` 和紙 (default, off-white + vermilion), `sumi` 墨 (dark), `matcha` 抹茶 (round, green), `sakura` 櫻 (square, pink). The theme list for the settings screen lives in `js/seed.js` → `THEMES` (id, name, desc, colors for swatches).
- Token names in use: `--bg --surface --surface-2 --text --muted --line --accent --accent-ink --accent-soft --ok --ok-soft --star --tile-seasoning --tile-ingredient --tile-household --font --font-title --fs-base --radius --radius-btn --radius-chip --shadow --press-scale --press-duration --gap --pad`. You may add tokens; define each one in every theme block (or in `:root`).
- Ingredient pictures today are emoji on a tinted tile (`.tile-img.seasoning / .ingredient / .household`). The spec asks built-in item pictures to look consistent (similar contrast and style). Better consistent artwork is welcome if it is free, small and inlined (SVG) or shipped as files; users can also attach their own photo, which replaces the tile.

## 3. iPhone / PWA constraints

- Mobile first, 375 to 430 px wide. Must also look fine up to about 720 px.
- Respect safe areas: `viewport-fit=cover` is on, so use `env(safe-area-inset-*)` on the top bar, bottom bars and floating button (already done in `app.css`; keep it).
- Tap targets at least 44 px. Inputs at least 16 px font (smaller makes iOS zoom in).
- Standalone mode has no browser back button: every sub-page needs a visible back control (`[data-back]`).
- Dragging ingredients works by **long-press then drag** on touch, so `.pick-item` must keep `user-select: none`, `-webkit-touch-callout: none`, and must not get `touch-action: none` (that would break scrolling the picker).
- Bottom sheets (`#sheet-root`) are used for pickers and small forms; keep them reachable by thumb.
- Avoid heavy effects (big blurs, many shadows, 3D flips): it runs on older iPhones too.

Service worker rule (v24): never list `./index.html` in SHELL and never return a `redirected` response (Cloudflare Pages redirects /index.html to /, and iPhone Safari then refuses to open the app). Hosting: when you add a new version folder, change BOTH `publish` in `netlify.toml` and `[assets] directory` in `wrangler.toml` (Cloudflare Worker) to it, and copy `_headers` along with the folder. Cloudflare Pages (maisungapp.pages.dev) runs `sh pages-build.sh`, which copies the folder named in wrangler.toml into dist/.

## 4. File map (v27)

| File | What it is | Redesign? |
|---|---|---|
| `index.html` | Shell, meta tags, `#app`, `#sheet-root`, `#toast` | Yes, carefully |
| `css/tokens.css` | Theme tokens per theme | **Yes, main work** |
| `css/app.css` | All component styles | **Yes, main work** |
| `js/ui.js` | Shared HTML helpers: top bar, item tile, dish image, avatar, bottom sheet, confirm sheet | Yes (markup only) |
| `js/views/*.js` | Each screen builds HTML strings, then wires events by id / data attribute | Markup and classes yes; keep ids, data attributes and handlers |
| `js/views/draw.js` | 抽一抽 curtain (drag/tap to open) and the canvas ball machine (mix 2.2 s + drop 0.8 s ≈ 3 s; gravity follows phone tilt via `deviceorientation` only when the user ticks `#tilt-on` 「📱 波跟電話傾斜碌」 (off by default, saved in localStorage; never prompt for motion access on its own); 攪珠 continues from the balls' current positions, no reset; the drawn ball then grows into a gashapon `.capsule` that opens on tap / sideways twist / by itself after ~1.3 s before the result card), result card | Colours, sizes, drawing style yes; keep timing, drag, tilt and pick logic |
| `js/cart.js` | Groups shopping-list items (merging the same ingredient across dishes) and the cart numbers | No |
| `js/theme.js` | Applies `data-theme` on `<html>` | Light touch |
| `js/seed.js` | Built-in ingredients (emoji), household items, categories, regions, avatars, theme list | Emoji/artwork and theme list only; **never change ids** |
| `js/app.js` | Router, session, re-render on data change | No |
| `js/store.js`, `js/cloud.js`, `js/images.js`, `js/drag.js` | Data, sync, photo compression, drag | **No** |
| `icons/*`, `manifest.webmanifest` | App icon and install info | Yes (keep sizes: 180, 192, 512, maskable 512) |

## 5. Screens (Cantonese labels to keep)

Routes are hash based (`#/menu`, `#/dish/<id>` …). Screens:

1. **登入 / 建立帳戶** (`views/auth.js`): tabs 登入 / 建立帳戶; fields 用戶名（唯一）(placeholder 例如 molly_yau), 可以點稱呼？ (placeholder 例如 Molly Yau), 電郵, 密碼; buttons 登入, 建立帳戶, 忘記密碼？ (no Google button since v23: owner asked to remove it; email sign-in only). Shows a "請確認電郵" card after sign-up. Also 設定新密碼 (reset password) screen.
2. **主頁** (`views/home.js`): header with avatar and name (both open 個人資料, name has a small ✎), sync status pill (已同步 / 同步緊… / 離線，稍後同步), gear (to 設定). **Three full-width bands stacked top to bottom: 今晚食乜餸, 材料庫, 購買清單**, together filling almost the whole screen; each has a big icon, label, count line and ›. The 購買清單 band's 🛒 has a number badge. At the bottom a **pull-up curtain** peeks about 76 px (handle + 🎲 今晚食咩好？向上拉抽一抽). Drag it up or tap to open (向下拉收埋 to close). Inside: a lottery ball machine (glass dome on a stand, balls labelled with each dish's first character) and a 攪珠！ button. Balls tumble about 2.2 s, the winner drops down the chute (about 3 s in total), then a result card shows: ✕ top-left (discard, back to machine), 加入購買清單 top-right, picture, name, tags, stars, ingredients, 再攪過 and 睇做法. Counts on the bands update in place (`refresh`) so the curtain never closes mid-draw. No extra small shopping-list button.
3. **菜單** (`views/menu.js` → `renderMenu`): title 菜單; search 搵菜式…; sort 按名稱 / 按評分 / 最近新增; filter chips; grid of dish cards (photo or category emoji, name, category · region, stars). Top-right 編輯 / 完成 (`#menu-edit`); only in 編輯 mode does each card show **改名** (pencil) and a **red trash** delete button (asks to confirm). Floating button ＋ 新增菜式.
4. **菜式詳情** (`renderDish`): photo, name, tags, 我嘅評分 (5 tappable stars), 材料 card with 人數 button (`#servings-pick`, 請選擇 / N 人) that opens a slot-machine wheel pop-up (`js/wheel.js` `wheelPicker`, 1 to 20 人, 確定, 用預設); quantities scale, unselected = dish default, 做法, button 加入購買清單. Top right 編輯.
5. **新增菜式 / 編輯菜式** (`renderDishEditor`): 菜名, 類別 chips (雞 鴨 鵝 豬 牛 羊 其他肉 魚 海鮮 菜 蛋 豆腐 湯 飯麵 甜品 其他; 其他 needs no text), 國家／地區, 預設人數 (button `#servings` opening the same slot wheel), 材料 drop zone (將材料拖嚟呢度) with lines of name + 數量 + 單位 + remove, ＋ 加材料 opens picker sheet (tabs 材料 / 調味料, search, grid), 做法, 相片, 刪除呢個菜式, sticky 儲存 (disabled until required fields; hint 要填：…).
6. **材料庫** (`views/library.js`): two columns **調味料** and **材料** with counts, search, ＋ 新增; tap an item to open the edit sheet (photo, 名稱, 分類, 圖示, 儲存, 刪除).
7. **購買清單** (`views/list.js`): cart dashboard card on top (🛒 with badge, 仲要買 N 樣, 已買 x / y, progress bar, 今餐有：dish chips each with ✕), 分享, 自己加一樣嘢… + 加, chip 合併相同材料, 編輯 / 完成 (edit mode: rename rows inline, 清除已買, 清空清單). Section **材料**: checklist rows (checkbox = bought, name, from-dish line with 🔗 when several dishes share it, qty, 屋企有 pill). Section **調味料** (多數屋企已經有，冇先買) with the same rows. Then section **生活用品** and, last, section **飲品同零食** (both add-on sections work the same way): checklist rows plus chips for household items (洗手液, 沖涼液, 洗頭水, 護髮素, 廚房紙, 廁紙 …) and input to add your own (＋ 新增). In 編輯 mode, tapping a household chip opens 編輯生活用品 or 編輯飲品／零食 (photo, 名稱, 圖示, 儲存, 由清單選項移除). Every item, built-in or own, must stay editable. **v20: every row lives in ONE list `ul#cart`, grouped 材料 → 調味料 → 生活用品 → 飲品同零食 with small `li.grp-head` labels; the 生活用品 / 飲品同零食 sections below only hold the chips and add box. Long-press a row and drag to reorder inside its group (saves `sort`). 結帳 saves ticked items as the last trip and empties the whole list (stay on the page). `.presets` card 🧺 我嘅組合: `[data-preset]` chips add a saved set in one tap (編輯 mode: tap to delete), `#save-preset` saves the current list (sheet `#pname`, `#psave`); stored in household_items with `group: 'preset'`.** Row states: normal, `.done` (bought), `.athome` (already at home). The 屋企有 pill keeps the same size in both states; the ✓ shows inside it. Ticked rows never move; rows stay in the order they were added. Each row has a `.qty-btn` (grey 數量 when empty) which opens a two-column wheel pop-up next to the row (`.wheel-pop`: left `.wheel[data-w=n]` numbers, right `.wheel[data-w=u]` units from `unitChoices()` e.g. 廁紙 卷 / pack; `#wclear`, `#wtype` ✏️ 自己打 → small `.qty-pop` with `#rqty`, `#wok` 確定). Swipe a row left to reveal a red 🗑 刪除 on the right (`li.sw-left::after`; keep swiping to delete, or stop and tap it; `.undo-bar` with 復原). Swipe right to reveal a green ✓ 入籃 on the left (`li.sw-right::before`) which ticks the row as bought. Count wheels go 1, 5, 10 … 100; long-press the middle number and slide left/right to fine-tune (`attachFine` in `js/wheel.js`, `.wheel.fine`; ±1, or ±0.25 茶匙/湯匙/杯, ±0.5 斤/碗, ±10 g/ml); 人數 wheels 1–10 plus ✏️ 自己打. 編輯 mode = rename inline only (no ✕). Long-press an add-on chip to open its editor; never put a text input straight on a list row outside 編輯 mode. 數量 and 單位 everywhere come from `js/qtyfield.js`: `input.qty-calc` (grey placeholder 數字, type a sum, `.calc-bar` with + − × ÷ = appears under the focused row) and a fixed measure word `.unit-fixed` from `js/units.js` (owner: never let people pick units; 牙膏 支, 紙巾 包, 雞蛋 隻 …; packaged drinks also offer 「成 pack」 in the wheel via `packUnit()`). Tapping an add-on chip keeps it at the same place on screen. Under the dashboard: `#checkout` (結帳（已剔 N 樣）, filled green `.all` when everything is ticked) saves ticked items as the last trip and clears them; `details.last-trip` (🧾 上次買咗, date, count, items, `#rebuy` 全部再加入清單). Only one trip is kept (row `trip-last` in household_items, `group: 'trip'`). 分享 opens a sheet (`.share-opt` 文字 / 圖片 / PDF, then `#share-go`). The picture and the tickable PDF are drawn in `js/share.js` (`paint()` and `layout()`); **the owner will supply a Codex-made template for this**, so design the share picture/PDF page there: keep text on the canvas and the PDF check boxes at the row positions.
8. **個人資料** (`views/profile.js`): big avatar, 揀頭像 grid, 上載自己張相, 可以點稱呼？, 用戶名, 儲存; 更改密碼 card with 儲存; 登出.
9. **設定**: 主題 grid (theme cards with swatches), 同步 card, version line.
10. Shared: top bar (back ‹, centred title, right action), bottom sheet, confirm sheet (取消 / 確定), toast.

## 6. Hooks the JS depends on (keep these)

Element ids and data attributes per view (search the view file before renaming anything):

- auth: `#auth-form` (fields `username`, `display`, `email`, `password` by name/id), `#auth-err`, `#forgot`, `#local`, `[data-tab]`, reset: `#pw`, `#np`, `#np2`, `#pw-err`
- home: `#sync-pill` (replaced in place by `syncPill()`)
- menu: `#menu-edit`, `#q`, `#sort`, `#cats` / `[data-cat]`, `#grid`, `[data-rename]`, `[data-del]`, rename sheet `#rn`, `#rn-save`, `#rn-err`, `#rn-full`
- dish: `#rate` / `[data-r]`, `#servings-pick`, `#skip`, `#add`
- editor: `#dish-form`, `#name`, `[data-cat]`, `#region`, `#servings`, `#open-picker`, `#drop`, `.edit-line[data-i]`, `input[data-f=qty|unit]`, `[data-rm]`, `#method`, `#photo`, `#rm-photo`, `#thumb`, `#del`, `#save`, `#why`, `#dish-err`; picker sheet `[data-t]`, `#pq`, `#pgrid`, `.pick-item[data-ing]`, class `added`
- library: `#q`, `#cols`, `[data-id]`, `#add`; sheet `#ithumb`, `#iphoto`, `#irm`, `#iname`, `[data-k]`, `#iemoji`, `#ierr`, `#isave`, `#idel`
- home: `#sub-menu`, `#sub-lib`, `#sub-list`, `#cart-ico`; curtain `#drawer`, `#drawer-handle`, `.drawer-title`, `#drawer-body`, `#machine` (canvas), `#draw-stage`, `#draw-go`, result `#draw-x`, `#draw-add`, `#draw-again`; class `.open` on the drawer
- list: `#edit`, `#list-page`, `#share`, `[data-rmdish]`, `#seas`, `#manual`, `#add-manual`, `#merge`, `#clear-done`, `#clear-all`, `#food`, `#house`, `li[data-ids]`, `[data-act=check|home|del]`, `input[data-f]`, `#hchips`, `#schips`, `.house-chips`, `[data-h]`, `#hnew`, `#hadd`, `#snew`, `#sadd`, `input[data-addon]`, `[data-addbtn]`, `#snack`, `.home-btn .tick`, `input[data-f=name]`; household sheet `#hthumb`, `#hphoto`, `#hrm`, `#hname`, `#hemoji`, `#herr`, `#hsave`, `#hdel`
- profile/settings: `#pf`, `#av-preview`, `#avs` / `[data-av]`, `#upload`, `#dn`, `#un`, `#pf-err`, `#pw`, `#np`, `#np2`, `#pw-err`, `#signout`, `[data-theme-id]`, `#sync`
- shared: `[data-back]`, `[data-close]`, `[data-yes]`, `[data-no]`, `#sheet-root`, `#toast`, classes `.on`, `.hidden`, `.over` (drop zone highlight), `.drag-ghost`

## 7. How to test

- Run locally: `cd v4 && python3 -m http.server 8080`, open http://localhost:8080. With Supabase keys in `js/config.js` you need a real account; to test UI only, temporarily blank `SUPABASE_URL` in a scratch copy and use 本機試用模式 (don't commit that).
- Check at 390 × 844 (iPhone 13/14/15) and 375 × 667 (iPhone SE), every theme, light and dark (`sumi`).
- Walk through: open a dish, rate it, change 人數, 加入購買清單; create a dish (save stays disabled until 菜名, 類別, 國家／地區 are filled); add ingredients by tap and by long-press drag; tick items, 屋企有, add household items and a custom one; rename and delete a dish; switch themes.
- No console errors. App still opens offline after one online load.

## 8. Out of scope for this task

Login/auth logic, sync, database, new features (online presence avatars, sound/music, recipe sharing, maps). Planned v-next features the design may leave room for: filter by star rating, sort by name A–Z / Z–A, filter by ingredient, filter by country (the 魚/肉/菜 filter chips will be removed from the 菜單 list).
