'use strict';

// Sprawdza tryb Chill Online: nowe instalacje łączą się z publiczną stroną,
// stare zachowują lokalne konta, a przełączanie jest dostępne z aplikacji.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.join(__dirname, '..');
const read = (...parts) => fs.readFileSync(path.join(root, ...parts), 'utf8');

const mode = read('rust', 'chill-desktop', 'src', 'mode.rs');
const main = read('rust', 'chill-desktop', 'src', 'main.rs');
const commands = read('rust', 'chill-desktop', 'src', 'commands.rs');
const build = read('rust', 'chill-desktop', 'build.rs');
const capabilities = JSON.parse(read('rust', 'chill-desktop', 'capabilities', 'default.json'));
const bridge = read('tauri-desktop.js');
const renderer = read('renderer.js');
const html = read('index.html');
const css = read('style.css');
const workflow = read('.github', 'workflows', 'release-build.yml');

test('Rust rozpoznaje tryb lokalny i online oraz domyślnie wybiera publiczny serwer', () => {
  assert.match(mode, /pub enum ConnectionMode \{\s*Local,\s*Online,?\s*\}/);
  assert.match(mode, /pub const DEFAULT_REMOTE_URL: &str = "https:\/\/chill-pl\.alwaysdata\.net";/);
  assert.match(mode, /"local" => Some\(Self::Local\)/);
  assert.match(mode, /"online" => Some\(Self::Online\)/);
  assert.match(mode, /CHILL_CONNECTION_MODE/);
  assert.match(mode, /CHILL_REMOTE_URL/);
});

test('istniejące konta zostają lokalnie, a nowa instalacja startuje w Chill Online', () => {
  const current = mode.slice(mode.indexOf('pub fn current()'), mode.indexOf('fn read_config'));
  assert.match(current, /if let Some\(mode\) = read_config\(&config_path\(\)\) \{\s*return mode;/);
  assert.match(current, /accounts\.json/);
  assert.match(current, /servers\.json/);
  assert.match(current, /ConnectionMode::Local\s*\} else \{\s*ConnectionMode::Online/);
});

test('tryb online otwiera zdalną stronę, a lokalny nadal uruchamia wbudowany serwer', () => {
  assert.match(main, /mod mode;/);
  assert.match(main, /if mode::current\(\) == mode::ConnectionMode::Online \{/);
  assert.match(main, /let url = mode::remote_url\(\);/);
  assert.match(main, /server::create_window\(app\.handle\(\), &url\)/);
  assert.match(main, /server::start\(app\.handle\(\)\.clone\(\)\)\?;/);
});

test('menu tray i IPC pozwalają przełączyć tryb i zrestartować aplikację', () => {
  assert.match(main, /"switch-mode"/);
  assert.match(main, /mode::save\(target\)\.is_ok\(\)/);
  assert.match(main, /app\.request_restart\(\)/);
  assert.match(main, /commands::chill_connection_mode/);
  assert.match(main, /commands::chill_set_connection_mode/);

  assert.match(commands, /pub fn chill_connection_mode\(\) -> String \{\s*crate::mode::current\(\)\.as_str\(\)\.to_string\(\)/);
  assert.match(commands, /pub fn chill_set_connection_mode\(app: AppHandle, mode: String\) -> Result<\(\), String>/);
  assert.match(commands, /crate::mode::save\(target\)\?;/);

  assert.match(build, /"chill_connection_mode"/);
  assert.match(build, /"chill_set_connection_mode"/);
});

test('most Tauri wystawia metody trybu połączenia', () => {
  assert.match(bridge, /app\.app\.connectionMode = \(\) => call\('chill_connection_mode'\);/);
  assert.match(
    bridge,
    /app\.app\.setConnectionMode = \(mode\) => call\('chill_set_connection_mode', \{ mode: String\(mode\) \}\);/,
  );
});

test('zdalny origin ma dostęp do IPC, a lokalny nadal działa', () => {
  const urls = capabilities.remote?.urls || [];
  assert.ok(urls.includes('http://127.0.0.1:*'), 'brak lokalnego originu');
  assert.ok(urls.includes('https://chill-pl.alwaysdata.net'), 'brak publicznego originu');
  assert.ok(urls.includes('https://chill-pl.alwaysdata.net/*'), 'brak ścieżek publicznego originu');

  const permissions = capabilities.permissions || [];
  for (const permission of [
    'allow-chill-version',
    'allow-chill-connection-mode',
    'allow-chill-set-connection-mode',
  ]) {
    assert.ok(permissions.includes(permission), `brak uprawnienia ${permission}`);
  }
});

test('interfejs pokazuje przełącznik trybu i pierwszorazowe zaproszenie', () => {
  assert.match(html, /id="connectionModeBlock"/);
  assert.match(html, /id="connectionModeBtn"/);
  assert.match(html, /id="connectionModeOverlay"/);
  assert.match(html, /id="connectionModeOnlineBtn"/);
  assert.match(html, /id="closeConnectionMode"/);
  assert.match(css, /\.connection-card/);

  assert.match(renderer, /async function switchConnectionMode\(target, \{ confirm = true \} = \{\}\)/);
  assert.match(renderer, /async function loadConnectionMode\(\)/);
  assert.match(renderer, /async function maybeShowLocalModePrompt\(\)/);
  assert.match(renderer, /\$\('connectionModeBtn'\)\?\.addEventListener\('click'/);
  assert.match(renderer, /\$\('connectionModeOnlineBtn'\)\?\.addEventListener\('click'/);
  assert.match(renderer, /void loadConnectionMode\(\);/);
});

test('ekran logowania pozwala wrócić do trybu lokalnego i poprawnie opisuje tryb online', () => {
  assert.match(html, /id="authConnectionModeBtn"/);
  assert.match(html, /id="authConnectionModeNote"/);
  assert.match(html, /id="showcaseFoot"/);
  assert.match(css, /\.auth-mode-link/);
  assert.match(css, /\.auth-mode-note/);

  assert.match(renderer, /let authConnectionMode = '';/);
  assert.match(renderer, /async function refreshAuthConnectionMode\(\)/);
  assert.match(renderer, /await refreshAuthConnectionMode\(\);/);
  assert.match(renderer, /authConnectionMode === 'online'/);
  assert.match(renderer, /\$\('authConnectionModeBtn'\)\?\.addEventListener\('click'/);
  assert.match(renderer, /void switchConnectionMode\('local'\);/);
});

test('adres zaproszeń w trybie online wskazuje host bieżącej strony', () => {
  const address = renderer.slice(
    renderer.indexOf('function localChatAddress()'),
    renderer.indexOf('const $ = (id)'),
  );
  assert.match(address, /if \(location\.host\) return location\.host;/);
  assert.doesNotMatch(address, /if \(CHILL\.web && location\.host\)/);
});

test('workflow wydania uruchamia test trybu połączenia', () => {
  assert.match(workflow, /test\/connection-mode\.test\.js/);
});
