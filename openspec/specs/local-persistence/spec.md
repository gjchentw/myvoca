# local-persistence Specification

## Purpose

定義 `myvoca` 在瀏覽器中的本機資料保存、無法寫入儲存空間時的降級提醒，以及版本化單一 JSON 備份檔的匯出與合併／覆蓋匯入流程。

## Requirements

### Requirement: 使用獨立前綴保存並還原單字集

App SHALL 以 `myvoca:v1:` 為 `localStorage` 鍵值前綴保存所有單字集與目前使用中的單字集識別碼，於重新開啟頁面時自動還原，且 MUST NOT 讀取、修改或刪除其他前綴（如 `hangman:v1:` 或 `mustvoca:v1:`）的資料。

#### Scenario: 重新開啟頁面還原單字集

- **GIVEN** 使用者建立「第一課」與「第二課」並切換「第二課」為目前使用中
- **WHEN** 使用者關閉並重新開啟 `index.html`
- **THEN** 兩份單字集皆完整還原，且目前使用中仍為「第二課」

### Requirement: 儲存失敗與資料損毀降級保護

所有 `localStorage` 讀寫操作 MUST 包裹在 `try/catch` 中。若瀏覽器禁止寫入或寫入失敗，App SHALL 自動改用記憶體暫存讓所有功能照常運作，並於畫面頂部持續顯示正體中文提醒（說明關閉頁面後資料將遺失）與「立即匯出」按鈕。若讀到損毀或格式不符的儲存資料，App SHALL 忽略損毀資料恢復預設空狀態並提示使用者，MUST NOT 導致 App 無法啟動。

#### Scenario: 瀏覽器禁止寫入 localStorage

- **GIVEN** 瀏覽器環境禁止寫入 `localStorage`
- **WHEN** 使用者開啟 App 並建立一份單字集
- **THEN** 單字集可正常建立與進行測驗
- **AND** 畫面頂部顯示無法保存提醒與「立即匯出」按鈕

### Requirement: 匯出單一版本化 JSON 備份檔

使用者 SHALL 能將所有單字集（名稱、原始輸入文字、是否為目前使用中）匯出為單一 JSON 檔，檔名格式為 `myvoca-backup-YYYYMMDD.json`，內容包含格式版本欄位（`version: 1`）與匯出時間戳記。

#### Scenario: 匯出單字集備份

- **WHEN** 使用者按下「匯出 JSON」
- **THEN** 瀏覽器下載 `myvoca-backup-YYYYMMDD.json`
- **AND** JSON 內容包含 `version: 1`、所有單字集原始輸入文字與目前使用中標記

### Requirement: 匯入 JSON 備份檔（支援合併與覆蓋）

使用者 SHALL 能選擇先前匯出的 JSON 檔進行匯入，並於匯入前或匯入流程中選擇「合併」或「覆蓋」模式：
- **合併模式**：保留現有單字集並加入匯入清單；若匯入清單名稱與現有清單重複（不分大小寫），自動為匯入清單加上編號後綴（如「第一課 (2)」）避免衝突。
- **覆蓋模式**：以匯入檔案中的所有單字集取代現有全部單字集，並還原其目前使用中清單。
- 若檔案無法解析或格式不符，App MUST 拒絕匯入、以正體中文說明原因，且維持現有資料不變。

#### Scenario: 合併匯入同名單字集

- **GIVEN** 現有單字集包含「第一課」
- **WHEN** 使用者以「合併」模式匯入亦包含「第一課」的 JSON 備份檔
- **THEN** 原有「第一課」保留不變，並新增「第一課 (2)」

#### Scenario: 覆蓋匯入單字集

- **GIVEN** 現有單字集包含「舊清單」
- **WHEN** 使用者以「覆蓋」模式匯入包含「新清單」的 JSON 備份檔
- **THEN** 清單列表僅剩「新清單」

#### Scenario: 匯入損毀 JSON 檔

- **WHEN** 使用者匯入內容無效的檔案
- **THEN** App 顯示正體中文錯誤訊息，且原有單字集完全不受影響

### Requirement: 保存與還原裝置語音偏好

App SHALL 以獨立鍵值 `myvoca:v1:voice` 將語音偏好（`enabled`、`uri`、`rate`、`pitch`）保存於 `localStorage`，於重新開啟頁面時自動還原並套用合法範圍夾限；所有讀寫同樣 MUST 包裹在 `try/catch` 並於損毀時安全退回預設值（`enabled: true`、`uri: null`、`rate: 0.9`、`pitch: 1.0`）。語音偏好屬於裝置設定，MUST NOT 納入單字集 JSON 匯出／匯入備份檔中。

#### Scenario: 重新開啟頁面還原語音設定

- **GIVEN** 使用者將語音設為 `Daniel`、語速設為 `1.25`、音調設為 `1.1`，或關閉全域語音開關
- **WHEN** 使用者重新開啟 `index.html`
- **THEN** 語音選單、語速、音調與全域語音開關皆還原為先前的設定

#### Scenario: 匯出單字集 JSON 不包含語音設定

- **WHEN** 使用者按下「匯出 JSON」
- **THEN** 下載的 `myvoca-backup-YYYYMMDD.json` 僅包含單字集資料，不包含 `myvoca:v1:voice` 設定
