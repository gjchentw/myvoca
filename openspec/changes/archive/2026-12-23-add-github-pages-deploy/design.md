# Design

## Context

詳見 `proposal.md`。`gjchentw/myvoca` 為 public repository，預設分支為 `main`，目前尚未啟用 GitHub Pages。根目錄的 `index.html` 已是完整的單檔離線 App。本設計比照 `gjchentw/hangman` 的 `.github/workflows/deploy.yml` 建立最小權限、具測試與建置同步把關的自動部署管線。

## Goals / Non-Goals

**Goals:**
- 推送至 `main` 時先驗證單檔產物同步與全部測試，通過後自動部署單檔 `index.html` 至 GitHub Pages。
- Pull Request 只執行驗證、不部署。
- 使用 `actions/configure-pages@v5` 的 `enablement: true`，免去首次手動設定 Pages。

**Non-Goals:**
- 不在 CI 中自動 commit 回寫 `index.html`（應由開發者在提交前本地重建）。
- 不設定自訂網域（維持預設 `https://gjchentw.github.io/myvoca/`）。

## Decisions

### 1. 採 GitHub Actions 而非 Branch 直接託管

- **決策**：以 `.github/workflows/deploy.yml` 僅將 `index.html` 複製到 `_site/index.html` 並透過 `upload-pages-artifact`／`deploy-pages` 發布。
- **理由**：相較於 GitHub Settings 的「Deploy from a branch (`main` / root)」，Actions 可確保測試與建置同步失敗時阻擋部署，且不會把 `tools/zh_dict.json`、`src/`、`tests/`、`openspec/` 等檔案一併暴露為靜態網站路徑。

### 2. 加入建置產物同步檢查

- **決策**：在 `test` job 中執行 `python3 tools/build.py && git diff --exit-code index.html`。
- **理由**：`tools/build.py` 使用 `gzip.compress(..., mtime=0)` 具決定性輸出（deterministic output）；只要原始碼與詞庫未變，重建後的 `index.html` 會逐位元組相同。若開發者改了 `src/template.html` 卻忘記重建 `index.html`，CI 會立即攔截。

## Risks / Trade-offs

- **[帳號或組織政策可能停用 `configure-pages` 自動啟用]** → 若首次部署因權限無法自動啟用 Pages，於 `README.md` 註明可至 **Settings → Pages → Build and deployment → Source** 手動切換為 **GitHub Actions**。
