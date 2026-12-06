'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.join(__dirname, '..');
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const css = fs.readFileSync(path.join(root, 'style.css'), 'utf8');
const renderer = fs.readFileSync(path.join(root, 'renderer.js'), 'utf8');
const model = fs.readFileSync(path.join(root, 'rust', 'chill-server', 'src', 'model.rs'), 'utf8');
const bridge = fs.readFileSync(path.join(root, 'rust', 'chill-server', 'src', 'bridge.rs'), 'utf8');
const ws = fs.readFileSync(path.join(root, 'rust', 'chill-server', 'src', 'ws.rs'), 'utf8');
const state = fs.readFileSync(path.join(root, 'rust', 'chill-server', 'src', 'state.rs'), 'utf8');

test('profil ma zakladki Tablica, Aktywnosc i Lista zyczen', () => {
  assert.match(html, /data-profile-tab="board"/);
  assert.match(html, /data-profile-tab="activity"/);
  assert.match(html, /data-profile-tab="wishlist"/);
  assert.match(html, /id="userProfileWishlist"/);
  assert.match(html, /id="userProfileConnections"/);
  assert.match(html, /id="userProfileRecent"/);
});

test('wlasny profil ma te same zakladki i widgety', () => {
  assert.match(html, /data-popout-tab="board"/);
  assert.match(html, /data-popout-tab="activity"/);
  assert.match(html, /data-popout-tab="wishlist"/);
  assert.match(html, /id="profilePopoutFavorite"/);
  assert.match(html, /id="profilePopoutConnectionList"/);
  assert.match(html, /id="profilePopoutWishlist"/);
});

test('edytor profilu oferuje tabliczke, ramke, dekoracje i styl nazwy', () => {
  for (const id of ['profileNameplate', 'profileFrame', 'profileDecoration', 'profileNameStyle']) {
    assert.match(html, new RegExp(`id="${id}"`));
  }
  assert.match(html, /id="profileFavoriteGame"/);
  assert.match(html, /id="wishlistEditorList"/);
  assert.match(html, /id="connectionEditorList"/);
  assert.match(css, /\[data-nameplate="aurora"\]/);
  assert.match(css, /\.profile-avatar\[data-frame="neon"\]/);
  assert.match(css, /\.profile-decoration/);
  assert.match(css, /\[data-name-style="serif"\]/);
});

test('nowe etykiety profilu mają tłumaczenia angielskie', () => {
  for (const [pl, en] of [
    ['Tablica', 'Board'],
    ['Aktywność', 'Activity'],
    ['Lista życzeń', 'Wishlist'],
    ['Ostatnio grane', 'Recently played'],
    ['Ulubiona gra', 'Favorite game'],
    ['Połączone konta', 'Connected accounts'],
    ['Domyślny', 'Default'],
    ['Dodaj do listy', 'Add to wishlist'],
    ['Dodaj konto', 'Add account'],
  ]) {
    assert.match(renderer, new RegExp(`'${pl}': '${en}'`), `brak tłumaczenia: ${pl}`);
  }
});

test('klient sanityzuje nowe pola profilu', () => {
  assert.match(renderer, /const PROFILE_NAMEPLATE_IDS/);
  assert.match(renderer, /recentGames: myRecentGames/);
  assert.match(renderer, /function renderWishlistEditor/);
  assert.match(renderer, /function renderConnectionEditor/);
  assert.match(css, /\.game-editor-add input,/);
  assert.match(css, /\.connection-editor-add input,/);
  assert.match(renderer, /const PROFILE_DECORATION_IDS/);
  assert.match(renderer, /const PROFILE_FRAME_IDS/);
  assert.match(renderer, /const PROFILE_NAME_STYLE_IDS/);
  assert.match(renderer, /function safeProfileConnections/);
  assert.match(renderer, /function normalizeWishlist/);
  assert.match(renderer, /function applyProfileLook/);
  assert.match(renderer, /nameplate: myNameplate/);
  assert.match(renderer, /recentGames: myRecentGames/);
});

test('domyslne konto nie powiela etykiety platformy', () => {
  assert.match(renderer, /const sublabel = custom \?/);
  assert.match(renderer, /<strong>\$\{esc\(label\)\}<\/strong>\$\{sublabel\}/);
});

test('lista zyczen w popoucie zawija sie zamiast przycinac', () => {
  assert.match(css, /\.profile-wishlist \.profile-popout-games \{[^}]*flex-wrap: wrap/s);
  assert.match(css, /\.profile-wishlist \.profile-popout-games \{[^}]*overflow-x: visible/s);
});

test('tytuly gier nie zawieraja znakow kontrolnych', () => {
  assert.match(renderer, /function cleanProfileText/);
  assert.match(renderer, /cleanProfileText\(item\?\.title, 40\)/);
  assert.match(renderer, /cleanProfileText\(game\?\.title, 40\)/);
  assert.match(model, /fn sanitize_profile_title/);
  assert.match(model, /sanitize_profile_title\(&title\)/);
  assert.match(ws, /map\(sanitize_profile_title\)/);
});

test('adresy kont odrzucaja znaki kontrolne', () => {
  assert.ok(renderer.includes("[^\\s<>\"'\\u0000-\\u001f\\u007f]{4,200}"));
  assert.ok(model.includes("[^\\s<>\"'\\u{0000}-\\u{001f}\\u{007f}]"));
});

test('puste komunikaty profilu sa ustawiane dynamicznie', () => {
  assert.match(renderer, /\$\('profilePopoutWishlistEmpty'\)\.textContent = wishlist\.length === 0/);
  assert.match(renderer, /\$\('userProfileWishlistEmpty'\)\.textContent = wishlist\.length === 0/);
  assert.match(renderer, /if \(!\$\('profilePopout'\)\.hidden\) renderProfilePopout\(\);/);
  assert.doesNotMatch(html, /data-i18n="Lista życzeń jest pusta\."/);
  assert.doesNotMatch(html, /data-i18n="Brak gier w kolekcji\."/);
});

test('serwer zapisuje nowe pola i propaguje je do czlonkow', () => {
  for (const field of ['nameplate', 'decoration', 'frame', 'name_style', 'favorite_game', 'wishlist', 'connections', 'recent_games']) {
    assert.match(model, new RegExp(`pub ${field}:`));
  }
  assert.match(model, /pub fn sanitize_profile_style/);
  assert.match(model, /pub fn sanitize_connections/);
  assert.match(model, /pub fn sanitize_recent_games/);
  assert.match(model, /PROFILE_CONNECTIONS_LIMIT/);
  assert.match(model, /PROFILE_RECENT_GAMES_LIMIT/);
  assert.match(bridge, /user\.favorite_game = favorite_game\.clone\(\)/);
  assert.match(ws, /member\.favorite_game = sanitize_favorite_game\(value\)/);
  assert.match(ws, /user\.recent_games/);
  assert.match(state, /"recentGames": sanitize_recent_games/);
  assert.match(state, /"nameplate": sanitize_profile_style/);
});
