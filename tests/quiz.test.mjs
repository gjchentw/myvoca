import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { bootApp } from './helpers/boot.mjs';

const SAMPLE_STORAGE = {
  'myvoca:v1:lists': JSON.stringify([
    {
      id: 'l1',
      name: '測試字集',
      rawText: 'banana\ncat\napple\nrun: 經營；管理',
    },
  ]),
  'myvoca:v1:activeId': 'l1',
};

describe('vocab-quiz: 全列式測驗、onblur 批改、Ctrl 提示與排序', () => {
  it('一次列出全部單字並顯示詞庫詞義或自訂覆寫詞義', async () => {
    const env = await bootApp({ initialStorage: SAMPLE_STORAGE });
    try {
      const { document } = env;
      const rows = Array.from(document.querySelectorAll('#quiz-list .quiz-row'));
      assert.equal(rows.length, 4);

      const runRow = rows.find((r) => r.dataset.word === 'run');
      assert.ok(runRow);
      assert.equal(runRow.querySelector('.quiz-meaning').textContent, '經營；管理');

      const appleRow = rows.find((r) => r.dataset.word === 'apple');
      assert.ok(appleRow);
      assert.match(appleRow.querySelector('.quiz-meaning').textContent, /蘋果/);
    } finally {
      env.cleanup();
    }
  });

  it('onblur 零干擾批改：不重建列表 DOM、空白中性、忽略大小寫與空白、可重填更新與 Enter 移焦下一題', async () => {
    const env = await bootApp({ initialStorage: SAMPLE_STORAGE });
    try {
      const { document, window } = env;
      // Switch to length order so order is deterministic: cat, run, apple, banana
      document.getElementById('sort-length-btn').click();
      const inputs = Array.from(document.querySelectorAll('#quiz-list .quiz-input'));
      const firstInput = inputs[0]; // cat
      const secondInput = inputs[1]; // run
      const thirdInput = inputs[2]; // apple

      // Blank blur stays idle
      firstInput.focus();
      firstInput.dispatchEvent(new window.Event('blur'));
      assert.equal(firstInput.closest('.quiz-row').classList.contains('is-correct'), false);
      assert.equal(firstInput.closest('.quiz-row').classList.contains('is-wrong'), false);

      // Type wrong answer -> blur -> wrong class, DOM node NOT replaced
      firstInput.value = 'cta';
      firstInput.dispatchEvent(new window.Event('input', { bubbles: true }));
      firstInput.dispatchEvent(new window.Event('blur'));
      assert.equal(firstInput.closest('.quiz-row').classList.contains('is-wrong'), true);
      assert.equal(document.querySelectorAll('#quiz-list .quiz-input')[0], firstInput, 'onblur 不得重建 DOM');

      // Edit back to correct (case & whitespace insensitive) + press Enter moves focus to next input
      firstInput.focus();
      firstInput.value = ' CAT ';
      firstInput.dispatchEvent(new window.Event('input', { bubbles: true }));
      firstInput.dispatchEvent(new window.KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
      assert.equal(document.activeElement, secondInput, 'Enter 應移焦至下一題');
      // JSDOM focus() triggers blur on previous element, ensure graded correct
      assert.equal(firstInput.closest('.quiz-row').classList.contains('is-correct'), true);
      assert.equal(firstInput.closest('.quiz-row').classList.contains('is-wrong'), false);

      // Stats reflect 1 answered, 1 correct, 0 wrong
      const statsText = document.getElementById('quiz-stats').textContent;
      assert.match(statsText, /總題數 4/);
      assert.match(statsText, /已作答 1/);
      assert.match(statsText, /答對 1/);
      assert.match(statsText, /答錯 0/);

      // Check third input still untouched
      assert.equal(thirdInput.value, '');
    } finally {
      env.cleanup();
    }
  });

  it('按住 Ctrl 鍵於焦點欄位以淺色暫時顯示答案提示，放開／組合鍵／失焦／視窗失焦立即恢復且不誤判', async () => {
    const env = await bootApp({ initialStorage: SAMPLE_STORAGE });
    try {
      const { document, window } = env;
      document.getElementById('sort-length-btn').click();
      const appleInput = document.querySelector('#quiz-list .quiz-input[data-word="apple"]');

      // No focus -> Ctrl does nothing
      document.body.focus();
      document.dispatchEvent(new window.KeyboardEvent('keydown', { key: 'Control', bubbles: true }));
      assert.equal(appleInput.value, '');
      assert.equal(appleInput.classList.contains('is-peeking'), false);

      // Focus input with partial draft "ap"
      appleInput.focus();
      appleInput.value = 'ap';
      appleInput.dispatchEvent(new window.Event('input', { bubbles: true }));

      // Hold Ctrl -> peeks "apple" in light color
      document.dispatchEvent(new window.KeyboardEvent('keydown', { key: 'Control', bubbles: true }));
      assert.equal(appleInput.value, 'apple');
      assert.equal(appleInput.classList.contains('is-peeking'), true);

      // Release Ctrl -> restores "ap"
      document.dispatchEvent(new window.KeyboardEvent('keyup', { key: 'Control', bubbles: true }));
      assert.equal(appleInput.value, 'ap');
      assert.equal(appleInput.classList.contains('is-peeking'), false);

      // Hold Ctrl then press another key (e.g. Ctrl+C) -> restores immediately
      document.dispatchEvent(new window.KeyboardEvent('keydown', { key: 'Control', bubbles: true }));
      assert.equal(appleInput.value, 'apple');
      document.dispatchEvent(new window.KeyboardEvent('keydown', { key: 'c', ctrlKey: true, bubbles: true }));
      assert.equal(appleInput.value, 'ap');
      assert.equal(appleInput.classList.contains('is-peeking'), false);

      // Hold Ctrl then window blur -> restores immediately
      document.dispatchEvent(new window.KeyboardEvent('keydown', { key: 'Control', bubbles: true }));
      assert.equal(appleInput.value, 'apple');
      window.dispatchEvent(new window.Event('blur'));
      assert.equal(appleInput.value, 'ap');
      assert.equal(appleInput.classList.contains('is-peeking'), false);

      // Hold Ctrl then input blur -> restores "ap" BEFORE grading, so graded wrong (NOT correct!)
      document.dispatchEvent(new window.KeyboardEvent('keydown', { key: 'Control', bubbles: true }));
      assert.equal(appleInput.value, 'apple');
      appleInput.dispatchEvent(new window.Event('blur'));
      assert.equal(appleInput.value, 'ap');
      assert.equal(appleInput.classList.contains('is-peeking'), false);
      assert.equal(appleInput.closest('.quiz-row').classList.contains('is-wrong'), true);
      assert.equal(appleInput.closest('.quiz-row').classList.contains('is-correct'), false);
    } finally {
      env.cleanup();
    }
  });

  it('排序切換（隨機／由短到長）保留作答內容與對錯顏色，並支援顯示正解與清空重作', async () => {
    const env = await bootApp({ initialStorage: SAMPLE_STORAGE });
    try {
      const { document, window } = env;

      // Default is random
      assert.equal(document.getElementById('sort-random-btn').getAttribute('aria-pressed'), 'true');

      // Answer "apple" correctly
      const appleBefore = document.querySelector('#quiz-list .quiz-input[data-word="apple"]');
      appleBefore.value = 'apple';
      appleBefore.dispatchEvent(new window.Event('input', { bubbles: true }));
      appleBefore.dispatchEvent(new window.Event('blur'));
      assert.equal(appleBefore.closest('.quiz-row').classList.contains('is-correct'), true);

      // Switch to length sort -> cat, run, apple, banana
      document.getElementById('sort-length-btn').click();
      const lengthOrder = Array.from(document.querySelectorAll('#quiz-list .quiz-row')).map((r) => r.dataset.word);
      assert.deepEqual(lengthOrder, ['cat', 'run', 'apple', 'banana']);

      // Preserves answer and correct status on apple
      const appleAfter = document.querySelector('#quiz-list .quiz-input[data-word="apple"]');
      assert.equal(appleAfter.value, 'apple');
      assert.equal(appleAfter.closest('.quiz-row').classList.contains('is-correct'), true);

      // Re-clicking random shuffles and changes order
      document.getElementById('sort-random-btn').click();
      const firstRandom = Array.from(document.querySelectorAll('#quiz-list .quiz-row')).map((r) => r.dataset.word);
      document.getElementById('sort-random-btn').click();
      const secondRandom = Array.from(document.querySelectorAll('#quiz-list .quiz-row')).map((r) => r.dataset.word);
      assert.notDeepEqual(secondRandom, firstRandom, '再次點擊隨機排列應重新洗牌');

      // Toggle show answers
      const toggleBtn = document.getElementById('toggle-answers-btn');
      toggleBtn.click();
      assert.equal(toggleBtn.getAttribute('aria-pressed'), 'true');
      const revealEl = document.querySelector('#quiz-list .quiz-row[data-word="cat"] .quiz-answer-reveal');
      assert.equal(revealEl.hidden, false);
      assert.equal(revealEl.textContent, 'cat');

      // Reset quiz clears answers and statuses
      document.getElementById('reset-quiz-btn').click();
      const appleReset = document.querySelector('#quiz-list .quiz-input[data-word="apple"]');
      assert.equal(appleReset.value, '');
      assert.equal(appleReset.closest('.quiz-row').classList.contains('is-correct'), false);
    } finally {
      env.cleanup();
    }
  });
});
