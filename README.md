# myvoca

輕量化、單檔離線運作的英文單字拼字測驗 App。可以直接線上開啟 [GitHub Pages](https://gjchentw.github.io/myvoca/)，或下載根目錄的 `index.html` 以現代瀏覽器從本機開啟（`file://`），不需安裝、不需架站、預設零對外網路請求。

## 主要功能

- **全列式零干擾測驗**：一次列出目前單字集的全部單字，每題包含一個拼字輸入欄與指定測驗詞義。
- **離開欄位即時批改（`onblur`）**：移開焦點即以柔和顏色標示答對／答錯（忽略前後空白與大小寫，空白維持未作答中性色），不彈窗、不搶焦點、不干擾下一題作答；隨時可回去重填更新結果。
- **流暢鍵盤操作**：
  - 按 `Enter` 鍵直接移焦至下一題。
  - 在輸入欄擁有焦點時，按住 `Ctrl` 鍵會以淺色暫時顯示該題正確拼字作為提示（語音啟用時同步念出該題單字），放開 `Ctrl`（或按下組合鍵／失焦）即刻恢復原本作答內容，不誤觸批改。
- **離線合成語音發音**：
  - 每題皆附發音圖示按鈕，點擊作答中題目的發音按鈕不會導致輸入欄失焦或提早判錯。
  - 測驗工具列提供全域「啟用語音」開關（關閉時同步停用所有發音按鈕）、分組英文合成語音選單（自動排除 macOS 特效語音）、語速與音調調整及重設功能，設定自動保存於裝置本機（`myvoca:v1:voice`）。
- **即時切換排序**：預設「隨機排列」（重複點擊可重新洗牌），可隨時切換為「依單字由短到長」（同長度依字母 A→Z），切換時完整保留每題已填寫內容與對錯顏色。
- **多份具名單字集管理**：
  - 支援建立、編輯、改名、刪除與切換多份單字集，並保留原始輸入文字。
  - 以空白、逗號或換行分隔單字，亦可在獨立行以 `word: 自訂詞義`（相容全形 `：`）覆寫該題要考的詞義。
  - 嚴格比對內建 68,352 字台灣中文詞庫，不做變化形自動轉原形，即時預覽「可以測驗」與「不在字庫，已排除」清單。
- **本機保存與 JSON 備份**：自動保存於瀏覽器 `localStorage`（前綴 `myvoca:v1:`），並支援單一版本化 JSON 檔（`myvoca-backup-YYYYMMDD.json`）匯出與合併／覆蓋匯入。

## 開發、建置與測試

本專案採極輕量化架構：原始碼集中在 `src/template.html`，透過 Python 腳本將詞庫壓縮內嵌為根目錄唯一的單檔產物 `index.html`（**請勿直接手動編輯 `index.html`**）。

```bash
# 安裝測試依賴（僅 jsdom）
npm install

# 從 src/template.html 與 tools/zh_dict.json 重新建置 index.html
python3 tools/build.py

# 對建置後的 index.html 執行自動化測試
npm test
```

## 部署

推送到 `main` 分支會觸發 [`.github/workflows/deploy.yml`](.github/workflows/deploy.yml)：先驗證 `index.html` 與原始碼同步並跑完所有測試，通過後僅將單檔 `index.html` 發布至 GitHub Pages（`https://gjchentw.github.io/myvoca/`）。Pull Request 只執行測試，不會部署。

Workflow 會在第一次執行時透過 `configure-pages`（`enablement: true`）自動啟用 Pages，不需手動設定。若帳號或組織政策禁止自動啟用，請至 **Settings → Pages → Build and deployment → Source** 手動選擇 **GitHub Actions**。

## 資料來源與授權

本專案內建詞庫直接匯入自 `gjchentw/hangman`（commit `6a9806d`）的台灣正體中文詞庫：

| 來源 | 內容 | 授權 |
| --- | --- | --- |
| [gjchentw/hangman](https://github.com/gjchentw/hangman/commit/6a9806d) | 台灣正體中文詞庫整理與人工補譯（`tools/zh_dict.json`，68,352 字） | MIT |
| [ECDICT](https://github.com/skywind3000/ECDICT) | 原始英漢詞典資料 | MIT |
| [OpenCC](https://github.com/BYVoid/OpenCC) | 簡體轉正體（`s2twp`） | Apache-2.0 |