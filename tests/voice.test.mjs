import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { bootApp, makeVoice } from './helpers/boot.mjs';

const MAC_VOICES = [
  makeVoice('Albert', 'en-US', { default: true }),
  makeVoice('Bad News', 'en-US'),
  makeVoice('Bahh', 'en-US'),
  makeVoice('Bells', 'en-US'),
  makeVoice('Eddy', 'en-US'),
  makeVoice('Daniel', 'en-GB'),
  makeVoice('Karen', 'en-AU'),
  makeVoice('Moira', 'en-IE'),
  makeVoice('Samantha', 'en-US'),
  makeVoice('Zarvox', 'en-US'),
  makeVoice('Yuna', 'ko-KR'),
  makeVoice('Mei-Jia', 'zh-TW'),
];

const SAMPLE_STORAGE = {
  'myvoca:v1:lists': JSON.stringify([
    { id: 'l1', name: '發音測試', rawText: 'apple banana cat' },
  ]),
  'myvoca:v1:activeId': 'l1',
};

describe('voice: 合成語音設定、每題發音按鈕、全域開關與 Ctrl 連動', () => {
  it('自動挑選推薦英文語音並排除特效語音，分三組顯示且 voiceschanged 不覆蓋手動選擇', async () => {
    const env = await bootApp({ initialStorage: SAMPLE_STORAGE, voices: MAC_VOICES });
    try {
      const { document, window, spoken, speech, store } = env;
      const select = document.getElementById('voice-select');

      const groups = Array.from(select.querySelectorAll('optgroup')).map((g) => [
        g.label,
        Array.from(g.children).map((o) => o.value),
      ]);
      assert.deepEqual(
        groups.map(([label]) => label),
        ['建議', '其他英文語音', '特效語音']
      );
      assert.equal(groups[0][1][0], 'Samantha');
      assert.deepEqual(groups[1][1], ['Eddy']);
      assert.ok(groups[2][1].includes('Albert') && groups[2][1].includes('Zarvox'));

      const allOpts = Array.from(select.querySelectorAll('option')).map((o) => o.value);
      assert.equal(allOpts.length, 10);
      assert.ok(!allOpts.includes('Yuna') && !allOpts.includes('Mei-Jia'));
      assert.match(select.querySelector('option').textContent, /美式/);

      // Auto-picked Samantha, not Albert
      const appleSpeakBtn = document.querySelector('.quiz-speak-btn[data-word="apple"]');
      appleSpeakBtn.click();
      assert.equal(spoken.at(-1).text, 'apple');
      assert.equal(spoken.at(-1).voice, 'Samantha');
      assert.equal(spoken.at(-1).rate, 0.9);
      assert.equal(spoken.at(-1).pitch, 1);
      assert.ok(speech.cancels >= 1);

      // Switch to Daniel -> previews & persists to myvoca:v1:voice
      select.value = 'Daniel';
      select.dispatchEvent(new window.Event('change', { bubbles: true }));
      assert.equal(spoken.at(-1).voice, 'Daniel');
      assert.equal(JSON.parse(store.get('myvoca:v1:voice')).uri, 'Daniel');

      // Repeated voiceschanged must not clobber Daniel
      speech.voicesChanged();
      speech.voicesChanged();
      appleSpeakBtn.click();
      assert.equal(spoken.at(-1).voice, 'Daniel');
      assert.equal(select.value, 'Daniel');
    } finally {
      env.cleanup();
    }
  });

  it('語速與音調拖曳不發音、放開試聽、超界夾限、重設恢復預設值且不納入單字集 JSON 備份', async () => {
    const env = await bootApp({ initialStorage: SAMPLE_STORAGE, voices: MAC_VOICES });
    try {
      const { document, window, spoken, store, downloads } = env;
      const rateEl = document.getElementById('voice-rate');
      const pitchEl = document.getElementById('voice-pitch');

      const beforeCount = spoken.length;
      rateEl.value = '1.5';
      rateEl.dispatchEvent(new window.Event('input', { bubbles: true }));
      assert.equal(document.getElementById('voice-rate-val').textContent, '1.50');
      assert.equal(spoken.length, beforeCount);

      rateEl.dispatchEvent(new window.Event('change', { bubbles: true }));
      assert.equal(spoken.at(-1).rate, 1.5);

      pitchEl.value = '1.6';
      pitchEl.dispatchEvent(new window.Event('input', { bubbles: true }));
      pitchEl.dispatchEvent(new window.Event('change', { bubbles: true }));
      assert.equal(spoken.at(-1).pitch, 1.6);
      assert.equal(spoken.at(-1).rate, 1.5);

      // Out-of-range clamped
      rateEl.value = '99';
      rateEl.dispatchEvent(new window.Event('input', { bubbles: true }));
      assert.equal(JSON.parse(store.get('myvoca:v1:voice')).rate, 2);

      // Reset restores defaults and Samantha
      document.getElementById('voice-reset-btn').click();
      assert.equal(document.getElementById('voice-rate-val').textContent, '0.90');
      assert.equal(document.getElementById('voice-pitch-val').textContent, '1.0');
      assert.equal(spoken.at(-1).voice, 'Samantha');
      assert.equal(JSON.parse(store.get('myvoca:v1:voice')).uri, null);

      // Export JSON does NOT include voice preference
      document.getElementById('nav-lists').click();
      document.getElementById('export-json-btn').click();
      const exported = JSON.parse(await downloads[0].blob.text());
      assert.equal('voice' in exported, false);
    } finally {
      env.cleanup();
    }
  });

  it('全域語音開關關閉時立即停用所有發音按鈕與語音控制項，Ctrl 鍵僅提示答案不發音', async () => {
    const env = await bootApp({ initialStorage: SAMPLE_STORAGE, voices: MAC_VOICES });
    try {
      const { document, window, spoken, speech } = env;
      const toggle = document.getElementById('voice-enabled');
      const appleInput = document.querySelector('.quiz-input[data-word="apple"]');
      const speakBtns = Array.from(document.querySelectorAll('.quiz-speak-btn'));

      assert.equal(toggle.checked, true);
      assert.ok(speakBtns.length === 3 && speakBtns.every((b) => !b.disabled));

      // Ctrl peek while enabled -> peeks AND speaks once
      appleInput.focus();
      appleInput.value = 'ap';
      appleInput.dispatchEvent(new window.Event('input', { bubbles: true }));
      document.dispatchEvent(new window.KeyboardEvent('keydown', { key: 'Control', bubbles: true }));
      assert.equal(appleInput.value, 'apple');
      assert.equal(spoken.at(-1).text, 'apple');
      const countAfterEnabledCtrl = spoken.length;
      document.dispatchEvent(new window.KeyboardEvent('keyup', { key: 'Control', bubbles: true }));
      assert.equal(appleInput.value, 'ap');

      // Turn OFF global speech toggle
      const cancelsBefore = speech.cancels;
      toggle.checked = false;
      toggle.dispatchEvent(new window.Event('change', { bubbles: true }));
      assert.ok(speech.cancels > cancelsBefore);
      assert.equal(toggle.disabled, false, '全域開關本身應維持可重新開啟');
      for (const id of ['voice-select', 'voice-rate', 'voice-pitch', 'voice-reset-btn']) {
        assert.equal(document.getElementById(id).disabled, true, `#${id} 應停用`);
      }
      for (const btn of speakBtns) {
        assert.equal(btn.disabled, true, '所有每題發音按鈕應停用');
      }

      // Ctrl peek while disabled -> still peeks light answer, does NOT speak
      appleInput.focus();
      document.dispatchEvent(new window.KeyboardEvent('keydown', { key: 'Control', bubbles: true }));
      assert.equal(appleInput.value, 'apple');
      assert.equal(appleInput.classList.contains('is-peeking'), true);
      assert.equal(spoken.length, countAfterEnabledCtrl, '關閉語音時按 Ctrl 不應發音');
      document.dispatchEvent(new window.KeyboardEvent('keyup', { key: 'Control', bubbles: true }));
      assert.equal(appleInput.value, 'ap');

      // Turn back ON -> all controls and buttons re-enabled
      toggle.checked = true;
      toggle.dispatchEvent(new window.Event('change', { bubbles: true }));
      assert.ok(speakBtns.every((b) => !b.disabled));
      assert.equal(document.getElementById('voice-select').disabled, false);
    } finally {
      env.cleanup();
    }
  });

  it('滑鼠點擊作答中該題的發音按鈕時阻止 mousedown 預設失焦，不提早觸發 onblur 判錯', async () => {
    const env = await bootApp({ initialStorage: SAMPLE_STORAGE, voices: MAC_VOICES });
    try {
      const { document, window, spoken } = env;
      const appleInput = document.querySelector('.quiz-input[data-word="apple"]');
      const appleSpeakBtn = document.querySelector('.quiz-speak-btn[data-word="apple"]');

      appleInput.focus();
      appleInput.value = 'ap';
      appleInput.dispatchEvent(new window.Event('input', { bubbles: true }));

      const mousedownEvent = new window.MouseEvent('mousedown', { bubbles: true, cancelable: true });
      appleSpeakBtn.dispatchEvent(mousedownEvent);
      assert.equal(mousedownEvent.defaultPrevented, true, 'mousedown 應阻止正在作答欄位失焦');

      appleSpeakBtn.click();
      assert.equal(spoken.at(-1).text, 'apple');
      assert.equal(appleInput.closest('.quiz-row').classList.contains('is-wrong'), false);
    } finally {
      env.cleanup();
    }
  });

  it('瀏覽器不支援 speechSynthesis 時停用全部語音控制與每題發音按鈕並說明原因', async () => {
    const env = await bootApp({ initialStorage: SAMPLE_STORAGE, voices: null });
    try {
      const { document } = env;
      for (const id of ['voice-enabled', 'voice-select', 'voice-rate', 'voice-pitch', 'voice-reset-btn']) {
        assert.equal(document.getElementById(id).disabled, true, `#${id} 應停用`);
      }
      assert.equal(document.getElementById('voice-ctl').classList.contains('is-unavailable'), true);
      const speakBtns = Array.from(document.querySelectorAll('.quiz-speak-btn'));
      assert.equal(speakBtns.length, 3);
      for (const btn of speakBtns) {
        assert.equal(btn.disabled, true);
        assert.match(btn.title, /不支援/);
      }
    } finally {
      env.cleanup();
    }
  });

  it('重新開啟頁面時從 myvoca:v1:voice 還原先前語音偏好', async () => {
    const env = await bootApp({
      initialStorage: {
        ...SAMPLE_STORAGE,
        'myvoca:v1:voice': JSON.stringify({ enabled: false, uri: 'Daniel', rate: 1.25, pitch: 1.1 }),
      },
      voices: MAC_VOICES,
    });
    try {
      const { document } = env;
      assert.equal(document.getElementById('voice-enabled').checked, false);
      assert.equal(document.getElementById('voice-select').value, 'Daniel');
      assert.equal(document.getElementById('voice-rate-val').textContent, '1.25');
      assert.equal(document.getElementById('voice-pitch-val').textContent, '1.1');
      assert.equal(document.querySelector('.quiz-speak-btn').disabled, true);
    } finally {
      env.cleanup();
    }
  });
});
