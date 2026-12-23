# 買餸 app: UI redesign handoff (for Codex) — describes v43

You are redesigning the **look** of an existing, working PWA. Logic, data and sync already work and friends use it. Change how it looks and feels, not what it does.

- Repo: `github.com/jonathanmacc-ai/maisung` (private).
- Live: **https://maisungapp.pages.dev** (Cloudflare Pages, deploys `main` automatically on every push). The old https://maisung.netlify.app is paused on v20; ignore it.
- Current version: **`v43/`** (the folder named in `wrangler.toml` → `directory`). Owner: Jonathan Mak (Cantonese and English).
- Users: about 20 to 30 friends, almost all on **iPhone Safari, installed with "Add to Home Screen"**.

## 1. Hard rules

1. **Never edit an existing version folder.** Copy `v43/` to the next free number (`v44/`) and work only there. (`v29/` exists only on branch `preview-photos`: built-in item photos awaiting the owner's OK.)
2. When done, point the app at your folder: change `directory = "./v44"` in `wrangler.toml` **and** `publish = "v44"` in `netlify.toml`. Bump `VERSION` in your folder's `sw.js` (`maisung-v44.0.0`) and `APP_VERSION` in `js/config.js` (`44.0.0`). Keep the `_headers` file in the folder (it stops `sw.js` being cached).
3. **No build step.** Plain HTML, CSS and ES modules. No npm, bundler, framework or CDN UI kit. Cloudflare runs `sh pages-build.sh`, which only copies the version folder.
4. **Zero running cost.** Free tiers only. No paid fonts or services.
5. **UI labels stay in Cantonese** (traditional Chinese, Hong Kong wording). Keep the names in section 5.
6. **Don't touch the data layer**: `js/store.js`, `js/cloud.js`, `js/images.js`, `js/drag.js`, `js/config.js` (except APP_VERSION), `supabase/schema.sql`. If a design truly needs a change there, list it in your summary.
7. **Keep every element id, `data-*` attribute and class the JS uses** (section 6), or update the matching JS in the same file.
8. **Service worker:** if you add or rename a file, add it to `SHELL` in `sw.js`. Never add `./index.html` to `SHELL` and never let the worker return a response with `redirected === true`. Cloudflare redirects `/index.html` to `/`, and iPhone Safari then refuses to open the app ("Response served by service worker has redirections"). `manifest.webmanifest` `start_url` stays `./`.

## 2. Style direction

- **Japanese-style minimal**: calm, lots of whitespace, soft paper-like backgrounds, one accent colour, thin lines.
- **Themes are a core feature.** Every colour, font, radius and press effect comes from CSS variables in `css/tokens.css`. Avoid hard-coded colours in `app.css` (known exceptions: the red delete colours `#d64535` / `#b8291b` on swipe-to-delete and `.act-del`; you may move them to a `--danger` token).
- Themes: `washi` 和紙 (default, off-white + vermilion), `sumi` 墨 (dark), `matcha` 抹茶 (round, green), `sakura` 櫻 (square, pink). Theme list for the settings screen: `js/seed.js` → `THEMES`.
- Tokens: `--bg --surface --surface-2 --text --muted --line --accent --accent-ink --accent-soft --ok --ok-soft --star --tile-seasoning --tile-ingredient --tile-household --font --font-title --fs-base --radius --radius-btn --radius-chip --shadow --press-scale --press-duration --gap --pad`. Define any new token in every theme.
- Item pictures: built-in photos live in `item-photos/<item id>.jpg` (410 × 410 JPEG) and every id with a photo is listed in `ITEM_PHOTOS` in `js/itemphotos.js` (`photoOf(item)` = user photo, else built-in photo, else emoji on a tinted `.tile-img`). To add a picture: drop the file in `item-photos/` and add its id to that list. The service worker caches them on first view (not in SHELL). Since v43, ids in `WEBP_PHOTOS` (same file) use `item-photos/<id>.webp` (256 × 256) instead, and those files are also in `SHELL`. Every built-in item now has a picture.

## 3. Owner's UX rules (important)

- **Nothing jumps or moves when tapped.** Ticked rows stay in place; tapping an add-on chip keeps it at the same spot on screen.
- **Wheels and scrollers, not dropdowns or typing.** Never make people pick a unit (measure words are automatic, `js/units.js`).
- **Edit controls stay hidden behind 編輯.** No text inputs on list rows outside 編輯 mode.
- **No repeated permission prompts.** Motion access is only asked when the user turns on the tilt switch.
- Gestures used: tap, long-press (about 450 ms), swipe left / right, long-press then drag. Keep `user-select: none` and `-webkit-touch-callout: none` on things that are long-pressed.

## 4. iPhone / PWA constraints

- Mobile first, 375 to 430 px wide; fine up to about 720 px.
- Safe areas: `viewport-fit=cover`; keep `env(safe-area-inset-*)` on the top bar, bottom bars and floating button.
- Tap targets at least 44 px. Inputs at least 16 px font (smaller makes iOS zoom in).
- Standalone mode has no browser back button: every sub-page needs a visible back control (`[data-back]`).
- `.pick-item` and draggable rows must not get `touch-action: none` (that breaks scrolling).
- Avoid heavy effects (big blurs, many shadows, 3D): it runs on older iPhones.

## 5. File map (v43)

| File | What it is | Redesign? |
|---|---|---|
| `index.html` | Shell, meta tags, `#app`, `#sheet-root`, `#toast` | Yes, carefully |
| `css/tokens.css` | Theme tokens | **Yes, main work** |
| `css/app.css` | All component styles (sections are labelled by version, e.g. `/* v20: … */`) | **Yes, main work** |
| `js/ui.js` | Top bar, item tile, dish image, avatar, bottom sheet, confirm sheet, `catOf` | Markup only |
| `js/views/*.js` | Each screen builds HTML strings, then wires events by id / data attribute | Markup and classes yes; keep hooks |
| `js/views/draw.js` | 抽一抽 curtain and canvas ball machine, gashapon capsule, result card | Colours, sizes, drawing style; keep timing and logic |
| `js/wheel.js` | Slot-machine wheels (`attachWheel`, `wheelPicker`, `attachFine`, `placePop`) | Styling yes; keep gestures |
| `js/qtyfield.js` | Calculator quantity box (`input.qty-calc`, `.calc-bar`) | Styling |
| `js/units.js` | Automatic Cantonese measure words and unit choices | No |
| `js/share.js` | Share as text / picture / tickable PDF (`paint()`, `layout()`) | **Owner will send a template** |
| `js/cart.js` | Groups list items, cart numbers | No |
| `js/seed.js` | Built-in items (emoji), categories, regions, avatars, themes | Artwork and theme list only; **never change ids** |
| `js/theme.js`, `js/app.js`, `js/util.js` | Theme switch, router, helpers | No |
| `js/store.js`, `js/cloud.js`, `js/images.js`, `js/drag.js` | Data, sync, photos, drag | **No** |
| `js/vendor/pdf-lib.esm.min.js` | PDF library (MIT) | No |
| `icons/*`, `manifest.webmanifest` | App icon and install info | Yes (sizes 180, 192, 512, maskable 512) |

## 6. Screens, labels and hooks

Routes are hash based (`#/home`, `#/menu`, `#/dish/<id>`, `#/list`, `#/library`, `#/profile`, `#/settings`).

**1. 登入 / 建立帳戶** (`views/auth.js`). Tabs 登入 / 建立帳戶; fields 用戶名（唯一）(例如 molly_yau), 可以點稱呼？ (例如 Molly Yau), 電郵, 密碼; buttons 登入, 建立帳戶, 忘記密碼？. **Email only: no Google button.** "請確認電郵" card after sign-up; 設定新密碼 screen.
Hooks: `#auth-form` (fields `username`, `display`, `email`, `password`), `#auth-err`, `#forgot`, `#local`, `[data-tab]`; reset `#pw`, `#np`, `#np2`, `#pw-err`.

**2. 主頁** (`views/home.js`, `views/draw.js`). Header: avatar and name (both open 個人資料, name has ✎), sync pill (已同步 / 同步緊… / 離線，稍後同步), gear. Three full-width bands: 菜式, 材料庫, 購買清單 (🛒 with number badge). Counts update in place.
Pull-up curtain at the bottom (🎲 今晚食咩好？向上拉抽一抽 / 向下拉收埋): ball machine, 攪珠！ button, hint 評分高嘅餸機會大啲, and a switch 「📱 波跟電話傾斜碌」 (off by default, saved in localStorage; only when it is turned on does iPhone ask for motion access; if refused it turns itself off). Pressing 攪珠！ carries on from where the balls are (no reset): mix 2.2 s, the winner drops 0.8 s, then it grows into a big **gashapon capsule** that opens when tapped, twisted sideways, or by itself after about 1.3 s, revealing the dish, then the result card: ✕ (discard), 加入購買清單, picture, name, tags, stars, ingredients, 再攪過, 睇做法.
Hooks: `#sync-pill`, `#sub-menu`, `#sub-lib`, `#sub-list`, `#cart-ico`, `#drawer` (`.open`), `#drawer-handle`, `.drawer-title`, `#drawer-body`, `#machine` (canvas), `#draw-stage`, `#draw-go`, `#tilt-on`, `.tilt-toggle`, `.capsule-wrap`, `.capsule` (`.open`), `.cap-top`, `.cap-bot`, `.cap-inside`, `#draw-x`, `#draw-add`, `#draw-again`.

**3. 菜單** (`views/menu.js` `renderMenu`). Search 搵菜式…, sort 按名稱 / 按評分 / 最近新增, a sticky sideways category wheel (v42: `.cat-wheel`, fixed middle frame, centred item larger; 全部 at the far left, ★ 4 星以上 at the far right). Turning the wheel scrolls the list to that category; scrolling the list turns the wheel. Tapping the item in the frame filters (several at once, tap again to remove, 全部 clears); scrolling alone never filters. The wheel moves sideways only and stops on each category (`scroll-snap-stop: always`); only a finger on the wheel moves the list, and the wheel only follows the list while the list leads (v42). A size slider above it sets 4 / 2 / 1 dish cards per row (`.dish-grid.cols-N`, the slider changes it for this visit; 設做預設 saves it in localStorage `menuCols` as the default). Dishes are grouped in sections in wheel order. Tap a dish card = add one portion of it to the shopping list (v42; a badge top-right shows how many portions are on the list); press and hold = open the dish. Each section is a grid of dish cards (photo or category emoji, name, category · region, stars). 編輯 / 完成: only in 編輯 mode each card shows 改名 and a red trash (confirm). Floating ＋ 新增菜式.
Hooks: `#menu-edit`, `#q`, `#sort`, `#cats` / `[data-cat]`, `#grid`, `[data-rename]`, `[data-del]`, rename sheet `#rn`, `#rn-save`, `#rn-err`, `#rn-full`.

**4. 菜式詳情** (`renderDish`). Photo, name, tags, 我嘅評分 (5 stars), 材料 with 人數 button (請選擇 / N 人) opening a slot wheel (1–10, 12, 15, 20, 25, 30, 40, 50 人 + ✏️ 自己打; v42: long-press and slide sideways for ±1, the wheel turns itself on reaching one of its numbers — `wheelPicker({ values })`); quantities scale. 做法, 編輯. Bottom bar (v42): 「清單有 N 份」 opens a 0–10 份 wheel that changes the portions on the list at once, plus 加多一份.
Hooks: `#rate` / `[data-r]`, `#servings-pick`, `#skip`, `#add`.

**5. 新增 / 編輯菜式** (`renderDishEditor`). 菜名; 類別 chips 雞 鴨 鵝 豬 牛 羊 其他肉 魚 海鮮 菜 蛋 豆腐 湯 飯麵 甜品 其他; 國家／地區; 預設人數 (slot wheel); 材料 drop zone (將材料拖嚟呢度), ＋ 加材料 picker sheet (材料 / 調味料 tabs, search, grid; tap or long-press drag); 做法; 相片; 刪除呢個菜式; sticky 儲存 (disabled until 菜名, 類別, 國家／地區; hint 要填：…).
Hooks: `#dish-form`, `#name`, `[data-cat]`, `#region`, `#regions`, `#servings`, `#open-picker`, `#drop` (`.over`), `.edit-line[data-i]`, `input[data-f=qty|unit]`, `[data-rm]`, `#method`, `#photo`, `#rm-photo`, `#thumb`, `#del`, `#save`, `#why`, `#dish-err`; picker `[data-t]`, `#pq`, `#pgrid`, `.pick-item[data-ing]` (`.added`), `.drag-ghost`.

**6. 材料庫** (`views/library.js`). Two columns 調味料 and 材料 with counts, search, ＋ 新增; **tap an item adds one to the shopping list (again = one more), a `.lib-badge` at its top right shows the number + unit on the list (`.lib-item.in`); long-press opens the edit sheet. The unit added is the buying unit from `buyUnitFor()` in `js/units.js` (糖 包, 豉油 支, 醬 樽)** (相片, 名稱, 分類, 圖示, 儲存, 刪除).
Hooks: `#q`, `#cols`, `[data-id]`, `#add`; sheet `#ithumb`, `#iphoto`, `#irm`, `#iname`, `[data-k]`, `#iemoji`, `#ierr`, `#isave`, `#idel`.

**7. 購買清單** (`views/list.js`). Top to bottom:
- Dashboard card: 🛒 with badge, 仲要買 N 樣, 已買 x / y, progress bar, 今餐有： dish chips with ✕, 分享.
- `#checkout` 結帳（已剔 N 樣） (filled green `.all` when all ticked; confirm) saves ticked items as the last trip and empties the list, staying on the page.
- `details.last-trip` 🧾 上次買咗 (date, count, items, `#rebuy` 全部再加入清單). **Swipe left on its header deletes the whole record; swipe left on one of its rows deletes that item**; both show red 🗑 刪除 and a 復原 bar. Only one trip is kept.
- `.presets` 🧺 我嘅組合: tap a `[data-preset]` chip adds the whole set; **long-press shows what's inside** in a sheet (`.preset-peek` list, `#peek-add` 全部加入清單); in 編輯 mode each chip shows ✕ and tapping deletes it (confirm). Editing a 組合: long-press → sheet → `#peek-edit` ✏️ 編輯; the list page then shows `.preset-editing` (`#pe-name`, `.preset-edit` rows with `[data-pe-rm]` ✕, typed `#pe-new` / `#pe-add`, `#pe-err`, `#pe-cancel` 取消, `#pe-done` 完成) and a text-only picker `.pe-pick` (search `#pe-q`; `.pe-chip[data-pe-i]` for every 材料庫 item, `.pe-chip[data-pe-hh]` for add-ons; `.on` when in the 組合) that toggles items in the 組合, not the shopping list; `#edit` is hidden meanwhile. `#save-preset` saves the current list (sheet `#pname`, `#psave`, `#perr`).
- 自己加一樣嘢… + 加 (`#manual`, `#add-manual`), chip 合併相同材料 (`#merge`); in 編輯 mode also 清空已選 (`#clear-done`) and 清空清單 (`#clear-all`).
- **One list `ul#cart`** grouped 材料 → 調味料 → 生活用品 → 飲品同零食 with small `li.grp-head` labels. Each row `li[data-ids][data-grp]`: checkbox `[data-act=check]` (bought), name `.nm`, from-dish line (🔗 when several dishes share it), `.qty-btn` (grey 數量 when empty), 屋企有 pill `[data-act=home]` (same size both states, ✓ inside). Row states `.done`, `.athome`. Ticked rows never move.
- Row gestures: **swipe left** reveals red 🗑 刪除 on the right (keep swiping to delete, or stop and tap it; `.undo-bar` 復原); **swipe right** reveals green ✓ 入籃 and ticks it; **long-press then drag** reorders inside its group. 編輯 mode = rename inline (`input[data-f=name]`) only.
- 數量 pop-up next to the row (`.qty-pop-wrap`, `.wheel-pop`): left `.wheel[data-w=n]` numbers (1, 5, 10 … 100), right `.wheel[data-w=u]` units (e.g. 廁紙 卷 / pack, drinks 罐 / 成 pack), `.wheel-band`, `#wclear` 清除, `#wtype` ✏️ 自己打 (small pop `#rqty`, `#rsave`), `#wok` 確定. Wheel pop-ups are up to 360 px wide and the wheels reach the pop-up's edges with no gap, so scrolling works 1–2 cm either side of the number. While sliding sideways, when the value reaches a number the wheel already has (e.g. 10, 12, 15), the wheel turns to that row and counting carries on from it (`rows` option of `attachFine`, v42). **Long-press anywhere on the wheels and slide left/right to fine-tune** (`.wheel.fine`, `.wheels.fine-on`; ±1, ±0.25 茶匙/湯匙/杯, ±0.5 斤/碗, ±0.1 kg/L, ±10 g/ml).
- Below the list: 生活用品 and 飲品同零食 chip sections (`[data-h]` chips, `input[data-addon]`, `[data-addbtn]`, ＋ 新增). Tap a chip adds it; long-press (or tap in 編輯 mode) opens its editor sheet (`#hthumb`, `#hphoto`, `#hrm`, `#hname`, `#hemoji`, `#herr`, `#hsave`, `#hdel`).
- 分享 sheet: `.share-opt` 文字 / 圖片 / PDF, `#share-go`, `#share-ready`. Picture and tickable PDF are drawn in `js/share.js`; **the owner will supply a Codex template for this page**: keep text on the canvas and PDF check boxes at the row positions.
Other hooks: `#edit`, `#list-page`, `#share`, `[data-rmdish]`, `.swd` (`.swd-left`, `.swd-open`, `.swd-far`), `li.sw-left`, `li.sw-right`, `li.sw-open`, `li.sw-far`.

**8. 個人資料** (`views/profile.js`). Big avatar, 揀頭像 grid, 上載自己張相, 可以點稱呼？, 用戶名, 儲存; 更改密碼; 登出.
Hooks: `#pf`, `#av-preview`, `#avs` / `[data-av]`, `#upload`, `#dn`, `#un`, `#pf-err`, `#pw`, `#np`, `#np2`, `#pw-err`, `#signout`.

**9. 設定**. 主題 grid with swatches (`[data-theme-id]`), 同步 card (`#sync`), version line.

**Shared**: top bar (‹ back, centred title, right action), bottom sheet, confirm sheet (取消 / 確定), toast. Hooks `[data-back]`, `[data-close]`, `[data-yes]`, `[data-no]`, `#sheet-root`, `#toast`, classes `.on`, `.hidden`.

## 7. How to test

- Local: `cd v44 && python3 -m http.server 8080`, open http://localhost:8080. For UI-only testing, blank `SUPABASE_URL` in a scratch copy (not committed) and use 本機試用模式.
- To check the service worker the way Cloudflare behaves, serve with a server that 308-redirects `/index.html` to `/`, then open, reload twice, and open offline.
- Check 390 × 844 and 375 × 667, every theme (incl. dark `sumi`).
- Walk through: dish → rate → 人數 → 加入購買清單; create a dish (tap and long-press drag ingredients); in 購買清單 tick, 屋企有, swipe left/right, long-press drag, 數量 wheel and fine-tune, save / long-press / tap a 組合, 結帳, swipe 上次買咗; home 攪珠 with and without the tilt switch; switch themes.
- No console errors. App opens offline after one online load.

## 8. Out of scope

Login/auth logic, sync, database, new features. Planned later (leave room in the design): filter 菜單 by star rating, sort A–Z / Z–A, filter by ingredient, filter by country; the category chips on the 菜單 list will be removed.


**Rule (owner, v42): every number wheel uses the shopping-list wheel behaviour** — wide touch area to the pop-up's edges, long-press + sideways slide for ±1, and the wheel turns itself to one of its own numbers when the count reaches it (`attachFine({ rows })` / `wheelPicker({ values })`). 材料庫 edit sheet (v42) shows 購買清單 amount and opens `wheelPop` from list.js.

**Rule (owner, v42): the shopping list shows shop units in whole numbers.** Recipes keep cooking amounts; on the list, spoons/cups/ml of a seasoning become 1 支 / 樽 / 包 (`buyForm` in units.js, `buyUnitFor`), several dishes needing it still make 1; countable units round up; weights (g, kg, 斤, 両) stay. Old list rows are converted when shown (`cart.js buyOf`).
**Gesture (owner, v42): 菜單 dish cards and 材料庫 items** — tap = +1, press and slide right/left = more/fewer on the shopping list (0 removes it; badge changes live), press still 0.6 s = edit / open. Vertical scrolling unaffected (`js/swipeqty.js`, `touch-action: pan-y`).
v42: seasonings in any recipe unit (g, 粒, 茶匙…) → 1 shop unit; recipe pieces (片 粒 瓣) → the item's shop unit (薑 嚿, 蒜頭 個); g/kg of things sold by the 斤 → 斤 rounded up to half 斤. Badges are clipped to the card.

v44 攪珠 order: shake (air jets, 1.3 s) → stir (no jets, balls settle and swirl, to 2.2 s) → the lowest ball slides to the hole and falls down the chute → capsule grows at the chute exit (`cap-land`), never moving upwards.
v45: home band and hints say 菜式 instead of 今晚食乜餸 (app name and sign-in tagline unchanged).
v46: the 菜式 category wheel now filters by where it stops (others disappear, the rest slide together, FLIP animation); tapping the item in the frame pins it so several show together; 全部 clears. Replaces the v36–v39 scroll-linking.

v47: film-style pictures (menu-photos/*.webp, 400 x 400, all in SHELL) replace the emoji on the three home bands (transparent cut-outs), the category wheel, section headings, category chips in the dish editor and the three sample dishes. A dish without a photo shows its category picture (dishPhoto / catPhoto / homePhoto in js/itemphotos.js).
v48: the 菜式 category wheel is locked to the horizontal axis (`overflow-y: hidden`, vertical drags on the wheel are cancelled, pictures not draggable).
