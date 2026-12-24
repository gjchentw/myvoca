# Design

## Context

詳見 `proposal.md`。目前 `myvoca` 的測驗頁已實作全列式輸入、`onblur` 零干擾批改與按住 `Ctrl` 鍵淺色暫時顯示答案提示。本次變更承襲 `gjchentw/hangman` 的 Web Speech API 實作經驗，補上每題內嵌 SVG 發音按鈕、`Ctrl` 鍵同步發音，以及可全域開關的合成語音設定列。

## Goals / Non-Goals

**Goals:**
- 每題都有直覺、零外部依賴的內嵌 SVG 發音按鈕，且點擊作答中題目的發音按鈕不觸發 `onblur` 提前判錯。
- 按住 `Ctrl` 偷看答案時，若語音啟用即同步念出該題單字。
- 提供完整的英文合成語音設定列（全域開關、分組語音選單、語速、音調、重設），避開 macOS 特效語音陷阱，並於 `myvoca:v1:voice` 獨立保存裝置偏好。

**Non-Goals:**
- 不引入任何外部音檔或線上 TTS API（全程使用瀏覽器原生 `window.speechSynthesis`，維持 100% 離線）。
- 不將裝置語音偏好混入單字集 JSON 備份檔。

## Decisions

### 1. 承襲 `hangman` 的語音挑選與分組邏輯

- **決策**：完整沿用 `hangman` 的英文語音篩選（`/^en([-_]|$)/i`）、macOS 特效語音黑名單（`Albert`、`Bad News`、`Bahh`、`Bells`、`Boing`、`Bubbles`、`Cellos`、`Good News`、`Jester`、`Organ`、`Superstar`、`Trinoids`、`Whisper`、`Wobble`、`Zarvox` 等）、推薦語音優先順序（如 `Samantha`、`Google US English`、`Daniel`、`Karen`、`Moira` 等）、口音中文標註（`en-US` 美式、`en-GB` 英式、`en-AU` 澳式、`en-IE` 愛爾蘭等）以及三組 `<optgroup>`（「建議」、「其他英文語音」、「特效語音」）。
- **理由**：macOS 瀏覽器會把特效語音排在清單最前面甚至設為系統預設，`hangman` 已實戰驗證這套分組與自動挑選邏輯能穩定選出自然清晰的美式／英式英文語音。

### 2. 全域開關與停用狀態連動

- **決策**：在 `state.voice` 中以 `{ enabled: true, uri: null, rate: 0.9, pitch: 1 }` 管理語音狀態，並區分「瀏覽器是否可用（`speechAvailable`）」與「使用者是否啟用（`state.voice.enabled`）」：
  - `speechAvailable === false`：停用全域開關、語音選單、語速、音調、重設按鈕與全部 `.quiz-speak-btn`。
  - `speechAvailable === true && !state.voice.enabled`：保留全域開關可點擊；立即呼叫 `speechSynthesis.cancel()` 並停用語音選單、語速、音調、重設按鈕與全部 `.quiz-speak-btn`。
  - `renderQuizView()` 建立每題 `.quiz-speak-btn` 時直接依 `!(speechAvailable && state.voice.enabled)` 設定 `disabled`，切換全域開關時同步更新現有所有 `.quiz-speak-btn` 的 `disabled` 屬性（不重建列表 DOM，不干擾作答焦點）。

### 3. 點擊發音按鈕的零干擾焦點保護

- **決策**：在每題 `.quiz-speak-btn` 綁定 `mousedown` 事件：若 `document.activeElement` 正是同一列（`.quiz-row`）的 `.quiz-input`，呼叫 `e.preventDefault()`，防止瀏覽器在 `mousedown` 時讓該 `<input>` 失焦而提早觸發 `onblur` 批改。
- **理由**：學生輸入到一半想聽發音時，不會因為點擊旁邊的喇叭圖示而瞬間被判紅字；同時按鈕維持標準 `<button type="button">`（不設 `tabindex="-1"`），兼顧鍵盤無障礙操作。

### 4. `Ctrl` 鍵連動發音

- **決策**：在現有 `startCtrlPeek(inputEl)` 中，進入 peek 狀態時呼叫 `speakWord(word)`（內部檢查 `speechAvailable && state.voice.enabled`）。因 `keydown` 已過濾 `!e.repeat` 且 `startCtrlPeek` 在 `state.peek` 存在時直接返回，長按 `Ctrl` 只會發音一次，不會重複觸發。

### 5. JSDOM 測試 Stub

- **決策**：擴充 `tests/helpers/boot.mjs`，支援 `voices` 選項注入 stubbed `speechSynthesis` 與 `SpeechSynthesisUtterance`（記錄 `spoken` 陣列、`cancels` 次數並提供 `voicesChanged()` 觸發器），若未傳入 `voices` 則可模擬無語音支援環境，方便 `tests/voice.test.mjs` 完整驗證各種語音場景。

## Risks / Trade-offs

- **[不同作業系統語音清單差異大]** → 若推薦名單皆未命中，依序退回第一個非特效的 `default` 英文語音、第一個非特效英文語音、第一個英文語音，確保各平台皆能正常發音。
- **[測驗工具列在手機小螢幕上控制項變多]** → 語音設定列採 `flex-wrap: wrap` 獨立一列於排序工具列下方，滑桿使用精簡寬度，確保 320px 寬度下無水平捲軸。
