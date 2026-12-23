# Tasks

## 1. 建立 `AGENTS.md` 指導原則

- [x] 1.1 建立專案根目錄 `AGENTS.md`，撰寫「1. 協作者資訊揭露」與「2. 文件與介面語言」（含台灣用語對照表與全形標點規範），並逐條核對符合 `specs/agent-guidelines/spec.md` 的協作者與語言要求。
- [x] 1.2 於 `AGENTS.md` 補齊「3. 輕量化開發與單檔 HTML 原則」（最小依賴、單一 HTML 內嵌產物、`file://` 離線運作、預設零對外請求、響應式支援桌機與行動裝置、產物納入版控且不可手改），並確認未預先綁定具體工具鏈或單檔檔名。
- [x] 1.3 於 `AGENTS.md` 補齊「4. 規格驅動開發（SDD）與 OpenSpec」與「5. 開發必用 Skill 與驗證關卡」（規範前端／UI 必載入 `web-app-development` skill 及任務完成前的輕量建置／測試／單檔規範驗證），確認全文使用正體中文台灣用語且無簡體或非台灣用語殘留。

## 2. 同步 `openspec/config.yaml`

- [x] 2.1 更新 `openspec/config.yaml`，保留 `schema: spec-driven` 與 `skillsScope: project`，加入 `context`、`rules.tasks` 與 `operations.apply.guidance`，將語言、單檔離線護欄、`web-app-development` skill 與輕量驗證規則同步至 OpenSpec 設定並指向 `AGENTS.md`。
- [x] 2.2 執行 `openspec context --json` 與 `openspec validate define-agents-guidelines`，確認 `openspec/config.yaml` 語法正確、能正確載入專案 `context`，且變更提案通過格式驗證。
