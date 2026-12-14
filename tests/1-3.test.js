'use strict';

const assert = require('node:assert/strict');
const { existsSync, readFileSync } = require('node:fs');
const { join } = require('node:path');
const { test } = require('node:test');
const vm = require('node:vm');

const key = 'setlisttempo.v1';
const prefKey = 'setlisttempo.preferences.v1';
const fixture = {
  songs: [
    { id: '__proto__', title: '<b>Literal</b>', artist: '', bpm: 111, beats: 4, notes: 'A & B', created: 0 },
    { id: 'constructor', title: '<b>Literal</b>', artist: '', bpm: 96, beats: 3, notes: '', created: 12 }
  ],
  playlists: [{ id: 'toString', name: 'Ensayo', songIds: ['__proto__', 'constructor', '__proto__'] }],
  bpm: 108, beats: 4, sound: true
};
const backup = { app: 'setlist-tempo', version: 1, songs: fixture.songs, playlists: fixture.playlists };
const plain = value => JSON.parse(JSON.stringify(value));

function loadCore(entries = {}) {
  const values = new Map(Object.entries(entries));
  const writes = [];
  const failures = {};
  const io = {
    getItem(k) {
      if (failures.read) throw new DOMException('Injected', 'SecurityError');
      return values.has(k) ? values.get(k) : null;
    },
    setItem(k, value) {
      if (failures.write) throw new DOMException('Injected', failures.write);
      writes.push(k);
      values.set(k, value);
    }
  };
  const window = { localStorage: io };
  for (const file of ['data', 'preferences']) {
    const path = join(__dirname, '../www/core', file + '.js');
    if (existsSync(path)) vm.runInNewContext(readFileSync(path, 'utf8'), { window });
  }
  return { window, values, writes, failures };
}

test('v1 histórico conserva campos, IDs, apariciones y orden sin escribir al abrir', () => {
  const env = loadCore({ [key]: JSON.stringify(fixture) });
  const data = env.window.SetlistData;
  assert.ok(data, 'falta el repositorio clásico de datos');
  const repo = data.createRepository();
  assert.deepEqual(plain(repo.read().value), fixture);
  assert.deepEqual(JSON.parse(data.exportBackup(repo.read().value)), backup);
  assert.deepEqual(env.writes, []);
  const restored = data.importPreview(JSON.stringify(backup), data.createRepository(() => ({ getItem: () => null })).read().value);
  assert.deepEqual(plain(restored.candidate.songs), fixture.songs);
  assert.deepEqual(plain(restored.candidate.playlists), fixture.playlists);
});

test('reimportar es aditivo, informa conflictos y poda solo después de unir', () => {
  const env = loadCore();
  const data = env.window.SetlistData;
  assert.ok(data, 'falta la previsualización de respaldo');
  const old = { ...fixture, songs: [fixture.songs[0]] };
  const input = { songs: [{ ...fixture.songs[0], title: 'Conflicto' }, fixture.songs[1]],
    playlists: [{ id: 'otra', name: 'Ensayo', songIds: ['__proto__', 'missing', 'constructor', '__proto__'],
      appearance: { color: 'a1b2c3', icon: 'guitar', unused: true } }] };
  const preview = data.importPreview(JSON.stringify(input), old);
  assert.equal(preview.conflicts, 1);
  assert.equal(preview.pruned, 1);
  assert.deepEqual(plain(preview.candidate.songs), fixture.songs);
  assert.deepEqual(plain(preview.candidate.playlists[1]), {
    id: 'otra', name: 'Ensayo', songIds: ['__proto__', 'constructor', '__proto__'],
    appearance: { color: '#A1B2C3', icon: 'guitar' }
  });
  const again = data.importPreview(data.exportBackup(preview.candidate), preview.candidate);
  assert.equal(again.added, 0);
  assert.equal(again.conflicts, 0);
  assert.deepEqual(plain(again.candidate), plain(preview.candidate));
  assert.equal(data.importPreview(JSON.stringify({ ...backup, version: 2 }), old).reason, 'unsupported');
});

test('corrupto, futuro y ambigüedad se conservan byte por byte', () => {
  for (const raw of ['{', '', '[]', JSON.stringify({ ...fixture, version: 2 }),
    JSON.stringify({ ...fixture, songs: [fixture.songs[0], fixture.songs[0]] })]) {
    const env = loadCore({ [key]: raw });
    assert.ok(env.window.SetlistData, 'falta el bloqueo de escrituras');
    const repo = env.window.SetlistData.createRepository();
    assert.equal(repo.read().status, 'invalid');
    assert.equal(repo.read().raw, raw);
    assert.equal(repo.commit(fixture).ok, false);
    assert.equal(env.values.get(key), raw);
    assert.deepEqual(env.writes, []);
  }
});

test('cuota y permisos dejan datos originales y permiten reintentar; conflicto conserva la otra edición', () => {
  const raw = JSON.stringify(fixture);
  const env = loadCore({ [key]: raw });
  assert.ok(env.window.SetlistData, 'falta el commit del repositorio');
  const repo = env.window.SetlistData.createRepository();
  const next = { ...repo.read().value, bpm: 123 };
  for (const [failure, reason] of [['QuotaExceededError', 'quota'], ['SecurityError', 'unavailable']]) {
    env.failures.write = failure;
    assert.equal(repo.commit(next).reason, reason);
    assert.equal(env.values.get(key), raw);
  }
  delete env.failures.write;
  assert.equal(repo.commit(next).ok, true);
  assert.deepEqual(env.writes, [key]);
  const other = JSON.stringify({ ...fixture, bpm: 99 });
  env.values.set(key, other);
  assert.equal(repo.commit(next).reason, 'conflict');
  assert.equal(env.values.get(key), other);
  env.failures.read = true;
  assert.equal(env.window.SetlistData.createRepository().read().status, 'unavailable');
});

test('preferencias independientes validan perfiles, once categorías y patrones por compás', () => {
  const env = loadCore();
  assert.ok(env.window.SetlistPreferences, 'falta la autoridad independiente de preferencias');
  const prefs = env.window.SetlistPreferences.create();
  const defaults = plain(prefs.get());
  assert.deepEqual(defaults, { version: 1, startTab: 'metro', click: 'classic', volume: 100, accents: {},
    songChange: 'continue', background: false, haptics: true,
    motion: { profile: 'light', custom: { screens: true, indicator: false, detail: true, stagger: false,
      reorder: false, sheets: true, digits: false, micro: true, visualizer: false, stage: true, logo: false } },
    glass: false, stageLock: false, screen: 'playing' });
  const seen = [];
  const unsubscribe = prefs.subscribe((value, revision) => seen.push([value.motion.profile, revision]));
  const custom = Object.fromEntries(Object.entries(defaults.motion.custom).map(([name, enabled]) => [name, !enabled]));
  for (const profile of ['full', 'reduced', 'custom']) assert.equal(prefs.patch({ motion: { profile, custom } }).ok, true);
  assert.equal(prefs.patch({ startTab: 'playlists', click: 'soft', volume: 0, songChange: 'stop',
    background: true, haptics: false, glass: true, stageLock: true, screen: 'off', accents: { 4: '1010' } }).ok, true);
  assert.equal(prefs.patch({ accents: { 3: '000' } }).ok, true);
  const reloaded = env.window.SetlistPreferences.create().get();
  assert.deepEqual(plain(reloaded), {
    version: 1, startTab: 'playlists', click: 'soft', volume: 0, accents: { 4: '1010', 3: '000' },
    songChange: 'stop', background: true, haptics: false, motion: { profile: 'custom', custom },
    glass: true, stageLock: true, screen: 'off'
  });
  unsubscribe();
  assert.equal(prefs.restoreMotion().ok, true);
  assert.deepEqual(plain(prefs.get().motion), defaults.motion);
  assert.deepEqual(seen, [['full', 1], ['reduced', 2], ['custom', 3], ['custom', 4], ['custom', 5]]);
  assert.equal(env.values.has(key), false);
});

test('preferencias futuras, corruptas o no disponibles quedan protegidas', () => {
  for (const raw of ['{"version":2,"volume":10}', '{']) {
    const env = loadCore({ [prefKey]: raw });
    assert.ok(env.window.SetlistPreferences, 'falta la protección de preferencias');
    assert.equal(env.window.SetlistPreferences.create().patch({ volume: 25 }).ok, false);
    assert.equal(env.values.get(prefKey), raw);
  }
  const env = loadCore();
  const unsupported = env.window.SetlistPreferences.create(() => undefined);
  assert.equal(unsupported.get().startTab, 'metro');
  assert.equal(unsupported.patch({ startTab: 'library' }).reason, 'unavailable');
  const prefs = env.window.SetlistPreferences.create();
  env.failures.write = 'QuotaExceededError';
  assert.equal(prefs.patch({ background: true }).ok, false);
  assert.equal(prefs.get().background, false);
  delete env.failures.write;
  assert.equal(prefs.patch({ background: true }).ok, true);
  env.failures.write = 'SecurityError';
  assert.equal(prefs.patch({ background: false }).ok, false);
  assert.equal(prefs.get().background, false);
  assert.equal(JSON.parse(env.values.get(prefKey)).background, true);
});

test('preferencias parciales y erróneas se validan campo a campo sin tocar el original', () => {
  const raw = JSON.stringify({
    startTab: 'library', click: '<svg>', volume: -1, accents: { 3: '01', 4: '1010', 12: '000000000000', 13: '0' },
    background: 'yes', haptics: 0, songChange: 'unknown', glass: true, stageLock: null, screen: 'off',
    motion: { profile: 'broken', custom: { screens: false, logo: true, detail: 0, unknown: true } },
    playing: true
  });
  const env = loadCore({ [prefKey]: raw });
  const value = plain(env.window.SetlistPreferences.create().get());
  assert.deepEqual(value, {
    version: 1, startTab: 'library', click: 'classic', volume: 100, accents: { 4: '1010', 12: '000000000000' },
    background: false, haptics: true, songChange: 'continue', glass: true, stageLock: false, screen: 'off',
    motion: { profile: 'light', custom: { screens: false, indicator: false, detail: true, stagger: false,
      reorder: false, sheets: true, digits: false, micro: true, visualizer: false, stage: true, logo: true } }
  });
  assert.equal(env.values.get(prefKey), raw);
  assert.deepEqual(env.writes, []);
});

test('el lector v1 anterior ignora la apariencia y conserva piezas y orden', () => {
  const env = loadCore();
  const data = env.window.SetlistData;
  const enriched = { ...backup, playlists: [{ ...fixture.playlists[0], appearance: { color: '#ABCDEF', icon: 'drum' } }] };
  const current = data.createRepository().read().value;
  const preview = data.importPreview(JSON.stringify(enriched), current);
  const serialized = data.exportBackup(preview.candidate);
  function readOldBackup(raw) {
    const { songs, playlists } = JSON.parse(raw);
    return { songs, playlists: playlists.map(({ id, name, songIds }) => ({ id, name, songIds })) };
  }
  assert.deepEqual(JSON.parse(serialized), enriched);
  assert.deepEqual(readOldBackup(serialized), { songs: fixture.songs, playlists: fixture.playlists });
});

test('el patrón de acentos por omisión conserva el primer pulso y no borra otros compases', () => {
  const prefs = loadCore().window.SetlistPreferences.create();
  assert.equal(prefs.getAccentPattern(4), '1000');
  prefs.patch({ accents: { 4: '0000', 3: '010' } });
  assert.equal(prefs.getAccentPattern(4), '0000');
  assert.equal(prefs.getAccentPattern(3), '010');
  prefs.patch({ accents: { 3: 'inválido' } });
  assert.equal(prefs.getAccentPattern(3), '100');
  assert.equal(prefs.getAccentPattern(4), '0000');
});

test('una solicitud igual al caché restaura el volumen real y conserva el resto de la edición externa', () => {
  const env = loadCore();
  const a = env.window.SetlistPreferences.create();
  const b = env.window.SetlistPreferences.create();
  assert.equal(b.patch({ volume: 55, glass: true }).ok, true);
  assert.equal(a.patch({ volume: 100 }).ok, true);
  assert.equal(JSON.parse(env.values.get(prefKey)).volume, 100);
  assert.equal(a.get().glass, true);
});

test('el repositorio reintenta con una base conocida y no sobrescribe datos que nunca leyó', () => {
  const raw = JSON.stringify(fixture);
  const env = loadCore({ [key]: raw });
  const repo = env.window.SetlistData.createRepository();
  const next = { ...repo.read().value, bpm: 123 };
  env.failures.read = true;
  assert.equal(repo.read().status, 'unavailable');
  const unopened = env.window.SetlistData.createRepository();
  assert.equal(unopened.read().status, 'unavailable');
  delete env.failures.read;
  assert.equal(unopened.commit(next).reason, 'conflict');
  assert.equal(env.values.get(key), raw);
  assert.equal(repo.commit(next).ok, true);
  assert.equal(unopened.read().value.bpm, 123);
  assert.equal(unopened.commit({ ...next, bpm: 124 }).ok, true);
});

test('una primera lectura fallida permite escribir al confirmar que la clave está vacía', () => {
  const env = loadCore();
  const repo = env.window.SetlistData.createRepository();
  env.failures.read = true;
  const { status, value } = repo.read();
  assert.equal(status, 'unavailable');
  delete env.failures.read;
  assert.equal(repo.commit({ ...value, bpm: 130 }).ok, true);
  assert.equal(JSON.parse(env.values.get(key)).bpm, 130);
});

test('los campos anidados de preferencias requieren objetos y las entradas inválidas quedan aisladas', () => {
  const env = loadCore({ [prefKey]: '{"version":1,"accents":"010","motion":{"custom":[]}}' });
  const prefs = env.window.SetlistPreferences.create();
  assert.deepEqual(plain(prefs.get().accents), {});
  assert.equal(prefs.patch({ accents: { 3: '101' }, motion: { custom: { logo: true } } }).ok, true);
  const saved = env.values.get(prefKey);
  assert.equal(prefs.patch({ accents: ['0', '1', '0'], motion: [{ custom: false }] }).ok, true);
  assert.equal(prefs.getAccentPattern(3), '101');
  assert.equal(prefs.get().motion.custom.logo, true);
  assert.equal(env.values.get(prefKey), saved);
});

test('una desactivación pendiente de segundo plano se conserva al combinar preferencias externas', () => {
  const env = loadCore({ [prefKey]: '{"version":1,"background":true}' });
  const a = env.window.SetlistPreferences.create();
  const b = env.window.SetlistPreferences.create();
  env.failures.write = 'QuotaExceededError';
  assert.equal(a.patch({ background: false }).ok, false);
  assert.equal(a.get().background, false);
  delete env.failures.write;
  assert.equal(b.patch({ volume: 55 }).ok, true);
  assert.equal(a.patch({ glass: true }).ok, true);
  const saved = JSON.parse(env.values.get(prefKey));
  assert.equal(saved.volume, 55);
  assert.equal(saved.background, false);
  assert.equal(saved.glass, true);
});
