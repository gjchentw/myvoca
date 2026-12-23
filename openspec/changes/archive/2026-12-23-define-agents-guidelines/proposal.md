# Proposal

## Why

`myvoca` 是一個以輕量化開發（light-weight development）為核心的單頁英文單字學習 App，且全部建置產物只能有一個單檔 HTML。在開始撰寫任何程式碼與建置骨架前，必須先參考既有單字專案 `mustvoca` 與 `hangman` 的實戰經驗，於根目錄建立明確的 `AGENTS.md` 並同步 `openspec/config.yaml`，確保後續所有 AI Agent 協作都遵守一致的開發護欄、語言規範與 OpenSpec 流程。

## What Changes

- 新增根目錄 `AGENTS.md`，作為本專案 AI Agent 協作的指導原則，涵蓋：
  - **協作者資訊揭露**：禁止於 commit 訊息、PR、Issue、註解或任何文件中加入 `Co-Authored-By:` 或任何 AI 廠商／產品署名。
  - **文件與介面語言**：所有文件、OpenSpec 產出物與使用者介面文案一律採用正體中文（台灣用語）、全形標點與台灣用語對照表。
  - **輕量化開發與單檔 HTML 架構原則**：最小依賴、避免過度工程（具體工具鏈留待後續 bootstrap 提案決定）；全部建置產物僅限單一 HTML 檔，內嵌所有 JS／CSS／圖示／資料，禁止外部或相對路徑資源引用；支援 `file://` 本機離線運作與預設零對外網路請求；響應式支援桌機與行動裝置現代瀏覽器；唯一單檔 HTML 產物比照 `hangman` 直接 commit 進 repo 且須由建置流程產出（檔名留待 bootstrap 提案決定，不可直接手改產物）。
  - **規格驅動開發（SDD）與 OpenSpec 流程**：明定目錄結構、提案 → 確認 → 實作 → 封存的標準流程與例外情況。
  - **開發必用 Skill 與輕量驗證關卡**：前端／UI 開發必須載入並遵循 `web-app-development` skill；每項任務完成前須執行專案既有的建置與測試，並驗證單檔 HTML 規範（無外部引用、可 `file://` 離線運作），不強制獨立審查代理。
- 更新 `openspec/config.yaml`，同步 `context`、`rules.tasks` 與 `operations.apply.guidance`，讓後續 OpenSpec 提案與實作自動帶入上述規範。
- 本次變更不包含任何 App 程式碼、字庫資料或建置腳本（皆留待後續 bootstrap 提案）。

## Capabilities

### New Capabilities

- `agent-guidelines`: 定義 `myvoca` 專案的 AI Agent 協作規範、台灣正體中文文件／介面語言標準、輕量化單檔 HTML 架構護欄、OpenSpec 開發流程與驗證關卡，並與 `openspec/config.yaml` 保持同步。

### Modified Capabilities

（無）

## Impact

- 新增檔案：`AGENTS.md`
- 修改檔案：`openspec/config.yaml`
- 不影響任何執行時期程式碼、相依套件或 CI／CD 設定。
