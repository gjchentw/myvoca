# Design

## Context

詳見 `proposal.md` 的背景與需求。本專案目前僅有 `AGENTS.md`、`openspec/`、`LICENSE` 與空白 `README.md`，需從零建置第一版符合 `AGENTS.md` 輕量化與單檔 HTML 護欄的單字測驗 App。

參考來源：
- **`gjchentw/hangman`**（commit `6a9806d`）：提供單一 HTML 模板 + Python 建置腳本（gzip + base64 內嵌 `zh_dict.json` + 原生 `DecompressionStream` 解壓）+ `node --test`／`jsdom` 的極輕量開發模式，以及已修正為台灣正體中文的 68,352 字 `zh_dict.json`（約 3.66 MB，壓縮編碼後約 1.5 MB）。
- **`gjchentw/mustvoca`**：提供多份具名單字集（增／改／刪／切換使用中、保留原始輸入、即時預覽）、`localStorage` 命名空間與降級保護、版本化 JSON 匯入／匯出的實戰規格模型。

## Goals / Non-Goals

**Goals:**
- 建立極輕量且可重現的單檔建置與驗證管線（`src/template.html` + `tools/build.py` → `index.html`，`npm test` 跑 `node --test` + `jsdom`）。
- 實作流暢、零干擾的全列式拼字測驗（`onblur` 顏色批改、`Enter` 跳下一題、`Ctrl` 鍵單題淺色暫時偷看答案、即時排序切換保留作答狀態）。
- 支援多份具名單字集、嚴格字形比對、`word: 自訂詞義` 覆寫、本機自動保存與 JSON 合併／覆蓋匯入。

**Non-Goals:**
- 不引入前端框架（React／Preact／Vue）、不引入 TypeScript 編譯器或打包工具（Vite／Webpack）。
- 不做變化形自動轉原形（`went → go`）、不做克漏字例句、不做語音 TTS、不串接任何 LLM 或外部 API。
- 不實作雲端帳號同步或跨裝置伺服器。

## Decisions

### 1. 檔案結構與建置方式

```text
index.html             # 建置產物（單檔自包含，~1.5 MB，COMMITTED，不可手改）
src/
  template.html        # 單一原始碼模板（HTML + CSS + Vanilla JS IIFE）
tools/
  zh_dict.json         # 自 hangman commit 6a9806d 匯入之 68,352 字台灣中文詞庫（COMMITTED）
  build.py             # 將 zh_dict.json gzip+base64 內嵌至 template.html 產出 index.html
tests/
  helpers/boot.mjs     # 以 jsdom 載入建置產物 index.html（注入 DecompressionStream / Blob 等）
  packaging.test.mjs   # 驗證單檔規範：無外部資源引用、無 fetch/XHR、授權標示、離線載入
  word-lists.test.mjs  # 驗證單字集 CRUD、嚴格字形比對、word: 自訂詞義、即時預覽
  persistence.test.mjs # 驗證 myvoca:v1: localStorage、降級提醒、JSON 匯出與合併／覆蓋匯入
  quiz.test.mjs        # 驗證全列測驗、onblur 批改、Enter 移焦、Ctrl 暫時提示、排序保留狀態
package.json           # 僅含 devDependencies: { jsdom } 與 scripts.test: "node --test"
.gitattributes         # 標記 index.html 與 tools/zh_dict.json 為 linguist-generated
```

- **理由**：比照 `hangman` 以單一模板與 Python 標準函式庫 `gzip`/`base64` 建置，建置零第三方套件、執行時間不到 1 秒，且測試直接驗證最終交付的 `index.html`，確保測試與線上／離線行為完全一致。
- **替代方案**：TypeScript + Vite singlefile（`mustvoca` 模式）。雖具靜態型別檢查，但會增加大量 devDependencies 與建置複雜度，故不採用。

### 2. 狀態管理與零干擾 DOM 更新（避免 `onblur` 重繪搶焦點）

- **決策**：在 Vanilla JS IIFE 中以單一 `state` 物件管理單字集、排序模式、每題作答紀錄（`answers: Map<word, { value: string, status: 'idle' | 'correct' | 'wrong' }>`）與 `ctrlPeek` 狀態。
  - **關鍵細節**：使用者在測驗頁填寫單題 `input` 並觸發 `onblur` 時，**只更新該題容器的 CSS class 與頂部統計數字，絕對不重建整張題目列表 DOM**。
  - **理由**：若在 `onblur` 時整頁重新 `replaceChildren`，會立刻中斷瀏覽器正要移往下一個 `input` 的焦點（`Tab` 或滑鼠點擊下一題），直接違反「不得干擾下一題作答」的核心需求。只有在切換單字集、切換排序或清空重作時，才重新排列／重建題目列表 DOM。

### 3. `Ctrl` 鍵淺色暫時提示答案的狀態機

- **決策**：以 `state.peek = { word, inputEl, savedValue, savedSelectionStart, savedSelectionEnd } | null` 追蹤當前偷看狀態：
  1. `keydown`：若 `e.key === 'Control'`、非重複事件（`!e.repeat`）、沒有其他修飾鍵（`!e.altKey && !e.metaKey && !e.shiftKey`）、且 `document.activeElement` 是測驗題目的 `<input data-word="...">`，則：
     - 記錄 `savedValue = inputEl.value` 與游標位置；
     - 將 `inputEl.value = word` 並加上 `.is-peeking` class（淺色提示字色與輕微斜體／柔和對比）；
     - 鎖定 `inputEl.readOnly = true`（防止按住 `Ctrl` 期間意外修改文字）——但若使用者接著按下任何非 `Control` 鍵（例如 `Ctrl+C`、`Ctrl+V`、`Ctrl+A`），在該 `keydown` 立即結束 peek 並還原 `savedValue` 與 `readOnly = false`，讓瀏覽器原生組合鍵正常作用！
  2. 結束 peek 並還原的時機（任一觸發即還原）：
     - `keyup` 且 `e.key === 'Control'`
     - `keydown` 且 `e.key !== 'Control'`（使用者實際要按組合鍵）
     - `inputEl` 觸發 `blur`（在執行 `onblur` 批改**之前**先還原 `savedValue`，確保批改比對的是使用者原本的作答而非答案提示！）
     - `window` 觸發 `blur` 或 `document` `visibilitychange`（切換分頁／視窗時防止提示卡住）
- **理由**：此設計保證 `Ctrl` 提示完全不汙染使用者的作答草稿、不會誤觸答對判定、不會在切視窗後卡住，且不破壞 `Ctrl+C/V/A` 等常用快捷鍵。

### 4. 單字集解析規則與 `word: 自訂詞義`

- **決策**：逐行解析原始輸入文字：
  - 先移除前後空白；空行略過。
  - 檢查是否符合 `/^([A-Za-z][A-Za-z'-]*)\s*[:：]\s*(.+)$/`：若是，單字為 `match[1].toLowerCase()`，自訂詞義為 `match[2].trim()`。
  - 否則以 `/[\s,]+/` 拆分成多個 token，轉小寫，詞義為 `null`（測驗時自動取 `DICT[word]`）。
  - 檢查 `Object.prototype.hasOwnProperty.call(DICT, word)`：存在者加入 `valid`（若已出現過則去重，保留首次出現順序與詞義），不存在者加入 `excluded`（同樣去重）。
- **理由**：同時支援整批貼上（逗號／空白／換行分隔）與單行指定詞義（`run: 經營；管理`），且嚴格遵守「只測驗詞庫內精確字形」。

### 5. `localStorage` 與 JSON 備份格式

- **鍵值前綴**：`myvoca:v1:lists`、`myvoca:v1:activeId`。
- **JSON 備份結構**：
  ```json
  {
    "version": 1,
    "exportedAt": "2026-12-23T13:00:00.000Z",
    "activeListName": "第一課",
    "lists": [
      { "name": "第一課", "rawText": "apple, banana\nrun: 經營；管理" }
    ]
  }
  ```
- **匯入衝突**：選擇「合併」時，若名稱已存在（不分大小寫），依序嘗試 `名稱 (2)`、`名稱 (3)`… 直到不重複；選擇「覆蓋」時，驗證檔案合法後一次取代。

### 6. UI 視覺與響應式設計（遵循 `web-app-development` skill）

- 實作階段將載入 `web-app-development` skill，設計乾淨、專注閱讀與書寫的紙本測驗質感介面：
  - 頂部精簡導覽列：品牌標題、單字集快速切換下拉選單、「測驗」與「單字集管理」視圖切換。
  - 測驗頁固定精簡工具列：排序切換按鈕（「隨機排列」／「由短到長」）、即時統計徽章、「顯示正解」切換、「清空重作」按鈕，以及低調的快捷鍵提示（`按住 Ctrl 偷看答案・Enter 下一題`）。
  - 每一題採清楚的單列（桌機：左側固定寬度輸入欄 + 右側詞義；行動裝置：上下堆疊或緊湊排列，無水平捲軸），答對／答錯透過柔和背景與邊框色呈現，並附語意 `aria-label`／狀態標示兼顧無障礙。

## Risks / Trade-offs

- **[單檔 `index.html` 約 1.5 MB 納入版控]** → 在 `.gitattributes` 標記 `index.html linguist-generated=true` 與 `tools/zh_dict.json linguist-generated=true`，避免污染 GitHub PR diff 檢視。
- **[行動裝置沒有實體 `Ctrl` 鍵]** → 工具列保留手動「顯示正解」切換鈕，確保手機與平板使用者同樣能檢討答案。
- **[部分瀏覽器對 `file://` 下的 `localStorage` 限制較嚴格]** → 所有讀寫皆包 `try/catch`，失敗時自動降級記憶體暫存並於頂部提示與提供「立即匯出」按鈕。
