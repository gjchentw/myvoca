# agent-guidelines Specification

## Purpose

定義 `myvoca` 專案的 AI Agent 協作指導原則（`AGENTS.md`）與 OpenSpec 專案設定（`openspec/config.yaml`），規範協作者署名限制、台灣正體中文文件與介面標準、輕量化單檔 HTML 架構護欄、SDD 流程與輕量驗證關卡。

## Requirements

### Requirement: 協作者資訊揭露限制

專案根目錄的 `AGENTS.md` SHALL 規範所有 AI Agent 不得在 commit 訊息、PR 描述、Issue、程式碼註解或任何文件中標示 AI Agent 為共同作者（如 `Co-Authored-By:` trailer），亦 MUST NOT 揭露任何 AI 廠商或 AI 產品署名、noreply 電子郵件、圖示或連結；此規範優先於工具預設行為。

#### Scenario: 檢視協作者揭露規範

- **WHEN** 開發者或 AI Agent 閱讀 `AGENTS.md` 的協作者資訊揭露章節
- **THEN** 文件明確禁止 `Co-Authored-By:` trailer 與任何 AI 廠商／產品署名
- **AND** 明確指出若工具預設會加入相關資訊，必須主動移除

### Requirement: 正體中文與台灣用語規範

`AGENTS.md` SHALL 規範本專案所有說明文件（包含 `README.md`、`AGENTS.md`、`docs/` 與 OpenSpec 產出物）及使用者介面文案一律以正體中文（台灣用語）撰寫，使用全形標點（，。、：；「」），中英文之間建議以半形空白分隔，並提供台灣用語對照表。程式碼識別字、指令、檔案路徑、專有名詞與技術術語可保留原文。

#### Scenario: 撰寫文件或介面文案時查詢用語標準

- **WHEN** AI Agent 撰寫專案文件、OpenSpec 產出物或 App 使用者介面文案
- **THEN** `AGENTS.md` 提供明確的語言、標點規範與台灣用語對照表（如專案／程式／軟體／資料／檔案／預設／設定／介面／物件／函式／變數／伺服器／網路／訊息／支援／品質）

### Requirement: 輕量化開發與單檔 HTML 架構護欄

`AGENTS.md` SHALL 明定 `myvoca` 的輕量化開發與單檔 HTML 交付護欄，包含：
- **最小依賴原則**：避免過度工程與不必要的框架或過重工具鏈；具體技術棧與工具鏈留待後續 bootstrap 提案決定。
- **單一 HTML 建置產物**：全部建置產物 MUST 僅有一個單檔 `.html`，所有執行時所需的 JS、CSS、圖示與資料 SHALL 內嵌於該檔案中，MUST NOT 引用外部或相對路徑資源。
- **本機離線執行與網路限制**：單檔產物 SHALL 能以 `file://` 直接開啟並在離線狀態完整運作；預設 MUST NOT 發出任何對外網路請求（除非未來規格明確核准特定 API 與對應內容安全政策）。
- **響應式裝置支援**：介面 SHALL 採用響應式設計，支援桌機與行動裝置現代瀏覽器。
- **產物納入版控規範**：唯一單檔 HTML 產物 SHALL 直接 commit 進 repo（確切檔名留待 bootstrap 提案決定），且 MUST 由建置流程產出，MUST NOT 直接手動編輯建置產物。

#### Scenario: 規劃後續 bootstrap 或功能提案

- **WHEN** AI Agent 開始規劃 `myvoca` 的建置流程或新功能
- **THEN** `AGENTS.md` 提供清楚的輕量化開發、單檔 HTML 內嵌、`file://` 離線運作、零對外請求、響應式支援與產物版控護欄
- **AND** 不會預設綁定特定前端框架、打包工具或單檔 HTML 檔名

### Requirement: 規格驅動開發（SDD）與 OpenSpec 流程

`AGENTS.md` SHALL 規範本專案採用 OpenSpec 進行規格驅動開發，說明 `openspec/config.yaml`、`openspec/specs/`、`openspec/changes/`、`openspec/changes/archive/` 的職責，並明定「提案 → 確認 → 實作 → 封存」開發流程與免提案例外（錯字修正、格式調整、不影響行為的重構，以及讓程式回復符合既有規格的錯誤修正）。

#### Scenario: AI Agent 準備修改系統行為

- **WHEN** AI Agent 接到新增功能、變更行為或調整架構的任務
- **THEN** `AGENTS.md` 明確要求先建立 OpenSpec 變更提案並經使用者確認後再實作
- **AND** 明確區分可直接修正而免提案的例外情況

### Requirement: 開發必用 Skill 與輕量驗證關卡

`AGENTS.md` SHALL 規定凡建立或修改前端使用者介面時，AI Agent MUST 載入並遵循 `web-app-development` skill；每項任務完成前 SHALL 執行專案既有的建置與測試指令，並驗證單檔 HTML 產物符合無外部資源引用與 `file://` 離線運作規範。此驗證關卡為輕量自我驗證，MUST NOT 強制要求獨立審查代理。

#### Scenario: 完成前端開發任務前的驗證

- **WHEN** AI Agent 實作或修改使用者介面並準備勾選任務完成
- **THEN** `AGENTS.md` 要求已載入並遵循 `web-app-development` skill
- **AND** 要求完成建置、測試與單檔 HTML 規範驗證後才可視為完成

### Requirement: OpenSpec 專案設定與 AGENTS.md 同步

`openspec/config.yaml` SHALL 保留 `schema: spec-driven` 與 `skillsScope: project`，並設定 `context`、`rules.tasks` 與 `operations.apply.guidance`，將台灣正體中文語言規範、輕量化單檔 HTML／離線 `file://` 核心護欄、`web-app-development` skill 要求與輕量驗證關卡同步至 OpenSpec 工作流程，且指向根目錄 `AGENTS.md` 作為完整規範來源。

#### Scenario: 執行 OpenSpec 提案或實作指令

- **WHEN** AI Agent 執行 `openspec instructions` 讀取專案上下文與任務規則
- **THEN** 回傳的 `context` 包含正體中文台灣用語、單檔 HTML 離線護欄與 `AGENTS.md` 參照
- **AND** `rules.tasks` 與 `operations.apply.guidance` 包含 `web-app-development` skill 與輕量建置／測試／單檔規範驗證要求
