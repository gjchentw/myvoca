# Tasks

## 1. 實作合成語音引擎、設定列與每題發音按鈕

- [x] 1.1 載入並遵循 `web-app-development` skill，於 `src/template.html` 實作 Web Speech API 語音模組（英文語音篩選、macOS 特效語音黑名單、三組 `<optgroup>` 分組與口音標註、自動挑選推薦語音、`voiceschanged` 不覆蓋手動選擇、`speechSynthesis.cancel()` 防疊音、語速 `0.5`–`2.0`／音調 `0.0`–`2.0` 夾限與重設）以及 `myvoca:v1:voice` 本機保存與降級保護，並於測驗工具列下方加入響應式語音設定列（含全域「啟用語音」開關）。
- [x] 1.2 於 `src/template.html` 為測驗列表每一題新增內嵌 SVG 喇叭發音按鈕（`mousedown` 阻止正在作答該題 `<input>` 失焦、全域語音關閉或無語音支援時設為 `disabled`），並更新 `startCtrlPeek()` 使按下單獨 `Ctrl` 鍵時於語音啟用狀態下同步念出該題單字；更新操作提示文案並執行 `python3 tools/build.py && python3 tools/build.py --check` 確認單檔建置成功。

## 2. 補齊自動化測試與文件同步

- [x] 2.1 擴充 `tests/helpers/boot.mjs` 加入 `speechSynthesis`／`SpeechSynthesisUtterance` 測試 stub（支援注入 `voices`、記錄 `spoken` 與 `cancels`、模擬 `voiceschanged` 與無語音支援），並撰寫 `tests/voice.test.mjs` 完整測試：推薦語音自動挑選與特效語音排除、三組分組選單、全域語音開關停用所有發音按鈕、點擊作答中該題發音按鈕不觸發 `onblur` 判錯、`Ctrl` 連動發音（啟用 vs 關閉）、語速／音調／重設、無語音支援降級與 `myvoca:v1:voice` 保存（且不納入單字集 JSON 備份）。
- [x] 2.2 更新 `README.md` 補充每題發音按鈕、`Ctrl` 鍵連動發音與合成語音設定說明，執行完整驗證 `python3 tools/build.py && python3 tools/build.py --check && npm test` 確認全數測試通過且符合單檔無外部資源與 `file://` 離線規範。
