# Tasks

## 1. 建置骨架、詞庫匯入與測試環境

- [x] 1.1 自 `gjchentw/hangman`（commit `6a9806d`）匯入 `tools/zh_dict.json`，建立 `.gitignore`、`.gitattributes`（標記 `index.html` 與 `tools/zh_dict.json` 為 `linguist-generated=true`）與 `package.json`（僅含 `jsdom` 開發依賴與 `npm test` 指令），執行 `npm install` 確認相依安裝成功且 `tools/zh_dict.json` 包含 68,352 筆有效 JSON 條目。
- [x] 1.2 建立 `tools/build.py`（將 `tools/zh_dict.json` 以 gzip + base64 內嵌至 `src/template.html` 產出根目錄唯一單檔 `index.html`）與測試啟動器 `tests/helpers/boot.mjs`、單檔規範測試 `tests/packaging.test.mjs`，確認執行 `python3 tools/build.py && npm test` 可驗證單檔無外部／相對路徑資源引用、無 `fetch`/`XMLHttpRequest`、可離線解壓詞庫且頁尾標示資料來源與授權。

## 2. 具名單字集管理與本機保存／JSON 匯入匯出

- [x] 2.1 載入並遵循 `web-app-development` skill，於 `src/template.html` 實作核心狀態管理、詞庫離線解壓與啟動錯誤處理、多份具名單字集 CRUD（名稱驗證、刪除確認、使用中切換）、原始文字保留、嚴格字形比對、`word: 自訂詞義` 解析與 300ms 內即時解析預覽；撰寫 `tests/word-lists.test.mjs` 並執行 `python3 tools/build.py && npm test` 確認全數通過。
- [x] 2.2 於 `src/template.html` 實作 `myvoca:v1:` `localStorage` 保存與 `try/catch` 記憶體降級（含頂部無法保存提醒與「立即匯出」按鈕）、損毀資料復原、單一版本化 JSON 匯出（`myvoca-backup-YYYYMMDD.json`）與合併／覆蓋匯入；撰寫 `tests/persistence.test.mjs` 並執行 `python3 tools/build.py && npm test` 確認全數通過。

## 3. 全列式零干擾測驗介面與互動功能

- [x] 3.1 遵循 `web-app-development` skill 實作響應式全列式測驗介面（桌機與行動裝置無水平捲軸）、首次開啟空狀態引導、`onblur` 零干擾柔和顏色批改（不重建列表 DOM、不搶焦點、忽略前後空白與大小寫、空白維持中性色、可隨時修改重填）與 `Enter` 移焦下一題；撰寫對應測試於 `tests/quiz.test.mjs` 並執行 `python3 tools/build.py && npm test` 確認通過。
- [x] 3.2 實作「按住 `Ctrl` 鍵於焦點欄位以淺色暫時顯示答案提示」（放開 `Ctrl`、按下組合鍵、欄位失焦或視窗 `blur` 時立即恢復原本作答內容與狀態，不誤觸批改）、隨時切換「隨機排列」（預設，再點擊重新洗牌）與「依單字由短到長排列」（同長度依 A→Z）並保留每題作答狀態，以及即時統計、手動「顯示正解」切換與「清空重作」；補齊 `tests/quiz.test.mjs` 並執行 `python3 tools/build.py && npm test` 確認全數通過。

## 4. 文件同步與最終單檔整合驗證

- [x] 4.1 更新 `README.md`（使用說明、快捷鍵說明、建置與測試指令，以及 `hangman` commit `6a9806d`／ECDICT MIT／OpenCC Apache-2.0 資料來源與授權標示），並確認所有介面文案與文件皆符合正體中文台灣用語規範。
- [x] 4.2 執行完整建置與測試 `python3 tools/build.py && npm test`，並驗證最終單檔 `index.html` 可直接以 `file://` 離線開啟運作、無 console 錯誤且符合響應式與無外部資源規範。
