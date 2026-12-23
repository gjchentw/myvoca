# Spec Delta

## ADDED Requirements

### Requirement: 透過 GitHub Actions 從 main 自動部署單檔至 GitHub Pages

專案 SHALL 提供 `.github/workflows/deploy.yml`，於推送至 `main`、建立 Pull Request 或手動觸發（`workflow_dispatch`）時執行自動化驗證；驗證流程 SHALL 執行 `npm ci`、檢查建置產物與原始碼同步（`python3 tools/build.py && git diff --exit-code index.html`）並執行 `npm test`。唯有驗證通過且非 Pull Request 事件時，deploy job SHALL 僅打包根目錄單檔 `index.html` 發布至 GitHub Pages，MUST NOT 將專案原始碼、詞庫原始檔或規格目錄一併發布至網站目錄。

#### Scenario: 推送至 main 且測試與建置同步皆通過

- **WHEN** 變更推送至 `main` 分支，且 `python3 tools/build.py && git diff --exit-code index.html` 與 `npm test` 皆通過
- **THEN** GitHub Actions 僅將 `index.html` 打包進 `_site/index.html` 並部署至 GitHub Pages
- **AND** 若尚未啟用 Pages，由 `configure-pages` 的 `enablement: true` 自動啟用

#### Scenario: Pull Request 觸發工作流程

- **WHEN** 開發者建立或更新 Pull Request
- **THEN** Workflow 只執行 `test` job（建置同步檢查與 `npm test`）
- **AND** 不執行 `deploy` job

#### Scenario: 忘記重新建置 index.html

- **GIVEN** 變更修改了 `src/template.html` 或 `tools/zh_dict.json`，但未重新建置 `index.html`
- **WHEN** Workflow 執行建置同步檢查
- **THEN** `git diff --exit-code index.html` 失敗並阻擋部署
