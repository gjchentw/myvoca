import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { bootApp, waitUntil } from './helpers/boot.mjs';

describe('local-persistence: 本機保存與 JSON 匯出／匯入', () => {
  it('使用 myvoca:v1: 前綴保存與還原，且不影響其他前綴資料', async () => {
    const initialStorage = {
      'hangman:v1:bank': 'apple',
      'mustvoca:v1:profile': 'high',
      'myvoca:v1:lists': JSON.stringify([
        { id: 'l1', name: '第一課', rawText: 'apple banana' },
        { id: 'l2', name: '第二課', rawText: 'cat dog' },
      ]),
      'myvoca:v1:activeId': 'l2',
    };

    const env = await bootApp({ initialStorage });
    try {
      const { document, store } = env;
      const select = document.getElementById('active-list-select');
      assert.equal(select.value, 'l2');

      // Other app keys remain untouched
      assert.equal(store.get('hangman:v1:bank'), 'apple');
      assert.equal(store.get('mustvoca:v1:profile'), 'high');
    } finally {
      env.cleanup();
    }
  });

  it('localStorage 禁止寫入時改用記憶體暫存並顯示頂部提醒與立即匯出按鈕', async () => {
    const env = await bootApp({ throwOnStorageWrite: true });
    try {
      const { document, window, downloads } = env;
      const banner = document.getElementById('storage-banner');
      assert.equal(banner.hidden, false);

      // Still works in memory
      document.getElementById('nav-lists').click();
      document.getElementById('list-name-input').value = '暫存清單';
      document.getElementById('list-raw-input').value = 'apple';
      document.getElementById('list-form').dispatchEvent(new window.Event('submit', { bubbles: true, cancelable: true }));
      assert.equal(document.querySelectorAll('#saved-lists .saved-list-item').length, 1);

      // Export from banner works
      document.getElementById('banner-export-btn').click();
      assert.equal(downloads.length, 1);
      const exported = JSON.parse(await downloads[0].blob.text());
      assert.equal(exported.version, 1);
      assert.equal(exported.lists.length, 1);
      assert.equal(exported.lists[0].name, '暫存清單');
    } finally {
      env.cleanup();
    }
  });

  it('儲存資料損毀時忽略損毀資料並照常啟動', async () => {
    const env = await bootApp({
      initialStorage: {
        'myvoca:v1:lists': '{BROKEN JSON',
      },
    });
    try {
      const { document } = env;
      assert.equal(document.getElementById('app-root').dataset.ready, 'true');
      assert.equal(document.getElementById('notice-bar').hidden, false);
      assert.equal(document.getElementById('quiz-empty').hidden, false);
    } finally {
      env.cleanup();
    }
  });

  it('JSON 匯入支援合併（同名自動加編號）、覆蓋與拒絕無效檔案', async () => {
    const env = await bootApp({
      initialStorage: {
        'myvoca:v1:lists': JSON.stringify([{ id: 'l1', name: '第一課', rawText: 'apple' }]),
        'myvoca:v1:activeId': 'l1',
      },
    });
    try {
      const { document, window } = env;
      document.getElementById('nav-lists').click();

      const fileInput = document.getElementById('import-file-input');
      const triggerImport = (jsonString) => {
        const file = new window.File([jsonString], 'backup.json', { type: 'application/json' });
        Object.defineProperty(fileInput, 'files', { value: [file], configurable: true });
        fileInput.dispatchEvent(new window.Event('change', { bubbles: true }));
      };

      // Invalid JSON rejected without mutating existing list
      triggerImport('not-json');
      await waitUntil(() => !document.getElementById('notice-bar').hidden);
      assert.match(document.getElementById('notice-text').textContent, /匯入失敗/);
      assert.equal(document.querySelectorAll('#saved-lists .saved-list-item').length, 1);

      // Valid JSON -> Merge mode renames duplicate to 第一課 (2)
      const payload = JSON.stringify({
        version: 1,
        exportedAt: '2026-12-23T00:00:00.000Z',
        activeListName: '第一課',
        lists: [{ name: '第一課', rawText: 'banana' }],
      });
      triggerImport(payload);
      await waitUntil(() => !document.getElementById('import-panel').hidden);
      document.getElementById('import-merge-btn').click();

      const namesAfterMerge = Array.from(document.querySelectorAll('.saved-list-name')).map((el) => el.textContent);
      assert.deepEqual(namesAfterMerge, ['第一課', '第一課 (2)']);

      // Valid JSON -> Overwrite mode replaces all lists
      const overwritePayload = JSON.stringify({
        version: 1,
        exportedAt: '2026-12-23T00:00:00.000Z',
        activeListName: '全新清單',
        lists: [{ name: '全新清單', rawText: 'cat dog' }],
      });
      triggerImport(overwritePayload);
      await waitUntil(() => !document.getElementById('import-panel').hidden);
      document.getElementById('import-overwrite-btn').click();

      const namesAfterOverwrite = Array.from(document.querySelectorAll('.saved-list-name')).map((el) => el.textContent);
      assert.deepEqual(namesAfterOverwrite, ['全新清單']);
    } finally {
      env.cleanup();
    }
  });
});
