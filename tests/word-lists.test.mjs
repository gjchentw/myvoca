import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { bootApp, waitUntil } from './helpers/boot.mjs';

function setInput(el, value, win) {
  el.value = value;
  el.dispatchEvent(new win.Event('input', { bubbles: true }));
}

describe('word-lists: 單字集管理與嚴格解析', () => {
  it('支援建立單字集、驗證名稱規則、即時預覽與保留原始輸入', async () => {
    const env = await bootApp();
    try {
      const { document, window } = env;
      document.getElementById('nav-lists').click();

      const nameInput = document.getElementById('list-name-input');
      const rawInput = document.getElementById('list-raw-input');
      const form = document.getElementById('list-form');
      const errEl = document.getElementById('list-error');

      // Blank name rejected
      setInput(nameInput, '   ', window);
      form.dispatchEvent(new window.Event('submit', { bubbles: true, cancelable: true }));
      assert.equal(errEl.hidden, false);
      assert.match(errEl.textContent, /空白/);

      // Live preview with valid + custom meaning + excluded + duplicates
      const rawText = 'Apple, banana\nrun: 經營；管理\ncat：貓咪\napple\nnotawordxyz\nnotawordxyz: 自訂無效字';
      setInput(nameInput, '第一課', window);
      setInput(rawInput, rawText, window);

      await waitUntil(() => document.getElementById('preview-valid-count').textContent === '4', 500);
      assert.equal(document.getElementById('preview-excluded-count').textContent, '1');
      assert.match(document.getElementById('preview-excluded-chips').textContent, /notawordxyz/);

      // Save list
      form.dispatchEvent(new window.Event('submit', { bubbles: true, cancelable: true }));
      assert.equal(errEl.hidden, true);

      const items = document.querySelectorAll('#saved-lists .saved-list-item');
      assert.equal(items.length, 1);
      assert.match(items[0].textContent, /第一課/);
      assert.match(items[0].textContent, /使用中/);
      assert.match(items[0].textContent, /可測驗 4 個單字/);

      // Duplicate name rejected (case-insensitive)
      setInput(nameInput, '第一課', window);
      form.dispatchEvent(new window.Event('submit', { bubbles: true, cancelable: true }));
      assert.equal(errEl.hidden, false);
      assert.match(errEl.textContent, /相同名稱/);

      // Edit preserves original rawText verbatim
      items[0].querySelector('button:nth-of-type(2)').click();
      assert.equal(rawInput.value, rawText);
    } finally {
      env.cleanup();
    }
  });

  it('不自動轉換變化形，且全部單字皆被排除時仍可儲存並標示「沒有可以測驗的單字」', async () => {
    const env = await bootApp();
    try {
      const { document, window } = env;
      document.getElementById('nav-lists').click();

      setInput(document.getElementById('list-name-input'), '空測驗集', window);
      setInput(document.getElementById('list-raw-input'), 'notaword123 appleszzzz', window);
      document.getElementById('list-form').dispatchEvent(new window.Event('submit', { bubbles: true, cancelable: true }));

      const item = document.querySelector('#saved-lists .saved-list-item');
      assert.ok(item);
      assert.match(item.textContent, /沒有可以測驗的單字/);

      // Switching to quiz shows no-words prompt
      document.getElementById('nav-quiz').click();
      assert.equal(document.getElementById('quiz-no-words').hidden, false);
    } finally {
      env.cleanup();
    }
  });

  it('刪除單字集前須確認，取消則不刪除', async () => {
    const envCancel = await bootApp({
      confirmResult: false,
      initialStorage: {
        'myvoca:v1:lists': JSON.stringify([{ id: 'l1', name: '保留清單', rawText: 'apple' }]),
        'myvoca:v1:activeId': 'l1',
      },
    });
    try {
      envCancel.document.getElementById('nav-lists').click();
      const delBtn = envCancel.document.querySelector('#saved-lists .btn-danger');
      delBtn.click();
      assert.equal(envCancel.document.querySelectorAll('#saved-lists .saved-list-item').length, 1);
    } finally {
      envCancel.cleanup();
    }

    const envOk = await bootApp({
      confirmResult: true,
      initialStorage: {
        'myvoca:v1:lists': JSON.stringify([{ id: 'l1', name: '待刪清單', rawText: 'apple' }]),
        'myvoca:v1:activeId': 'l1',
      },
    });
    try {
      envOk.document.getElementById('nav-lists').click();
      const delBtn = envOk.document.querySelector('#saved-lists .btn-danger');
      delBtn.click();
      assert.equal(envOk.document.querySelectorAll('#saved-lists .saved-list-item').length, 0);
    } finally {
      envOk.cleanup();
    }
  });
});
