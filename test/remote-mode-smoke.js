'use strict';

// Sprawdza tryb Chill Online: aplikacja Tauri ładuje publiczną stronę,
// a most Tauri (IPC) działa z zdalnego originu.
// Run: node test/remote-mode-smoke.js
const { spawn, execFileSync } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const WebSocket = require('ws');

const ROOT = path.resolve(__dirname, '..');
const BASE = path.join(os.tmpdir(), 'opencode', 'chill-test');
const DATA = path.join(BASE, 'remote-mode-data');
const PROFILE = path.join(BASE, 'remote-mode-profile');
const DEBUG_PORT = Number(process.env.E2E_DEBUG_PORT || 47972);
const REMOTE = process.env.E2E_REMOTE_URL || 'https://chill-pl.alwaysdata.net';
const BIN = process.env.E2E_BIN || path.join(ROOT, 'rust', 'target', 'debug', 'chill-desktop.exe');

let passed = 0;
let failed = 0;
const failures = [];
function check(name, condition, detail = '') {
  if (condition) {
    passed += 1;
    console.log(`PASS ${name}`);
  } else {
    failed += 1;
    failures.push(name);
    console.log(`FAIL ${name}${detail ? ` — ${detail}` : ''}`);
  }
}
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

class CDP {
  constructor(url) {
    this.url = url;
    this.id = 0;
    this.pending = new Map();
    this.handlers = new Map();
  }
  open() {
    return new Promise((resolve, reject) => {
      const socket = new WebSocket(this.url);
      this.ws = socket;
      const timer = setTimeout(() => reject(new Error('CDP timeout')), 10_000);
      socket.on('open', () => { clearTimeout(timer); resolve(); });
      socket.on('message', (raw) => {
        let message;
        try { message = JSON.parse(raw.toString('utf8')); } catch { return; }
        if (message.id) {
          const entry = this.pending.get(message.id);
          if (!entry) return;
          this.pending.delete(message.id);
          if (message.error) entry.reject(new Error(`${entry.method}: ${message.error.message}`));
          else entry.resolve(message.result || {});
          return;
        }
        const listeners = this.handlers.get(message.method);
        if (listeners) for (const listener of [...listeners]) listener(message.params || {});
      });
      socket.on('error', (error) => { clearTimeout(timer); reject(error); });
    });
  }
  send(method, params = {}, timeout = 20_000) {
    const id = ++this.id;
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        this.pending.delete(id);
        reject(new Error(`${method}: timeout`));
      }, timeout);
      this.pending.set(id, {
        method,
        resolve: (value) => { clearTimeout(timer); resolve(value); },
        reject: (error) => { clearTimeout(timer); reject(error); },
      });
      this.ws.send(JSON.stringify({ id, method, params }));
    });
  }
  on(method, listener) {
    if (!this.handlers.has(method)) this.handlers.set(method, new Set());
    this.handlers.get(method).add(listener);
  }
  close() { try { this.ws.close(); } catch { /* ignore */ } }
}

function killTree(child) {
  if (!child || child.exitCode !== null) return;
  try {
    execFileSync('taskkill', ['/pid', String(child.pid), '/T', '/F'], { stdio: 'ignore', windowsHide: true });
  } catch { /* ignore */ }
}

async function findPageTarget() {
  const deadline = Date.now() + 45_000;
  while (Date.now() < deadline) {
    try {
      const response = await fetch(`http://127.0.0.1:${DEBUG_PORT}/json/list`);
      if (response.ok) {
        const list = await response.json();
        const pages = list.filter((item) => item.type === 'page');
        const match = pages.find((item) => String(item.url).startsWith(REMOTE)) || pages[0];
        if (match?.webSocketDebuggerUrl) return match;
      }
    } catch { /* not ready */ }
    if (appProcess.exitCode !== null) throw new Error(`aplikacja zakończyła się: ${appLog}`);
    await sleep(300);
  }
  throw new Error(`WebView2 debugger nie wystartował: ${appLog}`);
}

async function waitFor(page, expression, predicate, timeout = 30_000) {
  const deadline = Date.now() + timeout;
  while (Date.now() < deadline) {
    const result = await page.send('Runtime.evaluate', {
      expression,
      awaitPromise: true,
      returnByValue: true,
    });
    const value = result?.result?.value;
    if (predicate(value)) return value;
    await sleep(300);
  }
  return null;
}

if (!fs.existsSync(BIN)) throw new Error(`brak pliku ${BIN}`);
fs.rmSync(DATA, { recursive: true, force: true });
fs.mkdirSync(DATA, { recursive: true });
fs.rmSync(PROFILE, { recursive: true, force: true });
fs.mkdirSync(PROFILE, { recursive: true });

let appLog = '';
const appProcess = spawn(BIN, [], {
  cwd: path.dirname(BIN),
  env: {
    ...process.env,
    CHILL_CONNECTION_MODE: 'online',
    CHILL_REMOTE_URL: REMOTE,
    CHILL_DATA_DIR: DATA,
    CHILL_DISABLE_SINGLE_INSTANCE: '1',
    WEBVIEW2_ADDITIONAL_BROWSER_ARGUMENTS: `--remote-debugging-port=${DEBUG_PORT}`,
    WEBVIEW2_USER_DATA_FOLDER: PROFILE,
  },
  stdio: ['ignore', 'pipe', 'pipe'],
  windowsHide: true,
});
appProcess.stdout.on('data', (chunk) => { appLog += chunk.toString(); });
appProcess.stderr.on('data', (chunk) => { appLog += chunk.toString(); });

(async () => {
  let page;
  try {
    const target = await findPageTarget();
    page = new CDP(target.webSocketDebuggerUrl);
    await page.open();
    await page.send('Runtime.enable');
    const exceptions = [];
    page.on('Runtime.exceptionThrown', (event) => {
      exceptions.push(event?.exceptionDetails?.exception?.description || event?.exceptionDetails?.text || 'exception');
    });

    const ready = await waitFor(
      page,
      `window.chill && window.chill.platform === 'tauri'`,
      (value) => value === true,
      30_000,
    );
    check('Tauri IPC przejął zdalną stronę', ready === true);

    const info = await page.send('Runtime.evaluate', {
      expression: `(async () => {
        const result = {
          origin: location.origin,
          href: location.href,
          platform: window.chill?.platform,
          web: window.chill?.web,
          chatUrl: window.chill?.chatUrl,
          tauri: Boolean(window.__TAURI__),
        };
        try { result.version = await window.chill.app.version(); } catch (error) { result.versionError = String(error); }
        try { result.mode = await window.chill.app.connectionMode(); } catch (error) { result.modeError = String(error); }
        return result;
      })()`,
      awaitPromise: true,
      returnByValue: true,
    });
    const data = info?.result?.value || {};
    check('Ładuje publiczny origin', data.origin === REMOTE, data.origin || 'brak');
    check('Platforma to tauri', data.platform === 'tauri', String(data.platform));
    check('chatUrl wskazuje publiczny serwer', data.chatUrl === REMOTE, String(data.chatUrl));
    check('Globalne API Tauri jest dostępne', data.tauri === true, String(data.tauri));
    check('Wersja przez IPC', Boolean(data.version && data.version.length), String(data.version) + ' ' + String(data.versionError || ''));
    check('Tryb online przez IPC', data.mode === 'online', String(data.mode) + ' ' + String(data.modeError || ''));
    check('Brak wyjątków JS', exceptions.length === 0, exceptions.join(' | '));
  } catch (error) {
    check('Smoke test trybu online', false, error.message);
  } finally {
    if (page) page.close();
    killTree(appProcess);
  }
  console.log(`\n${passed} passed, ${failed} failed`);
  if (failed) {
    console.log(appLog);
    process.exitCode = 1;
  }
})();
