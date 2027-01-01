# dinopeng.com 首頁

這個 repo 只負責 `https://dinopeng.com/` 的首頁、`https://dinopeng.com/experiments/` 的實驗作品頁、`https://dinopeng.com/contact/` 的合作需求頁，以及根目錄下的歷史頁面。

各專案由自己的 repo 發布到 `https://dinopeng.com/<repo 名稱>/`，不要把專案內容放進這裡。

## 內容

- `index.html`：首頁，包含文章標籤與隨機文章卡片、三件作品、簡介與聯絡方式。卡片從 `/blog/rss.xml` 隨機抽出，可以依標籤篩選或換一張；讀不到 RSS 時，顯示頁面上的備用文章，標籤則連到 Blog 的標籤頁。Blog 新增標籤時，要手動加到 `index.html` 的標籤清單。舊的作品錨點（`/#exhibit-01` 等）會轉到實驗作品頁。
- `robots.txt`、`sitemap.xml`：給搜尋引擎的網址清單，新增作品時要一起更新。Blog 有自己的 sitemap。
- `experiments/index.html`：實驗作品頁，包含樣式、專案清單與互動程式。
- `contact/index.html`：合作需求表單。首頁的合作項目用 `?type=` 帶入選項；表單由 Formspree 代收並轉寄，網址在 `<form action>`。送出成功時會在 GA4 記錄 `generate_lead` 事件，只帶合作方式（`service_type`），不帶個人資料。
- `assets/`：首頁與實驗作品頁共用的圖片，以及歷史頁面使用的圖示。
- `ai_industry_penetration*.html`：AI Data 的歷史版本，只為保留舊網址，不再更新。目前版本在 `aidata` repo。
- `tests/homepage.test.mjs`：只檢查首頁、實驗作品頁、合作需求頁與歷史頁面，不檢查其他專案。

## 更新首頁

1. 修改 `index.html`、`experiments/index.html`、`contact/index.html` 或 `assets/`。
2. 執行 `npm test`。
3. 用 `python3 -m http.server 8000` 在本機確認畫面。
4. 開 PR。合併到 `main` 後會直接上線。

新增專案時，在 `experiments/index.html` 的專案清單加入連結與預覽圖，並更新測試中的專案名稱。預覽圖在 `assets/projects/`：`.png` 是 1280×720 的原圖，頁面使用壓縮後的 `.webp`。

不要另建名為 `experiments` 或 `contact` 的 repo 並開啟 Pages，否則網址會與這裡的頁面衝突。
