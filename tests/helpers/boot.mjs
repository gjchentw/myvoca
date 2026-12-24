import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';
import { JSDOM } from 'jsdom';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
export const ROOT_DIR = path.resolve(__dirname, '../..');
export const INDEX_HTML_PATH = path.join(ROOT_DIR, 'index.html');

export function readBuiltHtml() {
  return fs.readFileSync(INDEX_HTML_PATH, 'utf8');
}

export function makeVoice(name, lang, opts = {}) {
  return {
    name,
    lang,
    voiceURI: opts.voiceURI || name,
    default: Boolean(opts.default),
    localService: opts.localService !== false,
  };
}

function createDecompressionStreamPolyfill() {
  return class DecompressionStream {
    constructor(format) {
      if (format !== 'gzip') {
        throw new Error(`Unsupported format: ${format}`);
      }
      this._chunks = [];
      const self = this;
      this.writable = {
        getWriter() {
          return {
            async write(chunk) {
              self._chunks.push(Buffer.from(chunk));
            },
            async close() {},
          };
        },
      };
      this.readable = {
        getReader() {
          let done = false;
          return {
            async read() {
              if (done) return { done: true, value: undefined };
              done = true;
              const raw = Buffer.concat(self._chunks);
              const inflated = zlib.gunzipSync(raw);
              return { done: false, value: new Uint8Array(inflated) };
            },
          };
        },
      };
    }
  };
}

export async function bootApp(options = {}) {
  const {
    htmlTransform = null,
    initialStorage = {},
    throwOnStorageRead = false,
    throwOnStorageWrite = false,
    disableDecompressionStream = false,
    confirmResult = true,
    voices = null, // null => no speechSynthesis support; array => stubbed speechSynthesis
  } = options;

  let html = readBuiltHtml();
  if (typeof htmlTransform === 'function') {
    html = htmlTransform(html);
  }

  const downloads = [];
  const store = new Map(Object.entries(initialStorage));
  const consoleErrors = [];
  const spoken = [];
  const voiceListeners = [];
  const speechState = {
    cancels: 0,
    voicesChanged() {
      for (const fn of voiceListeners) fn();
    },
  };

  const dom = new JSDOM(html, {
    url: 'file:///myvoca/index.html',
    runScripts: 'dangerously',
    pretendToBeVisual: true,
    beforeParse(window) {
      window.atob = (str) => Buffer.from(str, 'base64').toString('binary');
      window.TextDecoder = TextDecoder;
      window.Blob = Blob;
      if (!disableDecompressionStream) {
        window.DecompressionStream = createDecompressionStreamPolyfill();
      } else {
        delete window.DecompressionStream;
      }

      if (Array.isArray(voices)) {
        window.SpeechSynthesisUtterance = class SpeechSynthesisUtterance {
          constructor(text) {
            this.text = text;
            this.voice = null;
            this.lang = '';
            this.rate = 1;
            this.pitch = 1;
          }
        };
        window.speechSynthesis = {
          getVoices() {
            return voices;
          },
          cancel() {
            speechState.cancels += 1;
          },
          speak(utterance) {
            spoken.push({
              text: utterance.text,
              voice: utterance.voice ? utterance.voice.name : null,
              lang: utterance.lang,
              rate: utterance.rate,
              pitch: utterance.pitch,
            });
          },
          addEventListener(event, fn) {
            if (event === 'voiceschanged') voiceListeners.push(fn);
          },
        };
      }

      window.URL.createObjectURL = (blob) => {
        const id = `blob:mock-${downloads.length + 1}`;
        downloads.push({ id, blob });
        return id;
      };
      window.URL.revokeObjectURL = () => {};

      window.confirm = () => confirmResult;

      const origError = window.console.error;
      window.console.error = (...args) => {
        consoleErrors.push(args.map(String).join(' '));
        origError.apply(window.console, args);
      };

      const fakeStorage = {
        get length() {
          return store.size;
        },
        key(index) {
          return Array.from(store.keys())[index] ?? null;
        },
        getItem(key) {
          if (throwOnStorageRead) throw new Error('Storage read blocked');
          return store.has(key) ? store.get(key) : null;
        },
        setItem(key, value) {
          if (throwOnStorageWrite) throw new Error('Storage write blocked');
          store.set(String(key), String(value));
        },
        removeItem(key) {
          if (throwOnStorageWrite) throw new Error('Storage write blocked');
          store.delete(String(key));
        },
        clear() {
          if (throwOnStorageWrite) throw new Error('Storage write blocked');
          store.clear();
        },
      };

      Object.defineProperty(window, 'localStorage', {
        value: fakeStorage,
        configurable: true,
      });
    },
  });

  // Wait for async dictionary decompression & initial render
  await waitUntil(() => {
    const app = dom.window.document.getElementById('app-root');
    const err = dom.window.document.getElementById('boot-error');
    return (
      (app && app.dataset.ready === 'true') ||
      (err && !err.hidden)
    );
  });

  return {
    dom,
    window: dom.window,
    document: dom.window.document,
    store,
    downloads,
    consoleErrors,
    spoken,
    speech: speechState,
    cleanup() {
      dom.window.close();
    },
  };
}

export async function waitUntil(predicate, timeoutMs = 4000, intervalMs = 15) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    if (predicate()) return;
    await new Promise((r) => setTimeout(r, intervalMs));
  }
  throw new Error('Timed out waiting for condition');
}
