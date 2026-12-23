# app-packaging Specification

## Purpose

定義 `myvoca` 的單檔 HTML 交付形式、內嵌 `hangman` 台灣正體中文詞庫的離線載入機制、零外部資源與零對外請求保證、資料來源授權標示與建置產物驗證。

## Requirements

### Requirement: 建置產出唯一單檔 HTML

建置流程 SHALL 從原始模板（`src/template.html`）與詞庫資料（`tools/zh_dict.json`）產出專案根目錄唯一的單檔 HTML 產物 `index.html`，且 `index.html` 直接納入版控供使用者下載或 GitHub Pages 發布。開發者 MUST NOT 直接手動編輯 `index.html`。

#### Scenario: 執行正式建置指令

- **WHEN** 開發者執行 `python3 tools/build.py`
- **THEN** 專案根目錄產生最新的單檔 `index.html`
- **AND** `index.html` 不依賴任何外部或相對路徑的 JavaScript、CSS、字型、圖片或資料檔

### Requirement: 所有資源內嵌且無外部引用

成品 `index.html` SHALL 內嵌執行時所需的全部程式碼、樣式、圖示與詞庫資料，MUST NOT 以 `http:`、`https:`、`//` 或相對路徑載入任何資源，亦 MUST NOT 包含任何 `fetch`、`XMLHttpRequest` 或對外網路請求。

#### Scenario: 靜態檢查單檔產物

- **WHEN** 測試或驗證腳本檢查 `index.html` 中的 `script`、`link`、`img`、`source` 元素、CSS `url()` 與程式碼
- **THEN** 不存在任何指向外部網址或相對路徑的資源載入
- **AND** 不存在任何對外網路請求呼叫

### Requirement: 內嵌台灣中文詞庫並可離線解壓

`index.html` SHALL 以 gzip + base64 內嵌來自 `gjchentw/hangman`（commit `6a9806d`）的 68,352 字台灣正體中文詞庫（`tools/zh_dict.json`），並於頁面啟動時透過瀏覽器原生 `DecompressionStream` 離線解壓。若瀏覽器缺少必要原生功能或詞庫損毀，App MUST 顯示正體中文錯誤提示，不得呈現空白畫面。

#### Scenario: 本機 file:// 離線開啟

- **GIVEN** 裝置已完全中斷網路連線
- **WHEN** 使用者以現代瀏覽器從 `file://` 直接開啟 `index.html`
- **THEN** App 離線解壓內建詞庫並完成初始化
- **AND** 使用者可以建立單字集並進行完整測驗

#### Scenario: 詞庫資料損毀或瀏覽器不支援

- **GIVEN** 內嵌詞庫資料損毀，或瀏覽器缺少 `DecompressionStream` 等必要原生 API
- **WHEN** 使用者開啟 `index.html`
- **THEN** 畫面顯示明確的正體中文錯誤說明，而非空白畫面

### Requirement: 資料來源與授權標示

`index.html` 頁面底部與專案 `README.md` SHALL 清楚標示詞庫資料來源與授權資訊，包含 `gjchentw/hangman`（含來源 commit `6a9806d`）、ECDICT（MIT 授權）與 OpenCC（Apache-2.0 授權）。使用者點選頁面底部的來源連結時，SHALL 於新分頁開啟（`target="_blank" rel="noopener noreferrer"`）。

#### Scenario: 查看頁面底部授權標示

- **WHEN** 使用者檢視 `index.html` 頁面底部
- **THEN** 頁尾清楚列出 `hangman`（含 commit 編號）、ECDICT（MIT）與 OpenCC（Apache-2.0）
