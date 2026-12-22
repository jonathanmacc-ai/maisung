# 買餸 · 今晚食乜餸 — v24

v24 = v23 + 修正 iPhone Safari 開唔到（service worker 唔再存 index.html，唔再交出 redirect 咗嘅回應）。

v23 = v22 減咗「用 Google 登入」掣同「或者」，淨係用電郵登入。

v22 = v21 + 攪珠唔再自動問動作權限：預設唔跟傾斜，想要先剔「📱 波跟電話傾斜碌」；撳「攪珠！」由波當時嘅位置同速度繼續攪，唔會重新排過。抽中嗰粒波會變大做扭蛋，撳一下或者扭一扭就打開見到道菜（唔掂佢一秒幾都會自己開）。

v21 = v20 + 數量滾輪：停喺一個數再長按，左右拖就逐個加減（數得嘅嘢 ±1；茶匙、湯匙、杯 ±0.25；斤、碗 ±0.5；g、ml ±10）。

v20 = v19 + 所有要買嘅嘢放埋一張清單（按材料 → 調味料 → 生活用品 → 飲品同零食排），長按一行就可以拖上拖落調位；下面淨係留揀生活用品同飲品零食嘅粒粒。結帳之後成張清單清空，留喺同一頁。「🧺 我嘅組合」：將而家張清單儲存做組合，下次一撳成組加返（編輯模式撳組合就刪除）。

v19 = v18 + 向左掃：右邊出紅色「刪除」（繼續掃就刪，或者停低撳佢）；向右掃：左邊出綠色「入籃」（即係剔咗）。數量滾輪：數得嘅嘢 1、5、10、15…100；人數 1 至 10，再多可以自己打。主頁撳自己個名或者頭像就去改個人資料。

v18 = v17 + 人數（菜式同預設人數）用老虎機滾輪揀；類別加咗雞、鴨、鵝、豬、牛、羊、海鮮、蛋、豆腐、湯、飯麵、甜品，「其他」唔使再打字。

v17 = v16 + 菜單右上角有「編輯」，撳咗先會見到每款餸嘅「改名」同紅色刪除掣。

v16 = v15 + 「結帳」掣：已剔嘅嘢記低做「上次買咗」（淨係記最近一次，會同步去其他裝置），然後由清單清走；「上次買咗」可以一撳全部再加入清單。數量變做兩行滾輪：左邊數字、右邊單位（例如廁紙「卷」或者「pack」）。

v15 = v14 + 飲品數量可以揀「逐罐」或者「成 pack」；「分享」可以揀文字、圖片或者可以剔嘅 PDF（版面暫時係簡單版，等 Codex 個 template；PDF 用 js/vendor/pdf-lib，MIT）。

v14 = v13 + 撳「數量」即刻彈滾輪揀（最後一項「自己打…」會喺嗰行旁邊彈個細視窗）；向右掃一行就刪除（有復原）；「編輯」淨係用嚟改名；長按下面粒粒（包括預設嘅）可以改名換相。

v13 = v12 + 唔使再揀單位：每樣嘢自動配廣東話量詞（牙膏「支」、紙巾「包」、雞蛋「隻」…，見 js/units.js），數量格旁邊直接顯示。

v12 = v11 + 攪珠機啲波會跟部電話嘅傾斜方向碌（第一次撳「攪珠！」iPhone 會問准唔准用動作感應）。

v11 = v10 + 購買清單「編輯」只剩 ✕；數量喺每行直接撳個數量格，開一個小視窗改（名稱、數量、單位），唔會一撳就彈鍵盤；有新版本會自動重新載入。

v10 = v9 + 數量格可以加減乘除（例如 2+1.5、500÷4，撳 = 出結果）；單位用滾輪揀（英文 A–Z，再加中文量詞）；撳加購嘢個畫面唔會再跳。

v9 = v8 + 「屋企有」掣剔咗都唔會變大；購買清單分三段：材料（同調味料）、生活用品、飲品同零食。

v8 = v7 + 日用品（包括預設嘅）可以改名、換圖示、加相、刪除；購買清單入面每樣嘢喺「編輯」模式都可以改名。

v7 = v6 + 建立帳戶：用戶名例子改做 molly_yau，「顯示名稱」改做「可以點稱呼？」（例如 Molly Yau）；個人資料頁一樣。

v6 = v5 + 主頁三格打直（差唔多成個畫面），底部窗簾式「抽一抽」向上拉出攪珠機，動畫大約 3 秒出結果。

v5 = v4 + 菜式詳情嘅「人數」改用滾輪選單（iPhone 原生），預設「請選擇」，唔揀就用預設份量。

v4 = v3 + 主頁「抽一抽」（按評分加權隨機揀餸）、購物車總覽同數字、相同材料預設合併、調味料分開、重複加同一款餸會問。

v3 = v2 + 菜單每款菜旁邊有「改名」掣同紅色垃圾桶（刪除前會問）。

v2 = v1 + 接駁咗 Supabase project（`js/config.js`）+ schema 加咗 grants（因為 project 開咗 auto-grant off）。功能同 v1 一樣。

A PWA for planning dishes and building a shopping list. Plain HTML/CSS/JS (ES modules), no build step,
so it can be hosted as static files on GitHub Pages or Netlify for free.

## 版本 / Versions
Each version lives in its own folder (`v1/`, `v2/`, …). Earlier folders are never edited.

## v1 包括 / What v1 has
- 登入頁：電郵＋密碼、Google 登入、忘記密碼、電郵確認（Supabase 內置）。未設定 Supabase 時有「本機試用模式」。
- 主頁三個大掣：今晚食乜餸（菜單）、材料庫、購買清單。
- 菜單：搜尋、按名稱／評分／最近排序、按類別篩選、星星評分、人數（可揀可唔揀，份量自動計）。
- 新增／編輯菜式：類別（魚、肉、菜、其他＋自己打）同國家／地區必填，未填好「儲存」掣唔撳得；材料可以撳一下加，或者長按拖落框；數量＋自由單位；做法；成品相（自動壓縮至約 300 KB）。儲存後返去菜單。
- 材料庫：調味料／材料兩欄，預載約 90 樣（包括柴米油鹽醬醋茶），統一風格圖示；可以新增、改名、改分類、換自己張相、刪除。
- 購買清單：剔咗已買、「屋企有」、編輯掣（改數量／單位、刪除、清除已買、清空）、可選「合併相同材料」、分享去 WhatsApp（文字）。
- 日用品加購（清單最底）：洗手液、沖涼液、洗頭水、護髮素、廚房紙、廁紙、紙巾、洗潔精、洗衣液、牙膏、垃圾袋、保鮮紙；可以加自己嘅。
- 個人資料：顯示名稱、唯一用戶名、10 個預設頭像或上載相、更改密碼（全部有「儲存」掣）。
- 設定：4 個主題（和紙、墨、抹茶、櫻），全部用 theme tokens（`css/tokens.css`）。
- 本地優先：資料即刻由 IndexedDB 出，背景同步去 Supabase，Realtime 推送，最後修改為準，相片遲啲先載。
- Service worker：離線都開到（超市冇訊號都得）。

## 設定 Supabase（一次）
1. 去 supabase.com 開免費帳戶，New project。
2. SQL Editor → New query → 貼 `supabase/schema.sql` 全部 → Run。
3. Authentication → Providers：Email 開住（Confirm email 開住）。Google：跟 Supabase 教學喺 Google Cloud 開 OAuth client，將 Client ID／Secret 貼入去。
4. Authentication → URL Configuration：Site URL 同 Redirect URLs 加你個網址（例如 `https://<user>.github.io/<repo>/v1/`）。
5. Project Settings → API：抄 Project URL 同 anon public key，填入 `js/config.js`。
6. 注意：免費 project 一個星期冇人用會暫停，入 Supabase dashboard 撳 Restore 就得。

## 上載（GitHub Pages）
將成個 repo push 上 GitHub → Settings → Pages → Deploy from branch → `main` / root。
App 網址就係 `https://<user>.github.io/<repo>/v1/`。

## 喺 iPhone 安裝
Safari 開網址 → 分享掣 → 加至主畫面。第一次開要上網。

## 改 shell 檔案之後
`sw.js` 入面 `VERSION` 要加一，手機先會攞新版本。

## 未做（之後版本）
線上人仔／頭像（3D）、音效同音樂、食譜分享圈、地圖同傳單價錢、「幫我揀」隨機掣。
