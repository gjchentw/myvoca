import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { bootApp, readBuiltHtml } from './helpers/boot.mjs';

describe('app-packaging: 單檔 HTML 與離線規範', () => {
  it('無任何外部或相對路徑資源引用，亦無對外網路請求', () => {
    const html = readBuiltHtml();

    assert.doesNotMatch(html, /<script[^>]+src=/i, '不得包含外部 script src');
    assert.doesNotMatch(html, /<link[^>]+href=/i, '不得包含外部 link href');
    assert.doesNotMatch(html, /<img[^>]+src=["'](?!data:)/i, '不得包含非 data: URI 的 img src');
    assert.doesNotMatch(html, /<source[^>]+src=/i, '不得包含外部 source src');
    const styleBlocks = html.match(/<style[^>]*>[\s\S]*?<\/style>/gi) || [];
    for (const block of styleBlocks) {
      assert.doesNotMatch(block, /\burl\(\s*["']?(?!data:)/i, 'CSS 不得包含外部或相對路徑 url()');
    }
    assert.doesNotMatch(html, /\bfetch\s*\(/, '不得呼叫 fetch()');
    assert.doesNotMatch(html, /\bXMLHttpRequest\b/, '不得使用 XMLHttpRequest');
  });

  it('可從 file:// 離線解壓 68,352 字台灣中文詞庫並顯示頁尾授權標示', async () => {
    const env = await bootApp();
    try {
      const { document, consoleErrors } = env;
      const appRoot = document.getElementById('app-root');
      assert.equal(appRoot.dataset.ready, 'true');
      assert.equal(appRoot.dataset.dictCount, '68352');
      assert.equal(consoleErrors.length, 0);

      const footer = document.querySelector('footer');
      assert.ok(footer, '應有頁尾授權區塊');
      const footerText = footer.textContent;
      assert.match(footerText, /hangman/i);
      assert.match(footerText, /6a9806d/);
      assert.match(footerText, /ECDICT/);
      assert.match(footerText, /MIT/);
      assert.match(footerText, /OpenCC/);
      assert.match(footerText, /Apache-2\.0/);

      const links = footer.querySelectorAll('a[href]');
      assert.ok(links.length >= 3);
      for (const link of links) {
        assert.equal(link.getAttribute('target'), '_blank');
        assert.match(link.getAttribute('rel') || '', /noopener/);
      }
    } finally {
      env.cleanup();
    }
  });

  it('瀏覽器缺少 DecompressionStream 時顯示正體中文錯誤提示而非空白畫面', async () => {
    const env = await bootApp({ disableDecompressionStream: true });
    try {
      const bootErr = env.document.getElementById('boot-error');
      assert.equal(bootErr.hidden, false);
      assert.match(bootErr.textContent, /瀏覽器/);
    } finally {
      env.cleanup();
    }
  });

  it('內嵌詞庫資料損毀時顯示正體中文錯誤提示', async () => {
    const env = await bootApp({
      htmlTransform: (html) => html.replace(/const ZH_DICT_B64 = "[^"]+";/, 'const ZH_DICT_B64 = "!!!INVALID!!!";'),
    });
    try {
      const bootErr = env.document.getElementById('boot-error');
      assert.equal(bootErr.hidden, false);
      assert.match(bootErr.textContent, /詞庫/);
    } finally {
      env.cleanup();
    }
  });
});
