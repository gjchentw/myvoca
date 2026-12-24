# Proposal

## Why

目前 `myvoca` 的全列式拼字測驗僅顯示文字詞義與輸入欄，缺少聽音辨字與發音對照輔助。參照 `gjchentw/hangman` 成熟的離線 Web Speech API 實作，為每題補上發音按鈕、`Ctrl` 鍵偷看時同步發音，以及測驗頁可即時調整的全域開關與合成語音設定列，可在完全維持單檔離線與零干擾作答的前提下大幅提升背單字效率。

## What Changes

- **每題發音按鈕（內嵌 SVG，零外部資源）**：
  - 每一題皆配置一顆發音圖示按鈕，點擊即念出該題英文單字（播放前先 `speechSynthesis.cancel()` 防止疊音）。
  - 滑鼠點擊「目前正在焦點作答中」該題的發音按鈕時，於 `mousedown` 阻止該題 `<input>` 失焦，避免打字到一半按發音而提早觸發 `onblur` 判錯。
- **`Ctrl` 鍵連動發音**：
  - 在測驗 `<input>` 按下單獨 `Ctrl` 鍵以淺色偷看答案時，若語音功能為啟用且瀏覽器支援，同步觸發該題單字發音（每按一次念一次，長按不重複觸發）；語音關閉時仍照常淺色提示但不發音。
- **語音設定列與全域開關（承襲 `hangman` 經驗）**：
  - 於測驗工具列下方新增精簡一列語音設定：包含全域「啟用語音」開關（預設啟用）、分組英文語音選單（「建議」、「其他英文語音」、「特效語音」，含 macOS 特效語音黑名單與口音標註）、語速（`0.5`–`2.0`，預設 `0.90`）、音調（`0.0`–`2.0`，預設 `1.0`）與「重設」按鈕。
  - 關閉全域「啟用語音」開關時，立即停止播放並停用（`disabled`）所有題目的發音按鈕與語音／語速／音調／重設控制項。
  - 變更語音、放開語速／音調滑桿或重設時即時試聽（念出目前測驗第一題或範例字）；`voiceschanged` 重複觸發不覆蓋使用者手動選擇；不支援 `speechSynthesis` 或無英文語音時停用全部語音控制並說明原因。
- **裝置語音偏好保存**：
  - 以 `myvoca:v1:voice` 儲存 `{ enabled, uri, rate, pitch }` 於 `localStorage`（包 `try/catch` 並支援降級保護），屬裝置偏好，不納入單字集 JSON 備份檔。

## Capabilities

### New Capabilities

（無）

### Modified Capabilities

- `vocab-quiz`: 新增每題發音按鈕與零干擾點擊、合成語音設定列與全域開關，並更新 `Ctrl` 鍵暫時提示需求使其於語音啟用時同步發音。
- `local-persistence`: 新增以 `myvoca:v1:voice` 保存與還原裝置語音偏好（不納入單字集 JSON 備份檔）的需求。

## Impact

- 修改檔案：`src/template.html`、`index.html`（由 `tools/build.py` 重建）、`tests/helpers/boot.mjs`、`tests/quiz.test.mjs`、`README.md`。
- 新增檔案：`tests/voice.test.mjs`（專測語音分組、macOS 特效語音排除、全域開關停用所有發音按鈕、`Ctrl` 連動發音、語速／音調／重設與無語音支援降級）。
- 零新增執行時期或開發相依套件，完全維持單檔 `file://` 離線運作。
