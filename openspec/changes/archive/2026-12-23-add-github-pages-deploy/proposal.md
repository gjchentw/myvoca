# Proposal

## Why

`myvoca` 已產出可離線運作的唯一單檔 `index.html`，但目前尚未建立自動化測試與 GitHub Pages 發布流程。參考 `gjchentw/hangman` 的部署實務，導入 GitHub Actions workflow 後，即可在推送至 `main` 時自動驗證單檔同步與全部測試，並僅將單檔 `index.html` 發布至 GitHub Pages（`https://gjchentw.github.io/myvoca/`），讓使用者免下載即可線上開啟，同時避免公開託管原始碼與開發檔案。

## What Changes

- 新增 `.github/workflows/deploy.yml`：
  - 觸發事件：`push` 至 `main`、`pull_request`、`workflow_dispatch`。
  - `test` job（最小權限 `contents: read`）：執行 `npm ci`、驗證單檔建置產物同步（`python3 tools/build.py && git diff --exit-code index.html`）以及 `npm test`。
  - `deploy` job（`needs: test`，`if: github.event_name != 'pull_request'`，`concurrency: pages`）：僅將 `index.html` 複製到 `_site/index.html`，使用 `actions/configure-pages@v5`（`enablement: true`）、`actions/upload-pages-artifact@v3` 與 `actions/deploy-pages@v4` 自動部署至 GitHub Pages。
- 更新 `README.md`，補充線上使用網址（GitHub Pages）與自動部署流程說明。

## Capabilities

### New Capabilities

（無）

### Modified Capabilities

- `app-packaging`: 新增透過 GitHub Actions 從 `main` 自動驗證並部署唯一單檔 `index.html` 至 GitHub Pages 的交付需求。

## Impact

- 新增檔案：`.github/workflows/deploy.yml`
- 修改檔案：`README.md`
- 不影響單檔 `index.html` 的執行時期程式碼、詞庫或離線運作行為。
