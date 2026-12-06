'use strict';

// Tauri desktop smoke: registration, friend accept, avatars, attachment drop +
// caption, Spotify on a voice channel, with zero JS exceptions.
//
// Run: node test/tauri-smoke.js
// Requires the Tauri UI assets in rust/chill-desktop/assets (npm run build:tauri-ui
// or node scripts/prepare-tauri-ui.js) and a built rust/target/debug/chill-desktop.exe.
const { spawn, execFileSync } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const WebSocket = require('ws');

const ROOT = path.resolve(__dirname, '..');
const BASE = path.join(os.tmpdir(), 'opencode', 'chill-test');
const DATA = path.join(BASE, 'tauri-smoke-data');
const PROFILE = path.join(BASE, 'tauri-webview-profile');
const PORT = Number(process.env.E2E_PORT || 47951);
const DEBUG_PORT = Number(process.env.E2E_DEBUG_PORT || 47952);
const ORIGIN = `http://127.0.0.1:${PORT}`;
const WS_URL = `ws://127.0.0.1:${PORT}/chat`;
const BIN = process.env.E2E_BIN || path.join(ROOT, 'rust', 'target', 'debug', 'chill-desktop.exe');
const WEB_ROOT = path.join(ROOT, 'rust', 'chill-desktop', 'assets');
const PNG = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';
const AVATAR = `data:image/png;base64,${PNG}`;
const SPOTIFY_URL = 'https://open.spotify.com/track/4cOdK2wGLETKBW3PvgPWqT';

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

class Jar {
  constructor() { this.cookies = new Map(); }
  header() {
    return [...this.cookies.entries()].map(([name, value]) => `${name}=${value}`).join('; ');
  }
  store(response) {
    const list = typeof response.headers.getSetCookie === 'function' ? response.headers.getSetCookie() : [];
    for (const raw of list) {
      const pair = String(raw).split(';')[0];
      const index = pair.indexOf('=');
      if (index < 0) continue;
      const name = pair.slice(0, index).trim();
      const value = pair.slice(index + 1).trim();
      const maxAge = /;\s*Max-Age=0(?:;|$)/i.test(raw);
      if (!name || maxAge || value === '') this.cookies.delete(name);
      else this.cookies.set(name, value);
    }
  }
}

async function bridge(jar, channel, payload = {}) {
  const response = await fetch(`${ORIGIN}/api/bridge`, {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      'x-chill-csrf': jar.cookies.get('chill_csrf') || '',
      Cookie: jar.header(),
    },
    body: JSON.stringify({ channel, payload }),
  });
  jar.store(response);
  const data = await response.json().catch(() => ({}));
  return { response, data };
}

async function waitForServer() {
  const deadline = Date.now() + 30_000;
  while (Date.now() < deadline) {
    try {
      const response = await fetch(`${ORIGIN}/healthz`);
      if (response.ok) return;
    } catch { /* not ready */ }
    if (appProcess.exitCode !== null) throw new Error(`aplikacja zakończyła się: ${appLog}`);
    await sleep(200);
  }
  throw new Error(`serwer Tauri nie wystartował: ${appLog}`);
}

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

async function findPageTarget() {
  const deadline = Date.now() + 30_000;
  while (Date.now() < deadline) {
    try {
      const response = await fetch(`http://127.0.0.1:${DEBUG_PORT}/json/list`);
      if (response.ok) {
        const list = await response.json();
        const pages = list.filter((item) => item.type === 'page');
        const match = pages.find((item) => String(item.url).includes(`127.0.0.1:${PORT}`)) || pages[0];
        if (match?.webSocketDebuggerUrl) return match;
      }
    } catch { /* not ready */ }
    if (appProcess.exitCode !== null) throw new Error(`aplikacja zakończyła się: ${appLog}`);
    await sleep(250);
  }
  throw new Error(`WebView2 debugger nie wystartował: ${appLog}`);
}

function createClient(label, userId) {
  const socket = new WebSocket(WS_URL);
  const messages = [];
  const waiters = new Set();
  const client = {
    label,
    ws: socket,
    messages,
    userId,
    send(payload) { socket.send(JSON.stringify(payload)); },
    waitFor(predicate, timeout = 8000, description = 'event') {
      for (const message of messages) if (predicate(message)) return Promise.resolve(message);
      return new Promise((resolve, reject) => {
        const waiter = { predicate, resolve, reject };
        const timer = setTimeout(() => {
          waiters.delete(waiter);
          reject(new Error(`${label}: timeout waiting for ${description}`));
        }, timeout);
        waiter.timer = timer;
        waiters.add(waiter);
      });
    },
    close() { try { socket.close(); } catch { /* ignore */ } },
  };
  socket.on('message', (raw) => {
    let message;
    try { message = JSON.parse(raw.toString('utf8')); } catch { return; }
    messages.push(message);
    for (const waiter of [...waiters]) {
      if (!waiter.predicate(message)) continue;
      clearTimeout(waiter.timer);
      waiters.delete(waiter);
      waiter.resolve(message);
    }
  });
  return client;
}

async function openClient(label, userId) {
  const client = createClient(label, userId);
  await new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error(`${label}: WebSocket timeout`)), 8000);
    client.ws.once('open', () => { clearTimeout(timer); resolve(); });
    client.ws.once('error', (error) => { clearTimeout(timer); reject(error); });
  });
  client.send({ type: 'join', userId });
  client.joined = await client.waitFor((m) => m.type === 'joined', 8000, 'joined');
  client.friends = await client.waitFor((m) => m.type === 'friends:state', 8000, 'friends:state');
  return client;
}

function killTree(child) {
  if (!child || child.exitCode !== null) return;
  try {
    execFileSync('taskkill', ['/pid', String(child.pid), '/T', '/F'], { stdio: 'ignore', windowsHide: true });
  } catch { /* ignore */ }
}

fs.rmSync(DATA, { recursive: true, force: true });
fs.mkdirSync(DATA, { recursive: true });
fs.rmSync(PROFILE, { recursive: true, force: true });
fs.mkdirSync(PROFILE, { recursive: true });
if (!fs.existsSync(BIN)) throw new Error(`brak pliku ${BIN}`);
if (!fs.existsSync(path.join(WEB_ROOT, 'attachments.js'))) throw new Error('brak attachments.js w zasobach Tauri — uruchom scripts/prepare-tauri-ui.js');

let appLog = '';
const appProcess = spawn(BIN, [], {
  cwd: path.dirname(BIN),
  env: {
    ...process.env,
    CHILL_DATA_DIR: DATA,
    CHILL_CONNECTION_MODE: 'local',
    CHILL_DISABLE_SINGLE_INSTANCE: '1',
    CHILL_PORT: String(PORT),
    CHILL_WEB_ROOT: WEB_ROOT,
    WEBVIEW2_ADDITIONAL_BROWSER_ARGUMENTS: `--remote-debugging-port=${DEBUG_PORT} --disable-features=msWebOOUI,msPdfOOUI`,
    WEBVIEW2_USER_DATA_FOLDER: PROFILE,
  },
  stdio: ['ignore', 'pipe', 'pipe'],
  windowsHide: true,
});
appProcess.stdout.on('data', (chunk) => { appLog += chunk.toString(); });
appProcess.stderr.on('data', (chunk) => { appLog += chunk.toString(); });

let cdp = null;

(async () => {
  try {
    await waitForServer();
    check('serwer Tauri odpowiada na /healthz', true);

    const target = await findPageTarget();
    check('WebView2 udostępnia stronę Chill', Boolean(target.webSocketDebuggerUrl));

    cdp = new CDP(target.webSocketDebuggerUrl);
    await cdp.open();
    const exceptions = [];
    const consoleErrors = [];
    cdp.on('Runtime.exceptionThrown', ({ exceptionDetails }) => {
      exceptions.push(exceptionDetails?.exception?.description || exceptionDetails?.text || 'wyjątek');
    });
    cdp.on('Log.entryAdded', ({ entry }) => {
      if (entry?.level === 'error' && !/favicon/i.test(entry.text || '')) consoleErrors.push(entry.text || 'błąd');
    });
    await cdp.send('Runtime.enable');
    await cdp.send('Log.enable');
    await cdp.send('Page.enable');
    await cdp.send('Network.enable');

    async function evaluate(expression, timeout = 25_000) {
      const result = await cdp.send('Runtime.evaluate', {
        expression,
        awaitPromise: true,
        returnByValue: true,
        userGesture: true,
      }, timeout);
      if (result.exceptionDetails) {
        throw new Error(`evaluate: ${result.exceptionDetails.exception?.description || result.exceptionDetails.text}`);
      }
      return result.result?.value;
    }

    async function waitEval(expression, timeout = 15_000, label = 'warunek') {
      const deadline = Date.now() + timeout;
      while (Date.now() < deadline) {
        const value = await evaluate(expression).catch(() => false);
        if (value) return value;
        await sleep(120);
      }
      throw new Error(`timeout: ${label}`);
    }

    await waitEval("document.readyState === 'complete' && typeof myId !== 'undefined'", 25_000, 'load');
    await waitEval("document.documentElement.dataset.runtime === 'tauri'", 15_000, 'tauri runtime');
    check('strona działa w powłoce Tauri', await evaluate("document.documentElement.dataset.runtime === 'tauri'"));
    await waitEval("getComputedStyle(document.getElementById('loginScreen')).display !== 'none'", 10_000, 'login visible');
    check('ekran rejestracji jest widoczny', true);
    const bootSplash = await evaluate(`(() => {
      const splash = document.getElementById('bootSplash');
      return {
        exists: Boolean(splash),
        letters: splash ? splash.querySelectorAll('.boot-letter').length : 0,
        icon: splash?.querySelector('.boot-icon img')?.getAttribute('src') || '',
      };
    })()`);
    check(
      'ekran startowy ma ikonę i pięć animowanych liter',
      Boolean(bootSplash.exists && bootSplash.letters === 5 && /build\/icon\.svg$/.test(bootSplash.icon)),
      JSON.stringify(bootSplash),
    );
    await waitEval("document.getElementById('bootSplash').hidden === true", 3000, 'boot splash hidden');
    check('ekran startowy znika po przygotowaniu aplikacji', true);

    await evaluate(`(() => {
      document.getElementById('tabRegister').click();
      const set = (el, value) => {
        const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set;
        setter.call(el, value);
        el.dispatchEvent(new Event('input', { bubbles: true }));
      };
      set(document.getElementById('regUsername'), 'tauri_bob');
      set(document.getElementById('regEmail'), 'tauri_bob@example.test');
      set(document.getElementById('regDisplayName'), 'Bob Tauri');
      set(document.getElementById('regPassword'), 'Testowe123!');
      document.getElementById('registerForm').requestSubmit();
      return true;
    })()`);
    await waitEval("getComputedStyle(document.getElementById('loginScreen')).display === 'none'", 25_000, 'registration');
    await waitEval("typeof myId === 'string' && myId.length > 0 && ws && ws.readyState === 1", 20_000, 'socket');
    check('rejestracja w aplikacji Tauri działa', await evaluate("typeof myId === 'string' && myId.length > 0"));
    check('aplikacja łączy WebSocket', await evaluate("ws.readyState === 1"));
    const mePanel = await evaluate(`(() => {
      const el = document.querySelector('.me-panel');
      if (!el) return null;
      const rect = el.getBoundingClientRect();
      return {
        left: Math.round(rect.left),
        bottom: Math.round(rect.bottom),
        viewport: Math.round(innerHeight),
        width: Math.round(rect.width),
      };
    })()`);
    check(
      'panel profilu zajmuje lewy dolny róg',
      Boolean(mePanel && mePanel.left === 0 && Math.abs(mePanel.bottom - mePanel.viewport) <= 1),
      JSON.stringify(mePanel),
    );
    const meRow = await evaluate(`(() => {
      const card = document.querySelector('.me-card');
      const actions = document.querySelector('.me-actions');
      const gear = document.getElementById('settingsBtn');
      const panel = document.querySelector('.me-panel');
      if (!card || !actions || !gear || !panel) return null;
      const c = card.getBoundingClientRect();
      const a = actions.getBoundingClientRect();
      const g = gear.getBoundingClientRect();
      const p = panel.getBoundingClientRect();
      return {
        cardCenter: Math.round(c.top + c.height / 2),
        actionsCenter: Math.round(a.top + a.height / 2),
        actionsRight: Math.round(a.right),
        gearRight: Math.round(g.right),
        panelRight: Math.round(p.right),
      };
    })()`);
    check(
      'profil i przyciski są w jednym rzędzie',
      Boolean(
        meRow
          && Math.abs(meRow.cardCenter - meRow.actionsCenter) <= 4
          && meRow.actionsRight <= meRow.panelRight
          && meRow.gearRight <= meRow.panelRight,
      ),
      JSON.stringify(meRow),
    );
    const bobId = await evaluate('myId');

    // Create the server while Bob is the only/local desktop session, so he owns it
    // (registering the second account through the bridge later switches the global
    // desktop session in local mode).
    const created = await evaluate(`(async () => {
      const result = await CHILL.servers.create({ name: 'Tauri Serwer', color: '#3ee0a3' });
      await loadServers();
      renderSidebar();
      return result;
    })()`);
    const server = created?.server;
    check('tworzenie serwera w aplikacji', Boolean(created?.ok && server?.id && server?.invite), JSON.stringify(created).slice(0, 140));
    await waitEval("Array.from(document.querySelectorAll('#serverList .server-btn')).some(b => b.title.includes('Tauri Serwer'))", 12_000, 'server tile');
    check('serwer widoczny w aplikacji', true);

    const cookies = await cdp.send('Network.getCookies', { urls: [ORIGIN] });
    const jarAlice = new Jar();
    let hasWebCookie = false;
    let hasCsrf = false;
    for (const cookie of cookies.cookies || []) {
      if (cookie.name === 'chill_web') hasWebCookie = true;
      if (cookie.name === 'chill_csrf') hasCsrf = true;
      if (cookie.name === 'chill_web' || cookie.name === 'chill_csrf') jarAlice.cookies.set(cookie.name, cookie.value);
    }
    check('powłoka ustawia ciasteczka bezpieczeństwa', hasWebCookie && hasCsrf, `${hasWebCookie} ${hasCsrf}`);

    const registeredAlice = await bridge(jarAlice, 'chill:auth-register', {
      email: 'tauri_alice@example.test',
      username: 'tauri_alice',
      displayName: 'Alicja Tauri',
      password: 'Testowe123!',
    });
    const aliceAccount = registeredAlice.data?.result?.user;
    check('drugie konto powstaje przez mostek aplikacji', Boolean(registeredAlice.data?.ok && aliceAccount?.id));
    const profile = await bridge(jarAlice, 'chill:auth-update-profile', {
      displayName: 'Alicja Tauri',
      about: 'Profil testowy Tauri',
      color: '#7cc8ff',
      avatar: AVATAR,
    });
    check('avatar drugiego konta zapisany', Boolean(profile.data?.ok && profile.data.result?.ok));

    const alice = await openClient('Alice', aliceAccount.id);
    check('drugi klient dołącza lokalnie', alice.joined.userId === aliceAccount.id);
    const aliceInList = (alice.joined.users || []).find((user) => user.id === aliceAccount.id);
    check('lista użytkowników zawiera nazwę i avatar', Boolean(aliceInList?.name === 'Alicja Tauri' && aliceInList?.avatar), JSON.stringify({ name: aliceInList?.name, avatar: Boolean(aliceInList?.avatar) }));

    alice.send({ type: 'friends:request', to: bobId });
    await alice.waitFor((m) => m.type === 'friends:state' && (m.outgoing || []).some((item) => item.id === bobId), 8000, 'outgoing');
    await waitEval("!!document.querySelector('.nav-request.incoming .nav-request-btn.accept')", 12_000, 'incoming request');
    check('zaproszenie do znajomych widoczne w aplikacji', true);
    const requestAvatar = await evaluate(`(() => {
      const avatar = document.querySelector('.nav-request.incoming .nav-avatar');
      return { photo: Boolean(avatar?.classList.contains('avatar-photo')), image: avatar?.style.backgroundImage || '' };
    })()`);
    check('avatar w zaproszeniu w aplikacji', Boolean(requestAvatar.photo && requestAvatar.image.includes('data:image/png')), JSON.stringify(requestAvatar));

    await evaluate("document.querySelector('.nav-request.incoming .nav-request-btn.accept').click()");
    await waitEval("!document.querySelector('.nav-request.incoming')", 12_000, 'accepted');
    const rows = await evaluate("Array.from(document.querySelectorAll('#dmList .nav-item')).filter(b => b.textContent.includes('Alicja Tauri')).length");
    check('znajomy pojawia się raz na liście DM w aplikacji', rows === 1, String(rows));
    const dmAvatar = await evaluate(`(() => {
      const row = Array.from(document.querySelectorAll('#dmList .nav-item')).find(b => b.textContent.includes('Alicja Tauri'));
      const avatar = row?.querySelector('.nav-avatar');
      return { photo: Boolean(avatar?.classList.contains('avatar-photo')), image: avatar?.style.backgroundImage || '', dot: Boolean(avatar?.querySelector(':scope > .status-dot')) };
    })()`);
    check('avatar znajomego w DM w aplikacji', Boolean(dmAvatar.photo && dmAvatar.image.includes('data:image/png')), JSON.stringify(dmAvatar));
    check('kropka statusu w awatarze DM aplikacji', dmAvatar.dot === true);

    await evaluate(`(() => {
      const row = Array.from(document.querySelectorAll('#dmList .nav-item')).find(b => b.textContent.includes('Alicja Tauri'));
      row.click();
      return true;
    })()`);
    await waitEval("current.kind === 'dm' && current.id === '" + aliceAccount.id + "'", 10_000, 'dm view');

    const drop = await evaluate(`(() => {
      const bytes = Uint8Array.from(atob('${PNG}'), (c) => c.charCodeAt(0));
      const file = new File([bytes], 'tauri-zrzut.png', { type: 'image/png' });
      const dataTransfer = new DataTransfer();
      dataTransfer.items.add(file);
      document.getElementById('main').dispatchEvent(new DragEvent('drop', { bubbles: true, cancelable: true, dataTransfer }));
      const box = document.getElementById('composerAttachment');
      return {
        visible: !box.hidden,
        name: document.getElementById('composerAttachmentName').textContent,
        thumb: document.getElementById('composerAttachmentThumb').style.backgroundImage,
      };
    })()`);
    check('upuszczenie pliku w aplikacji pokazuje podgląd', Boolean(drop.visible && drop.name === 'tauri-zrzut.png'), JSON.stringify(drop));
    check('podgląd obrazu w aplikacji', drop.thumb.includes('blob:'), drop.thumb);

    await evaluate(`(() => {
      const input = document.getElementById('messageInput');
      const setter = Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value').set;
      setter.call(input, 'Podpis Tauri');
      input.dispatchEvent(new Event('input', { bubbles: true }));
      document.getElementById('composer').requestSubmit();
      return true;
    })()`);
    const dmWithAttachment = await alice.waitFor((m) => m.type === 'dm' && m.message?.text?.includes('chill-file://'), 12_000, 'dm attachment');
    const tokenMatch = /chill-file:\/\/([a-f0-9]{32})\?([^\s]*)/.exec(dmWithAttachment.message.text);
    const tokenParams = new URLSearchParams(tokenMatch ? tokenMatch[2] : '');
    check('załącznik trafia do DM w aplikacji', Boolean(tokenMatch) && tokenParams.get('n') === 'tauri-zrzut.png');
    check('podpis trafia do DM w aplikacji', dmWithAttachment.message.text.includes('Podpis Tauri'));
    await waitEval("!!document.querySelector('#messages .chat-attachment-image')", 15_000, 'attachment bubble');
    const bubble = await evaluate(`(() => {
      const img = document.querySelector('#messages .chat-attachment-image');
      const caption = document.querySelector('#messages .chat-attachment-caption');
      return { src: img?.src || '', caption: caption?.textContent || '', composerHidden: document.getElementById('composerAttachment').hidden };
    })()`);
    check('załącznik renderuje się w aplikacji', bubble.src.includes('/attachment/'), bubble.src.slice(0, 120));
    check('podpis renderuje się w aplikacji', bubble.caption === 'Podpis Tauri', bubble.caption);
    check('kompozytor czyści podgląd w aplikacji', bubble.composerHidden === true);
    const imageResponse = await fetch(bubble.src);
    const imageBytes = Buffer.from(await imageResponse.arrayBuffer());
    check('aplikacja pobiera załącznik z serwera', imageResponse.status === 200 && imageBytes.length > 0, `${imageResponse.status} ${imageBytes.length}`);

    const actionsText = 'Wiadomość do akcji 4.16.15';
    await evaluate(`(() => {
      const input = document.getElementById('messageInput');
      const setter = Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value').set;
      setter.call(input, ${JSON.stringify(actionsText)});
      input.dispatchEvent(new Event('input', { bubbles: true }));
      document.getElementById('composer').requestSubmit();
      return true;
    })()`);
    const actionsEcho = await alice.waitFor((m) => m.type === 'dm' && m.message?.text === actionsText, 12_000, 'dm actions message');
    check('wiadomość do akcji ma identyfikator serwera i klienta', Boolean(actionsEcho.message?.id && actionsEcho.message?.clientId), JSON.stringify(actionsEcho.message));
    await waitEval(`document.getElementById('messages').innerText.includes(${JSON.stringify(actionsText)})`, 15_000, 'actions message in view');

    const actionBar = await evaluate(`(() => {
      const msg = Array.from(document.querySelectorAll('#messages .msg.own')).find((item) => item.querySelector('.bubble')?.textContent.includes(${JSON.stringify(actionsText)}));
      const bar = msg?.querySelector('.msg-actions');
      return {
        found: Boolean(msg),
        buttons: bar ? bar.querySelectorAll('.msg-action').length : 0,
        quick: bar ? Array.from(bar.querySelectorAll('.msg-quick .msg-quick-emoji')).map((el) => el.textContent) : [],
        visibility: bar ? getComputedStyle(bar).visibility : 'missing',
        id: msg?.dataset.id || '',
        rect: msg ? (() => { const r = msg.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; })() : null,
      };
    })()`);
    check('własna wiadomość ma pasek siedmiu akcji', Boolean(actionBar.found && actionBar.buttons === 7), JSON.stringify(actionBar));
    check('szybkie reakcje to serce, check i ogień', actionBar.quick.join('') === '❤️✅🔥', JSON.stringify(actionBar.quick));
    check('pasek akcji jest ukryty bez najechania', actionBar.visibility === 'hidden', actionBar.visibility);

    // Lista wiadomości przewija się płynnie; poczekaj, aż wiadomość stanie
    // w miejscu, zanim wyślemy kursorem zdarzenie hover.
    await cdp.send('Page.bringToFront');
    await evaluate(`(() => {
      const msg = Array.from(document.querySelectorAll('#messages .msg.own')).find((item) => item.dataset.id === ${JSON.stringify(actionBar.id)});
      if (!msg) return false;
      msg.scrollIntoView({ block: 'center', behavior: 'instant' });
      return true;
    })()`);
    await sleep(250);
    const hoverPoint = await evaluate(`(() => {
      const msg = Array.from(document.querySelectorAll('#messages .msg.own')).find((item) => item.dataset.id === ${JSON.stringify(actionBar.id)});
      const bubble = msg?.querySelector('.bubble');
      if (!bubble) return null;
      const rect = bubble.getBoundingClientRect();
      return {
        x: rect.left + rect.width / 2,
        y: rect.top + rect.height / 2,
        inView: rect.top >= 0 && rect.bottom <= innerHeight && rect.left >= 0 && rect.right <= innerWidth,
      };
    })()`);
    check('wiadomość do akcji jest widoczna w oknie', hoverPoint?.inView === true, JSON.stringify(hoverPoint));

    let hoveredBar = 'missing';
    for (let attempt = 0; attempt < 8; attempt += 1) {
      await cdp.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: hoverPoint.x + (attempt % 2), y: hoverPoint.y, button: 'none' });
      await sleep(120);
      hoveredBar = await evaluate(`(() => {
        const msg = Array.from(document.querySelectorAll('#messages .msg.own')).find((item) => item.dataset.id === ${JSON.stringify(actionBar.id)});
        const bar = msg?.querySelector('.msg-actions');
        return bar ? getComputedStyle(bar).visibility : 'missing';
      })()`);
      if (hoveredBar === 'visible') break;
    }
    const hoverDebug = await evaluate(`(() => {
      const msg = Array.from(document.querySelectorAll('#messages .msg.own')).find((item) => item.dataset.id === ${JSON.stringify(actionBar.id)});
      const bar = msg?.querySelector('.msg-actions');
      const atPoint = document.elementFromPoint(${hoverPoint.x}, ${hoverPoint.y});
      return {
        msgHover: msg?.matches(':hover') || false,
        barVisibility: bar ? getComputedStyle(bar).visibility : 'missing',
        atPoint: atPoint ? atPoint.className || atPoint.tagName : null,
        hovered: Array.from(document.querySelectorAll(':hover')).map((node) => node.id || node.className || node.tagName).slice(-6),
      };
    })()`);
    check('pasek akcji pokazuje się po najechaniu myszą', hoveredBar === 'visible', `${hoveredBar} ${JSON.stringify(hoverDebug)}`);

    await evaluate(`(() => {
      const msg = Array.from(document.querySelectorAll('#messages .msg.own')).find((item) => item.dataset.id === ${JSON.stringify(actionBar.id)});
      msg.querySelectorAll('.msg-actions .msg-action')[0].click();
      return true;
    })()`);
    const reactionEcho = await alice.waitFor((m) => m.type === 'dm:reaction' && m.message?.id === actionsEcho.message.id, 10_000, 'dm reaction');
    check('szybka reakcja trafia do serwera', Array.isArray(reactionEcho.message?.reactions?.['❤️']) && reactionEcho.message.reactions['❤️'].includes(bobId), JSON.stringify(reactionEcho.message?.reactions));
    await waitEval(`(() => {
      const msg = Array.from(document.querySelectorAll('#messages .msg.own')).find((item) => item.dataset.id === ${JSON.stringify(actionsEcho.message.id)});
      const pill = msg?.querySelector('.reaction-pill');
      return Boolean(pill && pill.classList.contains('mine') && pill.querySelector('.reaction-count')?.textContent === '1');
    })()`, 8_000, 'reaction pill');
    check('reakcja pojawia się jako aktywna pigułka', true);

    await cdp.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: 4, y: 4, button: 'none' });
    await sleep(200);

    const editedText = 'Wiadomość po edycji 4.16.15';
    await evaluate(`(() => {
      const msg = Array.from(document.querySelectorAll('#messages .msg.own')).find((item) => item.dataset.id === ${JSON.stringify(actionBar.id)});
      msg.querySelectorAll('.msg-actions .msg-action')[4].click();
      const form = msg.querySelector('.msg-edit');
      const textarea = form?.querySelector('textarea');
      if (!form || !textarea) return false;
      textarea.value = ${JSON.stringify(editedText)};
      form.requestSubmit();
      return true;
    })()`);
    const editEcho = await alice.waitFor((m) => m.type === 'dm:edit' && m.message?.id === actionsEcho.message.id, 10_000, 'dm edit');
    check('edycja trafia do serwera', editEcho.message?.text === editedText && Number(editEcho.message?.editedAt) > 0, JSON.stringify(editEcho.message));
    await waitEval(`(() => {
      const msg = Array.from(document.querySelectorAll('#messages .msg.own')).find((item) => item.dataset.id === ${JSON.stringify(actionsEcho.message.id)});
      return Boolean(msg && msg.innerText.includes(${JSON.stringify(editedText)}) && msg.querySelector('.msg-edited'));
    })()`, 8_000, 'edited message in view');
    check('edytowana wiadomość ma znacznik edycji', true);

    await evaluate(`(() => {
      const msg = Array.from(document.querySelectorAll('#messages .msg.own')).find((item) => item.dataset.id === ${JSON.stringify(actionBar.id)});
      msg.querySelectorAll('.msg-actions .msg-action')[5].click();
      return true;
    })()`);
    const replyBanner = await evaluate(`(() => ({
      hidden: document.getElementById('composerReply').hidden,
      author: document.getElementById('composerReplyAuthor').textContent,
      text: document.getElementById('composerReplyText').textContent,
    }))()`);
    check('odpowiedź pokazuje baner nad kompozytorem', replyBanner.hidden === false && replyBanner.text.includes(editedText), JSON.stringify(replyBanner));

    const replyText = 'Odpowiedź testowa 4.16.15';
    await evaluate(`(() => {
      const input = document.getElementById('messageInput');
      const setter = Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value').set;
      setter.call(input, ${JSON.stringify(replyText)});
      input.dispatchEvent(new Event('input', { bubbles: true }));
      document.getElementById('composer').requestSubmit();
      return true;
    })()`);
    const replyEcho = await alice.waitFor((m) => m.type === 'dm' && m.message?.text === replyText, 12_000, 'dm reply');
    check('odpowiedź wskazuje oryginalną wiadomość', replyEcho.message?.replyTo?.id === actionsEcho.message.id && replyEcho.message?.replyTo?.text?.includes(editedText), JSON.stringify(replyEcho.message?.replyTo));
    await waitEval("document.getElementById('composerReply').hidden === true", 8_000, 'reply banner cleared');
    check('baner odpowiedzi znika po wysłaniu', true);
    await waitEval(`(() => {
      const msg = Array.from(document.querySelectorAll('#messages .msg.own')).find((item) => item.querySelector('.bubble')?.textContent.includes(${JSON.stringify(replyText)}));
      return Boolean(msg?.querySelector('.msg-reply-ref'));
    })()`, 8_000, 'reply reference');
    check('wysłana odpowiedź ma odwołanie do oryginału', true);

    await evaluate(`(() => {
      const msg = Array.from(document.querySelectorAll('#messages .msg.own')).find((item) => item.dataset.id === ${JSON.stringify(actionBar.id)});
      msg.querySelectorAll('.msg-actions .msg-action')[6].click();
      const remove = document.querySelector('.msg-menu .msg-menu-item.danger-soft');
      if (!remove) return false;
      remove.click();
      remove.click();
      return true;
    })()`);
    const deleteEcho = await alice.waitFor((m) => m.type === 'dm:delete' && m.messageId === actionsEcho.message.id, 10_000, 'dm delete');
    check('usunięcie trafia do serwera', deleteEcho.messageId === actionsEcho.message.id && deleteEcho.dmKey, JSON.stringify(deleteEcho));
    await waitEval(`!Array.from(document.querySelectorAll('#messages .msg')).some((item) => item.dataset.id === ${JSON.stringify(actionsEcho.message.id)})`, 8_000, 'message deleted from view');
    check('usunięta wiadomość znika z aplikacji', true);

    alice.send({
      type: 'join-server',
      serverId: server.id,
      invite: server.invite,
      memberId: aliceAccount.id,
      name: 'Alicja Tauri',
      color: '#7cc8ff',
      avatar: AVATAR,
      handle: 'alicja.tauri',
      about: 'Profil testowy Tauri',
    });
    const joined = await alice.waitFor((m) => m.type === 'server:joined' && m.server?.id === server.id, 8000, 'server joined');
    check('drugi klient dołącza do serwera w aplikacji', joined.you?.memberId === aliceAccount.id, JSON.stringify(joined.you));
    await evaluate("document.querySelector('#serverList .server-btn').click()");
    await waitEval("!!document.querySelector('#channelList .nav-item')", 12_000, 'channels');

    await waitEval("!document.getElementById('legalNotice').hidden", 8_000, 'legal notice');
    const legal = await evaluate(`(() => {
      const card = document.getElementById('legalNotice');
      const rect = card.getBoundingClientRect();
      const opened = [];
      const original = CHILL.app.openExternal;
      CHILL.app.openExternal = (url) => { opened.push(String(url)); };
      document.getElementById('legalReadTerms').click();
      document.getElementById('legalPrivacy').click();
      CHILL.app.openExternal = original;
      return {
        visible: !card.hidden,
        version: card.dataset.legalVersion || '',
        right: Math.round(innerWidth - rect.right),
        bottom: Math.round(innerHeight - rect.bottom),
        buttons: card.querySelectorAll('button').length,
        opened,
      };
    })()`);
    check('karta Regulaminu i prywatności pojawia się po logowaniu', legal.visible && legal.version === '2026-11-18' && legal.buttons === 3, JSON.stringify(legal));
    check('karta dokumentów jest w prawym dolnym rogu', legal.right >= 0 && legal.right <= 40 && legal.bottom >= 0 && legal.bottom <= 240, `right=${legal.right} bottom=${legal.bottom}`);
    check('Read Terms i Privacy otwierają dokumenty', legal.opened.some((url) => /\/terms\.html\?/.test(url)) && legal.opened.some((url) => /\/privacy\.html\?/.test(url)), JSON.stringify(legal.opened));

    const dismissedLegal = await evaluate(`(async () => {
      document.getElementById('legalGotIt').click();
      await new Promise((resolve) => setTimeout(resolve, 420));
      let stored = null;
      try { stored = JSON.parse(localStorage.getItem('chill.prefs.' + (myId || 'guest')) || 'null'); } catch { /* ignore */ }
      return {
        hidden: document.getElementById('legalNotice').hidden,
        version: prefs.legalVersion,
        stored: stored?.legalVersion || '',
      };
    })()`);
    check('Got it zamyka kartę i zapamiętuje wersję dokumentów', dismissedLegal.hidden && dismissedLegal.version === '2026-11-18' && dismissedLegal.stored === '2026-11-18', JSON.stringify(dismissedLegal));

    const memberAvatar = await evaluate(`(() => {
      const member = Array.from(document.querySelectorAll('#userList .member')).find(b => b.textContent.includes('Alicja Tauri'));
      const avatar = member?.querySelector('.member-avatar');
      return { found: Boolean(member), photo: Boolean(avatar?.classList.contains('avatar-photo')), image: avatar?.style.backgroundImage || '' };
    })()`);
    check('avatar członka serwera w aplikacji', Boolean(memberAvatar.found && memberAvatar.photo && memberAvatar.image.includes('data:image/png')), JSON.stringify(memberAvatar));

    const inboxChannel = await evaluate(`(() => ({
      serverId: current.kind === 'server' ? current.serverId : '',
      channelId: current.kind === 'server' ? current.id : '',
    }))()`);
    await evaluate('selectHome(); true');
    alice.send({ type: 'server:message', serverId: server.id, channelId: inboxChannel.channelId, text: '@tauri_bob sprawdź skrzynkę' });
    await waitEval("!document.getElementById('inboxCount').hidden", 12_000, 'inbox badge');
    const inboxBadge = await evaluate(`(() => ({
      text: document.getElementById('inboxCount').textContent,
      hidden: document.getElementById('inboxCount').hidden,
      hasUnread: document.getElementById('inboxBtn').classList.contains('has-unread'),
    }))()`);
    check('licznik Odebrane pokazuje nowe powiadomienie', inboxBadge.text === '1' && !inboxBadge.hidden && inboxBadge.hasUnread, JSON.stringify(inboxBadge));
    await evaluate("document.getElementById('inboxBtn').click()");
    await waitEval("!document.getElementById('inboxOverlay').hidden", 8000, 'inbox open');
    await sleep(320);
    const inboxLayout = await evaluate(`(() => {
      const card = document.querySelector('.inbox-card').getBoundingClientRect();
      return {
        x: Math.abs(card.left + card.width / 2 - innerWidth / 2),
        y: Math.abs(card.top + card.height / 2 - innerHeight / 2),
        mentions: document.getElementById('inboxMentionsCount').textContent,
        unreads: document.getElementById('inboxUnreadsCount').textContent,
        activeTab: document.querySelector('.inbox-tab.active')?.dataset.inboxTab || '',
        rows: document.querySelectorAll('#inboxBody .inbox-row').length,
        mentionBadge: document.querySelector('#inboxBody .inbox-mention')?.textContent || '',
        label: document.querySelector('#inboxBody .inbox-row-label')?.textContent || '',
      };
    })()`);
    check('okno Odebrane jest wyśrodkowane', inboxLayout.x <= 2 && inboxLayout.y <= 2, JSON.stringify(inboxLayout));
    check('Odebrane pokazuje wzmianki i wiersz kanału', inboxLayout.mentions === '1' && inboxLayout.unreads === '1' && inboxLayout.activeTab === 'foryou' && inboxLayout.rows === 1 && inboxLayout.mentionBadge === '@1' && inboxLayout.label.includes('#'), JSON.stringify(inboxLayout));
    await evaluate("document.querySelector('[data-inbox-tab=\"unreads\"]').click()");
    const unreadTab = await evaluate(`(() => ({
      active: document.querySelector('.inbox-tab.active')?.dataset.inboxTab || '',
      rows: document.querySelectorAll('#inboxBody .inbox-row').length,
    }))()`);
    check('zakładka Nieprzeczytane pokazuje kanał', unreadTab.active === 'unreads' && unreadTab.rows === 1, JSON.stringify(unreadTab));
    await evaluate("document.getElementById('inboxMarkAll').click()");
    await waitEval("document.getElementById('inboxCount').hidden", 8000, 'inbox cleared');
    const inboxCleared = await evaluate(`(() => ({
      rows: document.querySelectorAll('#inboxBody .inbox-row').length,
      empty: Boolean(document.querySelector('#inboxBody .inbox-empty')),
      mentionHidden: document.getElementById('inboxMentionsCount').hidden,
      unreadHidden: document.getElementById('inboxUnreadsCount').hidden,
    }))()`);
    check('oznacz wszystko jako przeczytane czyści Odebrane', inboxCleared.rows === 0 && inboxCleared.empty && inboxCleared.mentionHidden && inboxCleared.unreadHidden, JSON.stringify(inboxCleared));
    await evaluate("document.getElementById('closeInbox').click()");
    await waitEval("document.getElementById('inboxOverlay').hidden", 8000, 'inbox closed');
    await evaluate("document.querySelector('#serverList .server-btn').click()");
    await waitEval("!!document.querySelector('#channelList .nav-item')", 12_000, 'server again');

    alice.send({ type: 'ping' });
    const pong = await alice.waitFor((m) => m.type === 'pong', 5_000, 'pong');
    check('serwer odpowiada na heartbeat aplikacji', Boolean(pong && pong.type === 'pong'), JSON.stringify(pong));

    const reconnectTarget = await evaluate(`(() => {
      const state = serverState(activeServerId);
      const channel = current.kind === 'server' ? state?.channels.find((item) => item.id === current.id) : null;
      return {
        serverId: activeServerId,
        channelId: channel?.id || '',
        name: channel?.name || '',
        status: state?.status || '',
      };
    })()`);
    check('kanał gotowy do testu ponownego połączenia', Boolean(reconnectTarget.serverId && reconnectTarget.channelId), JSON.stringify(reconnectTarget));

    await evaluate(`(() => {
      const state = serverState(activeServerId);
      state.ws.close();
      return true;
    })()`);
    await waitEval("serverState(activeServerId)?.status === 'reconnecting'", 8_000, 'reconnecting');

    const queuedText = 'Wiadomość po ponownym połączeniu 4.16.11';
    const queued = await evaluate(`(() => {
      const input = document.getElementById('messageInput');
      const setter = Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value').set;
      setter.call(input, ${JSON.stringify(queuedText)});
      input.dispatchEvent(new Event('input', { bubbles: true }));
      const send = document.getElementById('sendBtn');
      const disabled = send.disabled;
      send.click();
      return {
        status: serverState(activeServerId)?.status || '',
        composerHidden: document.getElementById('composer').hidden,
        disabled,
        input: input.value,
      };
    })()`);
    check('kompozytor działa podczas ponownego łączenia', !queued.composerHidden && !queued.disabled && queued.status === 'reconnecting' && queued.input === '', JSON.stringify(queued));
    const queuedEcho = await alice.waitFor((m) => m.type === 'server:message' && m.message?.text === queuedText, 15_000, 'queued message');
    check('wiadomość z kolejki dociera po ponownym połączeniu', queuedEcho.message?.text === queuedText, JSON.stringify(queuedEcho.message));
    await waitEval(`document.getElementById('messages').innerText.includes(${JSON.stringify(queuedText)})`, 15_000, 'queued message in view');
    check('wiadomość z kolejki widać na kanale', true);

    const channelCreated = await evaluate(`(() => {
      const state = serverState('${server.id}');
      if (!state?.ws) return false;
      state.ws.send(JSON.stringify({ type: 'server:channel:create', name: 'muzyka', channelType: 'voice' }));
      return true;
    })()`);
    check('tworzenie kanału głosowego w aplikacji', channelCreated === true);
    await waitEval("!!document.querySelector('#channelList .nav-item.voice-channel')", 12_000, 'voice channel');
    await evaluate("document.querySelector('#channelList .nav-item.voice-channel').click()");
    await waitEval("!document.getElementById('voiceView').hidden", 12_000, 'voice view');
    check('kanał głosowy otwiera się w aplikacji', await evaluate("document.getElementById('voiceViewName').textContent === 'muzyka'"));
    const voiceChrome = await evaluate(`(() => ({
      chatHeader: getComputedStyle(document.querySelector('.chat-header')).display,
      voiceHead: getComputedStyle(document.querySelector('.voice-view-head')).display,
      spotifyControl: Boolean(document.querySelector('#voiceViewControls [data-voice-action="spotify"]')),
      bodyClass: document.body.className,
    }))()`);
    check('na kanale głosowym oba nagłówki są ukryte', voiceChrome.chatHeader === 'none' && voiceChrome.voiceHead === 'none', JSON.stringify(voiceChrome));
    check('Spotify jest w przyciskach kanału głosowego', voiceChrome.spotifyControl === true);

    await evaluate("document.querySelector('#voiceViewControls [data-voice-action=\"spotify\"]').click()");
    await waitEval("!document.getElementById('spotifyPanel').hidden", 8000, 'spotify panel');
    check('panel Spotify otwiera się w aplikacji', true);
    await evaluate(`(() => {
      const input = document.getElementById('spotifyInput');
      const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set;
      setter.call(input, '${SPOTIFY_URL}');
      input.dispatchEvent(new Event('input', { bubbles: true }));
      document.getElementById('spotifyForm').requestSubmit();
      return true;
    })()`);
    await waitEval("document.getElementById('spotifyFrame').getAttribute('src') && document.getElementById('spotifyFrame').getAttribute('src').includes('/embed/track/')", 12_000, 'spotify embed');
    const spotify = await evaluate(`(() => ({
      src: document.getElementById('spotifyFrame').getAttribute('src') || '',
      nowHidden: document.getElementById('spotifyNow').hidden,
    }))()`);
    check('Spotify ustawia oficjalny embed w aplikacji', spotify.src.startsWith('https://open.spotify.com/embed/track/4cOdK2wGLETKBW3PvgPWqT'), spotify.src);
    check('odtwarzacz Spotify widoczny w aplikacji', spotify.nowHidden === false);

    await waitEval("liveVoice && liveVoice.status === 'connected'", 12_000, 'voice connected');
    check('Tauri korzysta z systemowego wyboru źródła ekranu', await evaluate("CHILL.app?.screenPicker === 'native'"));
    check('WebView2 udostępnia getDisplayMedia', await evaluate("typeof navigator.mediaDevices?.getDisplayMedia === 'function'"));
    const screenSources = await evaluate(`(async () => {
      const list = await CHILL.app.screenSources();
      return list.map((item) => ({ id: item.id, kind: item.kind, name: item.name }));
    })()`);
    check('lista źródeł zawiera co najmniej jeden ekran', Array.isArray(screenSources) && screenSources.some((item) => item.kind === 'screen'), JSON.stringify(screenSources).slice(0, 180));

    const share = await evaluate(`(async () => {
      window.__originalGetDisplayMedia = navigator.mediaDevices.getDisplayMedia.bind(navigator.mediaDevices);
      window.__screenShareCalls = [];
      navigator.mediaDevices.getDisplayMedia = async (constraints) => {
        window.__screenShareCalls.push(constraints || {});
        const canvas = document.createElement('canvas');
        canvas.width = 320;
        canvas.height = 180;
        canvas.getContext('2d').fillRect(0, 0, 320, 180);
        return canvas.captureStream(5);
      };
      document.getElementById('voiceConnectShare').click();
      const deadline = Date.now() + 8000;
      while (Date.now() < deadline && !(liveVoice && liveVoice.sharing)) {
        await new Promise((resolve) => setTimeout(resolve, 100));
      }
      return {
        sharing: Boolean(liveVoice?.sharing),
        overlayHidden: document.getElementById('screenShareOverlay').hidden,
        calls: window.__screenShareCalls.length,
        constraints: window.__screenShareCalls[0] || null,
        hasStream: Boolean(liveVoice?.shareStream),
        name: liveVoice?.shareName || '',
      };
    })()`);
    check('udostępnianie startuje bez fałszywego pickera', Boolean(share.sharing && share.overlayHidden && share.calls === 1), JSON.stringify(share).slice(0, 240));
    check('systemowy wybór dostaje parametry wideo', share.constraints?.video?.frameRate?.ideal === await evaluate('LIVE_SCREEN_FPS'), JSON.stringify(share.constraints));
    check('strumień ekranu jest aktywny', share.hasStream === true);

    const stoppedShare = await evaluate(`(async () => {
      stopScreenShare({ silent: true });
      await new Promise((resolve) => setTimeout(resolve, 200));
      navigator.mediaDevices.getDisplayMedia = window.__originalGetDisplayMedia;
      return { sharing: Boolean(liveVoice?.sharing), hasStream: Boolean(liveVoice?.shareStream) };
    })()`);
    check('udostępnianie ekranu zatrzymuje się czysto', !stoppedShare.sharing && !stoppedShare.hasStream, JSON.stringify(stoppedShare));

    await evaluate("document.getElementById('miniGamesBtn').click()");
    await waitEval("!!document.querySelector('.mini-hub-tabs')", 8_000, 'mini hub');
    // Katalog gier jest doczytywany leniwie po otwarciu zakładki Mini.
    await waitEval("document.querySelectorAll('.minigame-card').length === 2", 15_000, 'minigames cards');
    const miniHub = await evaluate(`(() => {
      const nav = document.getElementById('miniGamesBtn');
      return {
        navLabel: nav.querySelector('.nav-label')?.textContent.trim(),
        navTitle: nav.title,
        header: document.getElementById('chatName')?.textContent,
        tabs: [...document.querySelectorAll('.mini-hub-tab')].map((btn) => ({
          tab: btn.dataset.miniTab,
          active: btn.classList.contains('active'),
        })),
        gameCards: document.querySelectorAll('.minigame-card').length,
        appCards: document.querySelectorAll('.mini-app-card').length,
      };
    })()`);
    check('zakładka Mini ma wybór gier i aplikacji', miniHub.navLabel === 'Mini' && miniHub.navTitle === 'Mini' && miniHub.header === 'Mini' && miniHub.tabs.length === 2 && miniHub.tabs[0].tab === 'games' && miniHub.tabs[1].tab === 'apps', JSON.stringify(miniHub));
    check('Mini domyślnie pokazuje gry', miniHub.tabs[0].active && miniHub.gameCards === 2 && miniHub.appCards === 0, JSON.stringify(miniHub));

    await evaluate("document.querySelector('.mini-hub-tab[data-mini-tab=\"apps\"]').click()");
    await waitEval("!!document.querySelector('.mini-app-card')", 8_000, 'apps tab');
    const miniApps = await evaluate(`(() => {
      const cards = [...document.querySelectorAll('.mini-app-card')];
      return {
        ids: cards.map((card) => card.dataset.appId),
        names: cards.map((card) => card.querySelector('h3')?.textContent),
        logins: cards.map((card) => card.querySelector('.mini-app-login')?.textContent),
        openLabel: document.querySelector('.mini-app-card[data-app-id="tiktok"] .mini-app-open')?.textContent,
        browserLabel: document.querySelector('.mini-app-card[data-app-id="tiktok"] .mini-app-browser')?.textContent,
        hero: document.querySelector('.mini-apps-hero h2')?.textContent,
      };
    })()`);
    check('Aplikacje pokazują TikTok, YouTube, Twitch, Instagram i Spotify', miniApps.ids.join(',') === 'tiktok,youtube,twitch,instagram,spotify' && miniApps.hero === 'Aplikacje', JSON.stringify(miniApps));
    check('karta aplikacji informuje o logowaniu na swoje konto', miniApps.logins.every((text) => text === 'Zaloguj się na swoje konto') && miniApps.openLabel === 'Otwórz w Chill' && miniApps.browserLabel === 'W przeglądarce', JSON.stringify(miniApps));

    const miniAppClicks = await evaluate(`(async () => {
      const calls = [];
      const boundsCalls = [];
      const closed = [];
      const external = [];
      const originalApp = CHILL.app.openApp;
      const originalBounds = CHILL.app.setAppBounds;
      const originalClose = CHILL.app.closeApp;
      const originalExternal = CHILL.app.openExternal;
      CHILL.app.openApp = (id, bounds) => { calls.push({ id: String(id), bounds }); return Promise.resolve(null); };
      CHILL.app.setAppBounds = (id, bounds) => { boundsCalls.push({ id: String(id), bounds }); return Promise.resolve(null); };
      CHILL.app.closeApp = (id) => { closed.push(String(id)); return Promise.resolve(null); };
      CHILL.app.openExternal = (url) => { external.push(String(url)); };
      const card = document.querySelector('.mini-app-card[data-app-id="tiktok"]');
      card.querySelector('.mini-app-open').click();
      // Śledzenie wymiarów jest planowane przez requestAnimationFrame; w
      // zależności od obciążenia systemu może minąć więcej niż 160 ms.
      const boundsDeadline = performance.now() + 3000;
      while (boundsCalls.length === 0 && performance.now() < boundsDeadline) {
        await new Promise((resolve) => setTimeout(resolve, 50));
      }
      const back = document.getElementById('backBtn');
      const openState = {
        header: document.getElementById('chatName')?.textContent,
        sub: document.getElementById('chatSub')?.textContent,
        backVisible: getComputedStyle(back).display !== 'none',
        backTitle: back.title,
        openClass: document.body.classList.contains('mini-app-open'),
      };
      back.click();
      await new Promise((resolve) => setTimeout(resolve, 120));
      const closedState = {
        header: document.getElementById('chatName')?.textContent,
        backVisible: getComputedStyle(back).display !== 'none',
        openClass: document.body.classList.contains('mini-app-open'),
        tabs: document.querySelectorAll('.mini-hub-tab').length,
      };
      card.querySelector('.mini-app-browser').click();
      await new Promise((resolve) => setTimeout(resolve, 120));
      CHILL.app.openApp = originalApp;
      CHILL.app.setAppBounds = originalBounds;
      CHILL.app.closeApp = originalClose;
      CHILL.app.openExternal = originalExternal;
      return { calls, boundsCalls, closed, external, openState, closedState };
    })()`);
    const requestedBounds = miniAppClicks.calls[0]?.bounds || {};
    check('TikTok otwiera się w miejscu zakładki Mini', miniAppClicks.calls[0]?.id === 'tiktok' && requestedBounds.width > 100 && requestedBounds.height > 100 && requestedBounds.y > 0, JSON.stringify(miniAppClicks.calls[0]));
    check('widok aplikacji pokazuje nazwę i strzałkę powrotu', miniAppClicks.openState.header === 'TikTok' && miniAppClicks.openState.backVisible && /Mini/.test(miniAppClicks.openState.sub) && miniAppClicks.openState.openClass, JSON.stringify(miniAppClicks.openState));
    check('powrót zamyka aplikację i wraca do Mini', miniAppClicks.closed[0] === 'tiktok' && !miniAppClicks.closedState.backVisible && miniAppClicks.closedState.header === 'Mini' && !miniAppClicks.closedState.openClass && miniAppClicks.closedState.tabs === 2, JSON.stringify(miniAppClicks.closedState));
    check('widok aplikacji dostaje aktualne wymiary okna', miniAppClicks.boundsCalls.length > 0 && miniAppClicks.boundsCalls[0].id === 'tiktok', JSON.stringify(miniAppClicks.boundsCalls));
    check('aplikację można też otworzyć w przeglądarce', miniAppClicks.external[0] === 'https://www.tiktok.com/', JSON.stringify(miniAppClicks));

    const nativeEmbed = await evaluate(`(async () => {
      const main = document.getElementById('main');
      const header = main.querySelector('.chat-header');
      const mainRect = main.getBoundingClientRect();
      const headerRect = header.getBoundingClientRect();
      const bounds = {
        x: Math.max(0, Math.round(mainRect.left)),
        y: Math.max(0, Math.round(headerRect.bottom)),
        width: Math.max(1, Math.round(mainRect.width)),
        height: Math.max(1, Math.round(innerHeight - headerRect.bottom)),
      };
      const before = await CHILL.app.appStatus();
      await CHILL.app.openApp('tiktok', bounds);
      await new Promise((resolve) => setTimeout(resolve, 250));
      const during = await CHILL.app.appStatus();
      await CHILL.app.closeApp('tiktok');
      await new Promise((resolve) => setTimeout(resolve, 250));
      const after = await CHILL.app.appStatus();
      return { before, during, after, bounds };
    })()`);
    check('powłoka tworzy osadzony widok aplikacji w głównym oknie', nativeEmbed.before !== 'tiktok' && nativeEmbed.during === 'tiktok' && nativeEmbed.after == null, JSON.stringify(nativeEmbed));

    await evaluate("document.querySelector('.mini-hub-tab[data-mini-tab=\"games\"]').click()");
    await waitEval("!!document.querySelector('.minigame-card')", 8_000, 'games tab again');
    check('powrót do Mini Gierek zachowuje katalog gier', await evaluate("document.querySelectorAll('.minigame-card').length === 2"));

    await sleep(400);
    check('brak wyjątków JavaScript w aplikacji', exceptions.length === 0, exceptions.slice(0, 3).join(' | '));
    const seriousConsole = consoleErrors.filter((text) => !/Failed to load resource|net::ERR/i.test(text));
    check('brak błędów konsoli w aplikacji', seriousConsole.length === 0, seriousConsole.slice(0, 3).join(' | '));

    alice.close();
  } catch (error) {
    failed += 1;
    failures.push('wyjątek');
    console.error(`FAIL wyjątek — ${error.stack || error.message}`);
    console.error(appLog.slice(-3000));
  } finally {
    if (cdp) cdp.close();
    killTree(appProcess);
    await sleep(600);
    console.log(`\nWynik: ${passed}/${passed + failed}${failed ? `, błędy: ${failures.join(', ')}` : ''}`);
    process.exit(failed ? 1 : 0);
  }
})();
