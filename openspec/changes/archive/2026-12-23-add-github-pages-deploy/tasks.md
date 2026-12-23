# Tasks

## 1. 建立 GitHub Pages 自動部署 Workflow

- [x] 1.1 建立 `.github/workflows/deploy.yml`（觸發於 `push` `main`、`pull_request`、`workflow_dispatch`；`test` job 執行 `npm ci`、`python3 tools/build.py && git diff --exit-code index.html` 與 `npm test`；`deploy` job 僅於非 PR 時打包 `_site/index.html` 並以 `configure-pages` `enablement: true`、`upload-pages-artifact`、`deploy-pages` 部署），並驗證 YAML 語法正確與本地執行 `python3 tools/build.py && git diff --exit-code index.html && npm test` 全數通過。

## 2. 更新文件說明

- [x] 2.1 更新 `README.md`，補充 GitHub Pages 線上使用網址（`https://gjchentw.github.io/myvoca/`）、自動部署流程與首次啟用備援說明，並確認全文符合正體中文台灣用語規範。

## Workflow follow-up

- 完成並封存變更後，推送分支並開啟 PR 或合併至 `main`，以觸發首次 GitHub Pages 部署。
