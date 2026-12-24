# Spec Delta

## ADDED Requirements

### Requirement: 保存與還原裝置語音偏好

App SHALL 以獨立鍵值 `myvoca:v1:voice` 將語音偏好（`enabled`、`uri`、`rate`、`pitch`）保存於 `localStorage`，於重新開啟頁面時自動還原並套用合法範圍夾限；所有讀寫同樣 MUST 包裹在 `try/catch` 並於損毀時安全退回預設值（`enabled: true`、`uri: null`、`rate: 0.9`、`pitch: 1.0`）。語音偏好屬於裝置設定，MUST NOT 納入單字集 JSON 匯出／匯入備份檔中。

#### Scenario: 重新開啟頁面還原語音設定

- **GIVEN** 使用者將語音設為 `Daniel`、語速設為 `1.25`、音調設為 `1.1`，或關閉全域語音開關
- **WHEN** 使用者重新開啟 `index.html`
- **THEN** 語音選單、語速、音調與全域語音開關皆還原為先前的設定

#### Scenario: 匯出單字集 JSON 不包含語音設定

- **WHEN** 使用者按下「匯出 JSON」
- **THEN** 下載的 `myvoca-backup-YYYYMMDD.json` 僅包含單字集資料，不包含 `myvoca:v1:voice` 設定
