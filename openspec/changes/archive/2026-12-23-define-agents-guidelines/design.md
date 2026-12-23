# Design

## Context

詳見 `proposal.md` 的背景說明。目前 `myvoca` 剛完成 OpenSpec 初始化（`openspec/config.yaml` 僅含預設的 `schema: spec-driven` 與 `skillsScope: project`），根目錄尚無 `AGENTS.md`，也還沒有任何應用程式程式碼。

本設計參考兩個既有的個人單字專案經驗：
- **`mustvoca`**：具備完整的 `AGENTS.md` 與 `openspec/config.yaml` 結構，但採用較重的現代前端工具鏈（Preact + TypeScript + Vite singlefile + ESLint + Prettier + Vitest + Playwright + axe-core），並強制要求 `frontend-ui-engineering`、`code-review-and-quality` 與獨立審查代理。
- **`hangman`**：走極輕量化路線（純 Vanilla HTML 模板 + 簡單建置腳本 + `node --test` + `jsdom`），並將產出的單檔 HTML 直接 commit 進 repo，方便本機下載與 GitHub Pages 直接發布。

## Goals / Non-Goals

**Goals:**
- 結合 `mustvoca` 的 SDD／語言／署名紀律與 `hangman` 的輕量化單檔交付哲學，形成清晰的 `AGENTS.md`。
- 讓 `openspec/config.yaml` 的 `context`、`rules.tasks` 與 `operations.apply.guidance` 與 `AGENTS.md` 保持單一事實來源（不重複貼滿整份細節，而是摘要關鍵約束並指向 `AGENTS.md`）。

**Non-Goals:**
- 不在此變更中決定具體前端技術棧、測試框架、建置腳本語言或單檔 HTML 的檔名（留待下一個 bootstrap 提案）。
- 不建立任何應用程式碼、字庫資料、CI workflow 或 `package.json`。

## Decisions

### 1. 輕量化原則採「原則先行、工具鏈延後」

- **決策**：在 `AGENTS.md` 中明定「最小依賴、避免過度工程、單檔 HTML 內嵌、`file://` 離線運作、預設零對外請求、產物 commit 進 repo 且不可手改」，但不預先鎖死特定建置工具（如 Python vs Node 腳本）或單檔檔名（如 `index.html` vs `myvoca.html`）。
- **理由**：讓指導原則穩定跨越多個版本；具體工具選擇與檔名依下一個 bootstrap 提案的實際需求決定，避免過早耦合。
- **替代方案**：直接比照 `hangman` 釘死 Vanilla JS + Python，或比照 `mustvoca` 釘死 Preact + Vite。兩者都過早限制了 bootstrap 階段的評估空間，因此不採用。

### 2. 以 `web-app-development` skill 與輕量驗證取代 `mustvoca` 的重型審查關卡

- **決策**：移除 `mustvoca` 對 `agent-skills:frontend-ui-engineering`、`agent-skills:code-review-and-quality` 與獨立審查代理的強制要求；改為規範前端／UI 開發必載入 `web-app-development` skill，並於任務完成前執行專案既有的建置、測試與單檔 HTML 規範驗證。
- **理由**：符合 `myvoca` 輕量化開發（light-weight development）的定位，且對應目前 Antigravity 環境中實際可用的 `web-app-development` skill，降低每次變更的流程摩擦同時維持單檔與離線品質底線。
- **替代方案**：完整沿用 `mustvoca` 的獨立審查代理與多軸審查清單。因過重且依賴本環境未安裝的外部 skill 名稱，故不採用。

### 3. `AGENTS.md` 與 `openspec/config.yaml` 分工

- **決策**：
  - `AGENTS.md` 作為完整且可獨立閱讀的 AI Agent 指導原則（5 個章節：協作者資訊揭露、文件與介面語言、輕量化開發與單檔 HTML 原則、規格驅動開發與 OpenSpec、開發必用 Skill 與驗證關卡）。
  - `openspec/config.yaml` 保留精簡的 `context`、`rules.tasks` 與 `operations.apply.guidance`，只放入 OpenSpec 產出物與 apply 階段必須自動注入的約束，並明確指引查閱 `AGENTS.md`。
- **理由**：避免 `openspec/config.yaml` 過長導致每次 `openspec instructions` 浪費大量 context token，同時防止兩份文件內容漂移。

### 4. 響應式支援桌機與行動裝置

- **決策**：於 `AGENTS.md` 明定介面採響應式設計，支援桌機與行動裝置現代瀏覽器（不同於 `mustvoca` 僅支援桌機）。
- **理由**：單檔離線 HTML 單字 App 常見於手機與桌機雙場景使用，預先立為設計護欄可避免後續 UI 寫死桌機版面。

## Risks / Trade-offs

- **[尚未有建置與測試指令前，驗證關卡無指令可跑]** → 在 `AGENTS.md` 中寫明「執行專案既有的建置與測試指令（於專案建立建置與測試流程後生效）」，避免在純文件提案階段產生矛盾。
- **[單檔 HTML 直接 commit 進 repo 可能造成 diff 龐大]** → 在 `AGENTS.md` 明確要求「產物必須由建置流程產出、不可直接手改」，後續 bootstrap 提案可搭配 `.gitattributes` 標記 generated／linguist-generated 以改善 PR 檢視體驗。
