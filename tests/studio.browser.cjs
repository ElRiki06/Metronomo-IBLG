'use strict';

const assert = require('node:assert/strict');
const { createServer } = require('node:http');
const { mkdir, readFile } = require('node:fs/promises');
const path = require('node:path');
const { test, before, after } = require('node:test');
const playwright = require(process.env.SETLIST_PLAYWRIGHT || 'playwright');

const root = path.resolve(__dirname, '../www');
const evidence = path.resolve(__dirname, '../docs/studio-edition/evidence/1.2');
const engine = process.env.SETLIST_ENGINE || 'chromium';
const mime = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.woff2': 'font/woff2',
  '.wasm': 'application/wasm'
};
const viewportSet = [
  { width: 320, height: 568 },
  { width: 360, height: 740 },
  { width: 390, height: 844 },
  { width: 568, height: 320 },
  { width: 599, height: 900 },
  { width: 600, height: 900 },
  { width: 839, height: 900 },
  { width: 840, height: 900 },
  { width: 768, height: 1024 },
  { width: 1024, height: 768 },
  { width: 1440, height: 900 }
];
const storageKey = 'setlisttempo.v1';
const longTitle = 'Canción de prueba con un título largo de ochenta caracteres para comprobar el ajuste visual'.slice(0, 80);
const sample = {
  songs: [
    { id: 'luz', title: longTitle, artist: 'Grupo de prueba', bpm: 96, beats: 4 },
    { id: 'ruta', title: 'Ruta al sur', artist: 'Mar de Fondo', bpm: 132, beats: 3 },
    { id: 'sombra', title: 'Sombra azul', artist: 'Proyecto Nocturno', bpm: 108, beats: 6 }
  ],
  playlists: [{ id: 'ensayo', name: 'Ensayo de viernes', songIds: ['luz', 'ruta', 'sombra'] }]
};
let browser;
let server;
let origin;

before(async () => {
  server = createServer(async (request, response) => {
    const pathname = decodeURIComponent(new URL(request.url, 'http://localhost').pathname);
    const filename = path.resolve(root, `.${pathname === '/' ? '/index.html' : pathname}`);
    if (filename !== root && !filename.startsWith(root + path.sep)) {
      response.writeHead(403).end();
      return;
    }
    try {
      const requested = path.extname(pathname) ? filename : path.join(root, 'index.html');
      const body = await readFile(requested);
      response.writeHead(200, { 'Content-Type': mime[path.extname(requested)] || 'application/octet-stream' }).end(body);
    } catch {
      response.writeHead(404).end();
    }
  });
  await new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(0, '127.0.0.1', resolve);
  });
  origin = `http://127.0.0.1:${server.address().port}`;
  browser = await playwright[engine].launch(process.env.SETLIST_CHROME ? { channel: 'chrome' } : {});
});

after(async () => {
  await browser?.close();
  if (server?.listening) await new Promise(resolve => server.close(resolve));
});

async function openApp(t, viewport = { width: 390, height: 844 }, blockFonts = false, blockIcons = false, seed = {}) {
  const context = await browser.newContext({ viewport, screen: viewport, deviceScaleFactor: 1,
    serviceWorkers: 'block', hasTouch: !!seed.hasTouch, isMobile: !!seed.hasTouch });
  t.after(() => context.close());
  await context.addInitScript(({ key, raw, prefs, appOrigin }) => {
    if (location.origin !== appOrigin) return;
    if (raw !== null && localStorage.getItem(key) === null) localStorage.setItem(key, raw);
    if (prefs && localStorage.getItem(key.replace('.v1', '.preferences.v1')) === null) {
      localStorage.setItem(key.replace('.v1', '.preferences.v1'), JSON.stringify(prefs));
    }
  }, { key: storageKey, raw: seed.raw === undefined ? JSON.stringify(sample) : seed.raw, prefs: seed.prefs, appOrigin: origin });
  const page = await context.newPage();
  page.setDefaultTimeout(2500);
  const externalRequests = [];
  context.on('request', request => {
    if (new URL(request.url()).origin !== origin) externalRequests.push(request.url());
  });
  await context.route('**/*', route => {
    if (new URL(route.request().url()).origin !== origin) return route.abort();
    if (blockFonts && route.request().url().endsWith('.woff2')) return route.abort();
    if (blockIcons && route.request().url().endsWith('/ui/icons.js')) return route.abort();
    return route.continue();
  });
  const fontResponses = [];
  context.on('response', response => {
    if (response.request().resourceType() === 'font' && response.ok()) {
      fontResponses.push(new URL(response.url()).pathname);
    }
  });
  await page.goto(origin, { waitUntil: 'networkidle' });
  return { page, externalRequests, fontResponses };
}

async function capture(page, name) {
  const phase = process.env.SETLIST_CAPTURE_PHASE;
  if (!phase || !process.env.SETLIST_CAPTURES) return;
  await mkdir(process.env.SETLIST_CAPTURES, { recursive: true });
  await page.screenshot({
    path: path.join(process.env.SETLIST_CAPTURES, `${phase}-${name}-390x844.png`),
    fullPage: true,
    animations: 'disabled'
  });
}

test('3.1 el slider expone y alcanza ambos límites mediante teclado', async t => {
  const { page, externalRequests } = await openApp(t, undefined, false, false, {
    raw: JSON.stringify({ ...sample, bpm: 100 })
  });
  const slider = page.getByRole('slider', { name: 'Tempo' });
  assert.equal(await slider.count(), 1, 'falta el control accesible de tempo');
  await slider.focus();
  assert.equal(await slider.getAttribute('aria-valuenow'), '100');
  await capture(page, `${engine}-dial-foco-100`);
  for (const [key, bpm] of [['Home', 30], ['PageUp', 35], ['ArrowRight', 36], ['End', 300], ['PageUp', 300]]) {
    await slider.press(key);
    assert.equal(await slider.getAttribute('aria-valuetext'), `${bpm} BPM`);
    assert.equal(await page.locator('#bpm-val').textContent(), String(bpm));
    if (key === 'Home' || key === 'End') await capture(page, `${engine}-dial-${bpm}`);
  }
  await page.evaluate(() => window.dispatchEvent(new Event('pagehide')));
  const normal = JSON.parse(await readRaw(page));
  assert.equal(normal.bpm, 300);
  assert.deepEqual(normal.songs.map(song => song.bpm), sample.songs.map(song => song.bpm));
  assert.equal(await page.evaluate(() => SetlistTempo.applyCatalogBpm(142)), true);
  await slider.press('PageUp');
  assert.equal(await slider.getAttribute('aria-valuetext'), '147 BPM');
  await page.evaluate(() => window.dispatchEvent(new Event('pagehide')));
  const saved = JSON.parse(await readRaw(page));
  assert.equal(saved.bpm, 300);
  assert.deepEqual(saved.songs, normal.songs);
  assert.deepEqual(saved.playlists, normal.playlists);
  await page.reload();
  assert.equal(await slider.getAttribute('aria-valuetext'), '300 BPM');
  assert.deepEqual(externalRequests, []);
});

test('3.1 el ratón conserva continuidad, pausa en el centro y cancela al girar la pantalla', async t => {
  const { page } = await openApp(t, undefined, false, false, {
    raw: JSON.stringify({ ...sample, bpm: 100 })
  });
  const dial = page.getByRole('slider', { name: 'Tempo' });
  const box = await dial.boundingBox();
  const x = box.x + box.width / 2;
  const y = box.y + box.height / 2;
  const move = (degrees, fraction = 0.38) => page.mouse.move(
    x + box.width * fraction * Math.cos(degrees * Math.PI / 180),
    y + box.height * fraction * Math.sin(degrees * Math.PI / 180));
  const values = [];
  const record = async () => values.push(Number(await page.locator('#bpm-val').textContent()));
  await move(179);
  await page.mouse.down();
  await record();
  await move(-179);
  await record();
  await move(0, 0);
  await move(0);
  await record();
  await move(9);
  await record();
  await page.evaluate(() => window.dispatchEvent(new Event('orientationchange')));
  await move(90);
  await page.mouse.up();
  await record();
  assert.deepEqual(values, [100, 101, 101, 104, 104]);
  t.diagnostic(`traza angular 179°, −179°, centro y reanclaje, +9°, cancelación: ${values.join(' → ')}`);
});

test('3.1 los cambios externos entre muestras invalidan la fracción anterior del gesto', async t => {
  const { page } = await openApp(t);
  const dial = page.getByRole('slider', { name: 'Tempo' });
  const values = await dial.evaluate(control => {
    const hit = document.getElementById('dial-hit');
    const box = control.getBoundingClientRect();
    const radius = box.width * 0.37;
    const pointer = (type, degrees) => {
      const angle = degrees * Math.PI / 180;
      hit.dispatchEvent(new PointerEvent(type, { bubbles: true, pointerType: 'touch',
        pointerId: 1, isPrimary: true,
        clientX: box.left + box.width / 2 + radius * Math.cos(angle),
        clientY: box.top + box.height / 2 + radius * Math.sin(angle) }));
    };
    const bpm = () => Number(control.getAttribute('aria-valuenow'));
    pointer('pointerdown', 0);
    pointer('pointermove', 1.2);
    const fraction = bpm();
    SetlistTempo.setBpm(140);
    const external = bpm();
    SetlistTempo.setBpm(100);
    pointer('pointermove', 2.4);
    const anchor = bpm();
    pointer('pointermove', 3.6);
    const nextFraction = bpm();
    pointer('pointerup', 4.8);
    return [fraction, external, anchor, nextFraction, bpm()];
  });
  assert.deepEqual(values, [100, 140, 100, 100, 101]);
});

test('3.1 las muestras coalescentes aportan trayectoria y mantienen arco, escala y BPM sincronizados', async t => {
  const { page } = await openApp(t);
  const result = await page.locator('#dial-hit').evaluate(hit => {
    const wheel = document.getElementById('wheel');
    const box = wheel.getBoundingClientRect();
    const point = degrees => ({
      clientX: box.left + box.width * (0.5 + 0.37 * Math.cos(degrees * Math.PI / 180)),
      clientY: box.top + box.height * (0.5 + 0.37 * Math.sin(degrees * Math.PI / 180))
    });
    const pointer = (type, degrees) => new PointerEvent(type, {
      bubbles: true, pointerType: 'touch', pointerId: 1, isPrimary: true, ...point(degrees)
    });
    hit.dispatchEvent(pointer('pointerdown', 0));
    const event = pointer('pointermove', 180);
    Object.defineProperty(event, 'getCoalescedEvents', { value: () => [point(60), point(120), point(180)] });
    hit.dispatchEvent(event);
    hit.dispatchEvent(pointer('pointerup', 180));
    const arc = document.getElementById('dial-arc');
    return {
      bpm: document.getElementById('bpm-val').textContent,
      aria: document.getElementById('tempo-dial').getAttribute('aria-valuetext'),
      scale: document.getElementById('wheel-rot').getAttribute('transform'),
      filled: 1 - parseFloat(arc.style.strokeDashoffset) / arc.getTotalLength()
    };
  });
  assert.equal(result.bpm, '160');
  assert.equal(result.aria, '160 BPM');
  assert.equal(result.scale, 'rotate(480)');
  assert.ok(Math.abs(result.filled - 130 / 270) < 0.001, JSON.stringify(result));
});

test('3.1 el puntero táctil termina por segundo dedo, cancelación y captura perdida', async t => {
  const { page } = await openApp(t);
  const result = await page.evaluate(() => {
    const hit = document.getElementById('dial-hit');
    const bounds = document.getElementById('wheel').getBoundingClientRect();
    const x = bounds.left + bounds.width / 2;
    const y = bounds.top + bounds.height / 2;
    const radius = bounds.width * 0.37;
    const bpm = () => Number(document.getElementById('bpm-val').textContent);
    const send = (type, degrees, id = 1) => {
      const angle = degrees * Math.PI / 180;
      hit.dispatchEvent(new PointerEvent(type, { bubbles: true, cancelable: true,
        pointerType: 'touch', pointerId: id, isPrimary: id === 1,
        clientX: x + radius * Math.cos(angle), clientY: y + radius * Math.sin(angle) }));
    };
    const traces = [];
    for (const interruption of ['pointerdown', 'pointercancel', 'lostpointercapture']) {
      const before = bpm();
      send('pointerdown', 0);
      send('pointermove', 9);
      send(interruption, 9, interruption === 'pointerdown' ? 2 : 1);
      send('pointermove', 90);
      send('pointerup', 180);
      traces.push(bpm() - before);
    }
    send('pointerdown', 0);
    const before = bpm();
    for (let angle = 30; angle <= 330; angle += 30) send('pointermove', angle);
    send('pointerup', 360);
    const turn = bpm() - before;
    SetlistTempo.setBpm(299);
    send('pointerdown', 0);
    send('pointermove', 30);
    const maximum = bpm();
    send('pointerup', 27);
    return { traces, turn, maximum, reversed: bpm(), active: document.querySelector('.tempo-gesture') !== null };
  });
  assert.deepEqual(result, { traces: [3, 3, 3], turn: 120, maximum: 300, reversed: 299, active: false });
});

test('3.1 un arrastre táctil del navegador reserva el anillo y permite desplazar desde el centro',
  { skip: engine !== 'chromium' }, async t => {
    const { page } = await openApp(t, { width: 390, height: 520 }, false, false, { hasTouch: true });
    await page.evaluate(() => {
      window.dialTouchTrace = [];
      for (const type of ['pointerdown', 'pointercancel', 'gotpointercapture', 'pointerup']) {
        window.addEventListener(type, event => {
          window.dialTouchTrace.push([type, event.target.id, event.pointerType, event.isTrusted]);
        });
      }
    });
    const cdp = await page.context().newCDPSession(page);
    const box = await page.locator('#wheel').boundingBox();
    const x = Math.round(box.x + box.width / 2);
    const y = Math.round(box.y + box.height / 2);
    const radius = Math.round(box.width * 0.37);
    const point = (degrees, id = 0) => ({
      x: Math.round(x + radius * Math.cos(degrees * Math.PI / 180)),
      y: Math.round(y + radius * Math.sin(degrees * Math.PI / 180)), id
    });
    const touch = (type, ...touchPoints) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints });
    await touch('touchStart', point(0));
    await touch('touchMove', point(-15));
    await touch('touchMove', point(-30));
    await touch('touchEnd');
    const value = await page.locator('#tempo-dial').getAttribute('aria-valuenow');
    const trace = await page.evaluate(() => window.dialTouchTrace);
    t.diagnostic(JSON.stringify({ value, trace }));
    assert.equal(value, '90');
    assert.ok(trace.some(event => event.join() === 'gotpointercapture,dial-hit,touch,true'));
    assert.ok(trace.some(event => event.join() === 'pointerup,dial-hit,touch,true'));
    assert.equal(await page.locator('#main').evaluate(node => node.scrollTop), 0);

    await touch('touchStart', { x, y, id: 0 });
    for (const offset of [20, 45, 80, 120]) await touch('touchMove', { x, y: y - offset, id: 0 });
    await touch('touchEnd');
    await page.waitForFunction(() => document.getElementById('main').scrollTop > 0);
    assert.equal(await page.locator('#tempo-dial').getAttribute('aria-valuenow'), '90');
  });

test('3.1 el fallback identifica el toque original y mantiene el ajuste por ratón', async t => {
  const { page } = await openApp(t);
  await page.addInitScript(() => { window.PointerEvent = undefined; });
  await page.reload();
  const hit = page.locator('#dial-hit');
  const box = await page.locator('#wheel').boundingBox();
  const x = box.x + box.width / 2;
  const y = box.y + box.height / 2;
  const radius = box.width * 0.36;
  const move = angle => page.mouse.move(x + radius * Math.cos(angle), y + radius * Math.sin(angle));
  await move(0);
  await page.mouse.down();
  await move(Math.PI / 10);
  await page.mouse.up();
  assert.equal(await page.locator('#bpm-val').textContent(), '106');
  const values = await hit.evaluate((target, { x, y, radius }) => {
    const bpm = () => Number(document.getElementById('bpm-val').textContent);
    const send = (type, degrees, identifier = 1) => {
      const radians = degrees * Math.PI / 180;
      const point = { identifier, clientX: x + radius * Math.cos(radians), clientY: y + radius * Math.sin(radians) };
      const event = new Event(type, { bubbles: true, cancelable: true });
      Object.defineProperties(event, { changedTouches: { value: [point] }, touches: { value: [point] } });
      return target.dispatchEvent(event);
    };
    const startAllowed = send('touchstart', 0);
    send('touchmove', 90, 2);
    const foreign = bpm();
    send('touchmove', 9);
    send('touchcancel', 9);
    send('touchend', 90);
    return [startAllowed, foreign, bpm()];
  }, { x, y, radius });
  assert.deepEqual(values, [false, 106, 109]);
});

test('3.1 el dial es inmediato en los cuatro perfiles y con reducción del sistema', async t => {
  const { page } = await openApp(t, { width: 320, height: 568 });
  const slider = page.getByRole('slider', { name: 'Tempo' });
  for (const [index, profile] of ['full', 'light', 'reduced', 'custom'].entries()) {
    const state = await slider.evaluate((control, profile) => {
      SetlistTempo.preferences.patch({ motion: { profile } });
      const key = new KeyboardEvent('keydown', { key: 'ArrowUp', cancelable: true });
      control.dispatchEvent(key);
      return [key.defaultPrevented, control.getAttribute('aria-valuetext'),
        document.getElementById('bpm-val').textContent];
    }, profile);
    assert.deepEqual(state, [true, `${101 + index} BPM`, String(101 + index)]);
  }
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await slider.press('ArrowDown');
  assert.equal(await slider.getAttribute('aria-valuetext'), '103 BPM');
  assert.equal(await slider.evaluate(control => getComputedStyle(control).outlineStyle), 'solid');
  await slider.press('Tab');
  assert.equal(await page.locator(':focus').getAttribute('data-step'), '-5');
  await page.keyboard.press('Space');
  assert.equal(await slider.getAttribute('aria-valuetext'), '98 BPM');
});

test('3.1 TAP conserva 120 BPM para 500 ms y descarta intervalos tras una pausa', async t => {
  const { page } = await openApp(t);
  const values = await page.evaluate(() => {
    let now = 100;
    Object.defineProperty(performance, 'now', { value: () => now });
    const tap = document.getElementById('btn-tap');
    const readTempo = () => document.getElementById('tempo-dial').getAttribute('aria-valuenow');
    tap.click();
    const initial = readTempo();
    now += 500;
    tap.click();
    const tempo = readTempo();
    now += 2001;
    tap.click();
    return [initial, tempo, readTempo()];
  });
  assert.deepEqual(values, ['100', '120', '120']);
});

test('3.1 TAP con entrada táctil del navegador registra un solo toque por pulsación', async t => {
  const { page } = await openApp(t, undefined, false, false, { hasTouch: true });
  await page.evaluate(() => {
    window.tapClock = 100;
    window.tapInput = [];
    Object.defineProperty(performance, 'now', { value: () => window.tapClock });
    const button = document.getElementById('btn-tap');
    for (const type of ['touchstart', 'mousedown']) {
      button.addEventListener(type, event => window.tapInput.push([type, event.isTrusted]));
    }
  });
  const button = page.locator('#btn-tap');
  const tempo = page.locator('#tempo-dial');
  await button.tap();
  assert.equal(await tempo.getAttribute('aria-valuenow'), '100');
  await page.evaluate(() => { window.tapClock = 600; });
  await button.tap();
  assert.equal(await tempo.getAttribute('aria-valuenow'), '120');
  assert.deepEqual(await page.evaluate(() => window.tapInput), [['touchstart', true], ['touchstart', true]]);
});

test('3.2 el transporte distingue configuraciones solicitada y aplicada', async t => {
  const { page } = await openApp(t, undefined, false, false, { raw: JSON.stringify({ ...sample, bpm: 30 }) });
  await page.locator('#chk-sound').uncheck();
  await page.evaluate(() => {
    window.metroTestTime = 0;
    window.AudioContext = function () { this.state = 'running'; };
    Object.defineProperty(window.AudioContext.prototype, 'currentTime', {
      get() { return window.metroTestTime; }
    });
    window.AudioContext.prototype.createGain = () => ({ gain: { value: 1 }, connect() {}, disconnect() {} });
  });
  await page.locator('#btn-play').click();
  await page.evaluate(() => { window.metroTestTime = 0.09; });
  await page.locator('#beats .on').waitFor();
  await page.getByRole('slider', { name: 'Tempo' }).press('End');
  await page.getByText('Aplicando configuración').waitFor();
  assert.match(await page.locator('#metro-status').textContent(), /30 BPM/);
  assert.equal(await page.locator('#bpm-val').textContent(), '300');
  await capture(page, `${engine}-metro-configuracion-pendiente`);
  await page.evaluate(() => { window.metroTestTime = 2; });
  await page.getByText('Aplicando configuración').waitFor({ state: 'hidden', timeout: 5000 });
  assert.match(await page.locator('#metro-status').textContent(), /Silenciado/);
  await capture(page, `${engine}-metro-silenciado`);
  await page.locator('#btn-play').click();
  await page.getByText('Detenido', { exact: true }).waitFor();
  assert.match(await page.locator('#metro-status').textContent(), /Detenido/);
});

test('3.2 el metrónomo conserva controles, orden y reflujo en los tamaños de entrega', async t => {
  for (const [width, height, bpm] of [[320, 568, 30], [390, 844, 120], [768, 1024, 300], [844, 390, 100]]) {
    const { page, externalRequests } = await openApp(t, { width, height }, false, false, {
      raw: JSON.stringify({ ...sample, bpm, beats: 12 })
    });
    const slider = page.getByRole('slider', { name: 'Tempo' });
    assert.equal(await slider.getAttribute('aria-valuetext'), `${bpm} BPM`);
    assert.equal(await page.locator('#beats .dot').count(), 12);
    assert.equal(await page.locator('#view-metro').evaluate(view => view.scrollWidth <= view.clientWidth), true);
    assert.equal(await page.locator('#view-metro > :last-child').getAttribute('href'), 'https://flacdownloader.com/');
    if (width === 320) {
      const status = await page.locator('#metro-status').boundingBox();
      const dock = await page.locator('#nav').boundingBox();
      assert.ok(status.y + status.height <= dock.y, 'el estado del metrónomo queda visible sobre la cápsula');
    }
    await slider.focus();
    await page.keyboard.press('Tab');
    assert.equal(await page.locator(':focus').getAttribute('data-step'), '-5');
    await page.locator(':focus').blur();
    if (process.env.SETLIST_METRO_CAPTURES) {
      const directory = process.env.SETLIST_METRO_CAPTURES;
      await mkdir(directory, { recursive: true });
      await page.screenshot({ path: path.join(directory, `${engine}-${width}x${height}-${bpm}.png`), animations: 'disabled' });
      if (bpm === 120 && await page.evaluate(() => !!(window.AudioContext || window.webkitAudioContext))) {
        await page.locator('#btn-play').click();
        await page.locator('#beats .dot.on').waitFor();
        await page.getByText('Reproduciendo', { exact: true }).waitFor();
        await page.screenshot({ path: path.join(directory, `${engine}-${width}x${height}-reproduciendo.png`), animations: 'disabled' });
      }
    }
    assert.deepEqual(externalRequests, []);
  }
});

test('3.2 los controles musicales alcanzan 48 px sin desbordar a 320 px', async t => {
  const { page } = await openApp(t, { width: 320, height: 568 });
  for (const selector of ['.step[data-step="-5"]', '[data-action="edit-bpm"]', '#sel-beats', 'label.switch', '#btn-tap', '#btn-play', '[data-action="open-detect"]', '[data-action="save-tempo"]', '.download-link']) {
    const box = await page.locator(selector).boundingBox();
    assert.ok(box && box.width >= 48 && box.height >= 48, `${selector}: ${box?.width} × ${box?.height}`);
    assert.ok(box.x >= 0 && box.x + box.width <= 320, `${selector} desborda horizontalmente`);
  }
});

test('3.2 revisión · al salir del metrónomo se cancela la cifra saliente', async t => {
  const { page } = await openApp(t, undefined, false, false, { prefs: { motion: { profile: 'full' } } });
  const result = await page.evaluate(() => {
    const ghost = document.getElementById('metro-previous-bpm');
    const effects = [];
    ghost.animate = () => {
      const effect = { cancelled: false, cancel() { this.cancelled = true; } };
      effects.push(effect);
      return effect;
    };
    SetlistTempo.setBpm(101);
    const obsoleteFinish = effects[0].onfinish;
    SetlistTempo.setBpm(102);
    const before = ghost.textContent;
    obsoleteFinish();
    const afterObsolete = ghost.textContent;
    document.querySelector('[data-tab="library"]').click();
    return { before, afterObsolete, afterRoute: ghost.textContent, effects: effects.map(effect => effect.cancelled) };
  });
  assert.deepEqual(result, { before: '101', afterObsolete: '101', afterRoute: '', effects: [true, true] });
});

test('3.2 revisión · perfil reducido y ausencia de Web Animations conservan la cifra inmediata', async t => {
  const { page } = await openApp(t, undefined, false, false, { prefs: { motion: { profile: 'full' } } });
  const result = await page.evaluate(() => {
    const ghost = document.getElementById('metro-previous-bpm');
    let cancelled = 0;
    ghost.animate = () => ({ cancel() { cancelled++; } });
    SetlistTempo.setBpm(150);
    const during = ghost.textContent;
    SetlistTempo.preferences.patch({ motion: { profile: 'reduced' } });
    const afterProfile = ghost.textContent;
    SetlistTempo.preferences.patch({ motion: { profile: 'full' } });
    ghost.animate = undefined;
    SetlistTempo.setBpm(160);
    return { during, afterProfile, afterFallback: ghost.textContent, cancelled,
      aria: document.getElementById('tempo-dial').getAttribute('aria-valuetext') };
  });
  assert.deepEqual(result, { during: '100', afterProfile: '', afterFallback: '', cancelled: 1, aria: '160 BPM' });
});

test('3.2 revisión · el transporte compacto cabe incluso con texto al 200 %', async t => {
  const { page } = await openApp(t, { width: 320, height: 568 });
  const geometry = await page.evaluate(() => {
    const selectors = ['.step', '#btn-tap', '#btn-play', '#sel-beats', 'label.switch', '.detect-entry',
      '[data-action="save-tempo"]', '.download-link'];
    const controls = [...document.querySelectorAll(selectors.map(selector => '#view-metro ' + selector).join(','))];
    const fontSizes = controls.map(control => parseFloat(getComputedStyle(control).fontSize));
    controls.forEach((control, index) => { control.style.fontSize = fontSizes[index] * 2 + 'px'; });
    return controls.map(control => {
      control.scrollIntoView({ block: 'center' });
      const rect = control.getBoundingClientRect();
      const hit = document.elementFromPoint(rect.x + rect.width / 2, rect.y + rect.height / 2);
      return { name: control.id || control.textContent.trim(), box: [rect.x, rect.y, rect.width, rect.height],
        content: [control.scrollWidth, control.clientWidth], hit: hit?.id || hit?.tagName,
        reachable: rect.width >= 48 && rect.height >= 48 && rect.left >= 0 &&
          rect.right <= innerWidth && control.contains(hit) && control.scrollWidth <= control.clientWidth + 1 };
    });
  });
  assert.ok(geometry.every(control => control.reachable), JSON.stringify(geometry));
});

test('3.2 revisión · cada pulso de un compás de un tiempo vuelve a marcar su llegada', async t => {
  const { page } = await openApp(t, undefined, false, false, {
    raw: JSON.stringify({ ...sample, bpm: 300, beats: 1, sound: false }),
    prefs: { motion: { profile: 'reduced' } }
  });
  await page.evaluate(() => {
    window.beatTime = 0;
    window.AudioContext = function () { this.state = 'running'; };
    Object.defineProperty(window.AudioContext.prototype, 'currentTime', { get: () => window.beatTime });
    window.AudioContext.prototype.createGain = () => ({ gain: { value: 1 }, connect() {}, disconnect() {} });
    window.beatMarks = 0;
    const segment = document.querySelector('#beats .dot');
    new MutationObserver(() => {
      if (getComputedStyle(segment).outlineOffset === '2px') window.beatMarks++;
    }).observe(segment, { attributes: true, attributeFilter: ['class'] });
  });
  await page.locator('#btn-play').click();
  await page.evaluate(() => { window.beatTime = 0.09; });
  await page.locator('#beats .dot.on').waitFor();
  await page.waitForTimeout(120);
  await page.evaluate(() => { window.beatTime = 0.2; });
  await page.waitForTimeout(60);
  await page.evaluate(() => { window.beatTime = 0.29; });
  await page.waitForTimeout(80);
  const state = await page.evaluate(() => ({
    marks: window.beatMarks, current: document.querySelectorAll('#beats .dot.on.first').length
  }));
  assert.deepEqual(state, { marks: 2, current: 1 });
  await page.locator('#btn-play').click();
  assert.equal(await page.locator('#beats .dot.on').count(), 0);
});

test('3.2 revisión · los compases de 3, 4 y 12 recorren cada segmento y vuelven al acento', async t => {
  const { page } = await openApp(t, undefined, false, false, {
    raw: JSON.stringify({ ...sample, bpm: 300, sound: false }),
    prefs: { motion: { profile: 'reduced' } }
  });
  await page.evaluate(() => {
    window.reviewClock = 0;
    window.AudioContext = function () { this.state = 'running'; };
    Object.defineProperty(window.AudioContext.prototype, 'currentTime', { get: () => window.reviewClock });
    window.AudioContext.prototype.createGain = () => ({ gain: { value: 1 }, connect() {}, disconnect() {} });
    const setInterval = window.setInterval;
    window.setInterval = (callback, delay, ...args) => {
      if (delay === 25) window.reviewTick = callback;
      return setInterval(callback, delay, ...args);
    };
  });
  const play = page.locator('#btn-play');
  for (const beats of [3, 4, 12]) {
    await page.locator('#sel-beats').selectOption(String(beats));
    await page.evaluate(() => { window.reviewClock = 0; });
    await play.click();
    for (let ordinal = 0; ordinal <= beats; ordinal++) {
      await page.evaluate(ordinal => {
        const at = 0.08 + ordinal * 0.2;
        window.reviewClock = at - 0.04;
        window.reviewTick();
        window.reviewClock = at + 0.01;
      }, ordinal);
      const index = ordinal % beats;
      const segment = page.locator('#beats .dot').nth(index);
      await segment.and(page.locator('.on')).waitFor();
      assert.equal(await page.locator('#beats .dot.on').count(), 1);
      assert.equal(await segment.evaluate(node => node.classList.contains('first')), index === 0);
    }
    await play.click();
    assert.equal(await page.locator('#beats .dot.on').count(), 0);
  }
});

async function measureFonts(page) {
  return page.evaluate(async () => {
    const sample = 'Metrónomo — compás 1234567890 Wmi';
    const family = getComputedStyle(document.body).fontFamily;
    const fallback = family.replace(/^["']?Nunito["']?,\s*/i, '');
    const widths = document.createElement('canvas').getContext('2d');
    const measure = (weight, families) => {
      widths.font = `${weight} 48px ${families}`;
      return widths.measureText(sample).width;
    };
    const faces = [...document.fonts].filter(face => face.family.replace(/["']/g, '') === 'Nunito');
    return Promise.all([500, 700, 800].map(async weight => {
      const face = faces.filter(candidate => candidate.weight === String(weight) && candidate.style === 'normal');
      await document.fonts.load(`${weight} 48px Nunito`, sample).catch(() => {});
      return {
        weight,
        statuses: face.map(candidate => candidate.status),
        actual: measure(weight, family),
        fallback: measure(weight, fallback),
        nunito: measure(weight, 'Nunito, monospace')
      };
    }));
  });
}

async function layout(page) {
  return page.evaluate(() => {
    const selectors = ['#app', '#main', '.view.active', '.now', '.wheel-wrap', '.step-row', '.beats', '.main-actions', '#nav'];
    const result = {};
    for (const selector of selectors) {
      const element = document.querySelector(selector);
      if (!element) continue;
      const rect = element.getBoundingClientRect();
      result[selector] = {
        x: Number(rect.x.toFixed(2)), y: Number(rect.y.toFixed(2)),
        width: Number(rect.width.toFixed(2)), height: Number(rect.height.toFixed(2)),
        scrollWidth: element.scrollWidth, clientWidth: element.clientWidth
      };
    }
    result.viewport = { width: innerWidth, height: innerHeight };
    result.documentScrollWidth = document.documentElement.scrollWidth;
    result.metroTargets = [...document.querySelectorAll('#view-metro button, #sel-beats, #view-metro label.switch, #view-metro .download-link')]
      .filter(element => element.getClientRects().length)
      .map(element => {
        const { x, y, width, height } = element.getBoundingClientRect();
        return { name: element.id || element.textContent.trim(), x, y, width, height };
      });
    result.clippedControls = [...document.querySelectorAll('.view.active button, .view.active select, #nav button')]
      .filter(element => element.getClientRects().length > 0)
      .filter(element => {
        const rect = element.getBoundingClientRect();
        const bounds = element.closest('#main') || document.documentElement;
        const left = bounds.getBoundingClientRect().left + bounds.clientLeft;
        return rect.left < left - 1 || rect.right > left + bounds.clientWidth + 1;
      })
      .map(element => element.id || element.textContent.trim());
    return result;
  });
}

test('captura las pantallas de referencia del estado heredado', async t => {
  const { page } = await openApp(t);
  await page.evaluate(() => document.fonts.ready);
  await capture(page, 'metro');
  await page.locator('[data-tab="playlists"]').click();
  await capture(page, 'playlists-index');
  await page.locator('.pl-card').first().click();
  await capture(page, 'playlists-detail');
  await page.locator('[data-tab="library"]').click();
  await capture(page, 'library');
  assert.equal(await page.locator('#view-library').isVisible(), true);
});

test('el shell renderiza Black & Mint y Nunito local en los tres pesos aprobados', async t => {
  const { page, externalRequests, fontResponses } = await openApp(t);
  for (const result of await measureFonts(page)) {
    assert.deepEqual(result.statuses, ['loaded'], `Nunito ${result.weight}`);
    assert.equal(result.actual, result.nunito, `Nunito ${result.weight} supplies the measured glyphs`);
    assert.notEqual(result.actual, result.fallback, `Nunito ${result.weight} differs from system fallback`);
    assert.ok(fontResponses.includes(`/assets/fonts/nunito-latin-${result.weight}-normal.woff2`));
  }
  const rendered = await page.evaluate(() => ({
    background: getComputedStyle(document.body).backgroundColor,
    actionBackground: getComputedStyle(document.querySelector('#btn-play')).backgroundColor,
    actionText: getComputedStyle(document.querySelector('#btn-play')).color,
    functionalBorder: getComputedStyle(document.querySelector('.step')).borderTopColor
  }));
  assert.equal(rendered.background, 'rgb(5, 6, 6)');
  assert.equal(rendered.actionBackground, 'rgb(80, 227, 178)');
  assert.equal(rendered.actionText, 'rgb(5, 6, 6)');
  assert.equal(rendered.functionalBorder, 'rgb(161, 171, 166)');
  assert.deepEqual(externalRequests, []);
  await page.reload({ waitUntil: 'networkidle' });
  assert.equal(await page.locator('#bpm-val').textContent(), '100');
  assert.deepEqual(externalRequests, []);
});

test('el helper crea iconos Lucide con color heredado y nombre accesible contextual', async t => {
  const { page } = await openApp(t);
  const icons = await page.evaluate(async () => {
    const api = window.SetlistTempoIcons;
    if (!api) return null;
    const decorative = api.create('music');
    const named = api.create('settings', { label: 'Ajustes' });
    const geometryMatches = {};
    for (const name of api.names) {
      const response = await fetch(`assets/icons/lucide-${name}.svg`);
      const source = new DOMParser().parseFromString(await response.text(), 'image/svg+xml').documentElement;
      const generated = api.create(name);
      const geometry = element => Array.from(element.children).map(shape => [
        shape.localName,
        Array.from(shape.attributes).map(attribute => [attribute.name, attribute.value])
          .sort((left, right) => left[0].localeCompare(right[0]))
      ]);
      geometryMatches[name] = JSON.stringify(geometry(source)) === JSON.stringify(geometry(generated));
    }
    return {
      allowed: api.names,
      geometryMatches,
      decorative: decorative && {
        tag: decorative.tagName.toLowerCase(), viewBox: decorative.getAttribute('viewBox'),
        stroke: decorative.getAttribute('stroke'), hidden: decorative.getAttribute('aria-hidden'),
        focusable: decorative.getAttribute('focusable')
      },
      named: named && {
        role: named.getAttribute('role'), label: named.getAttribute('aria-label'),
        hidden: named.getAttribute('aria-hidden')
      },
      rejectsUnknown: api.create('external') === null
    };
  });
  assert.ok(icons, 'classic icon utility is available after page load');
  assert.ok(icons.decorative);
  assert.equal(icons.decorative.tag, 'svg');
  assert.equal(icons.decorative.viewBox, '0 0 24 24');
  assert.equal(icons.decorative.stroke, 'currentColor');
  assert.equal(icons.decorative.hidden, 'true');
  assert.equal(icons.decorative.focusable, 'false');
  assert.deepEqual(icons.named, { role: 'img', label: 'Ajustes', hidden: null });
  assert.equal(icons.rejectsUnknown, true);
  assert.deepEqual(Object.values(icons.geometryMatches), Array(13).fill(true));
  assert.deepEqual(icons.allowed, [
    'drum', 'grip-vertical', 'guitar', 'library', 'list-music', 'mic', 'music',
    'piano', 'play', 'radio', 'settings', 'skip-forward', 'square'
  ]);
});

test('la carga sin fuentes conserva el fallback local del sistema', async t => {
  const { page, externalRequests, fontResponses } = await openApp(t, undefined, true);
  for (const result of await measureFonts(page)) {
    assert.deepEqual(result.statuses, ['error'], `blocked Nunito ${result.weight}`);
    assert.equal(result.actual, result.fallback, `system fallback supplies glyphs at ${result.weight}`);
    assert.ok(result.actual > 0);
  }
  assert.deepEqual(fontResponses, []);
  assert.deepEqual(externalRequests, []);
});

test('la app sigue utilizable si el helper Lucide opcional no carga', async t => {
  const { page, externalRequests } = await openApp(t, undefined, false, true);
  assert.equal(await page.locator('#bpm-val').textContent(), '100');
  assert.equal(await page.locator('#btn-play').isVisible(), true);
  assert.deepEqual(externalRequests, []);
});

test('el foco de teclado queda visible en un control nativo', async t => {
  const { page } = await openApp(t);
  await page.keyboard.press('Tab');
  assert.equal(await page.locator(':focus').getAttribute('role'), 'slider');
  await page.keyboard.press('Tab');
  const focused = await page.evaluate(() => ({
    selector: document.activeElement && document.activeElement.className,
    outline: getComputedStyle(document.activeElement).outlineStyle,
    outlineWidth: getComputedStyle(document.activeElement).outlineWidth,
    outlineColor: getComputedStyle(document.activeElement).outlineColor,
    width: document.activeElement.getBoundingClientRect().width
  }));
  assert.match(String(focused.selector), /step/);
  assert.notEqual(focused.outline, 'none');
  assert.equal(focused.outlineWidth, '3px');
  assert.equal(focused.outlineColor, 'rgb(138, 245, 208)');
  assert.ok(focused.width > 0);
});

test('los pasos del metrónomo siguen siendo legibles mientras se pulsan', async t => {
  const { page } = await openApp(t);
  for (const selector of ['.step:not(.edit)', '.step.edit']) {
    const step = page.locator(selector).first();
    await step.hover();
    await page.mouse.down();
    const [foreground, background] = await step.evaluate(element => {
      const style = getComputedStyle(element);
      return [style.color, style.backgroundColor];
    });
    await capture(page, selector === '.step.edit' ? 'step-edit-pressed' : 'step-pressed');
    await page.mouse.up();
    t.diagnostic(`${selector} pressed: ${contrast(foreground, background).toFixed(2)}:1`);
    assert.ok(contrast(foreground, background) >= 4.5,
      `${selector} pressed: ${contrast(foreground, background).toFixed(2)}:1`);
  }
});

function contrast(first, second) {
  const luminance = color => color.match(/\d+/g).slice(0, 3)
    .map(channel => Number(channel) / 255)
    .map(channel => channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4)
    .reduce((sum, channel, index) => sum + channel * [0.2126, 0.7152, 0.0722][index], 0);
  const levels = [luminance(first), luminance(second)].sort((a, b) => b - a);
  return (levels[0] + 0.05) / (levels[1] + 0.05);
}

test('contraste de transporte, pulsos, estado de navegación, bordes y foco', async t => {
  const { page } = await openApp(t);
  await page.keyboard.press('Tab');
  const pairs = await page.evaluate(() => {
    const element = selector => document.querySelector(selector);
    const style = selector => getComputedStyle(element(selector));
    const color = (selector, property) => style(selector)[property];
    const canvas = color('body', 'backgroundColor');
    const dot = '#beats .dot:not(.first)';
    const first = '#beats .dot.first';
    const raised = color(dot, 'backgroundColor');
    const nav = color('#nav', 'backgroundColor');
    const play = color('#btn-play', 'backgroundColor');
    const playText = color('#btn-play', 'color');
    // Set only the view states so the palette can be measured without an audio device.
    for (const selector of ['#btn-play', dot, first]) element(selector).classList.add('on');
    element('#btn-tap').classList.add('pulse');
    return [
      ['play text', playText, play, 3],
      ['stop text', color('#btn-play', 'color'), color('#btn-play', 'backgroundColor'), 3],
      ['stop surface', color('#btn-play', 'backgroundColor'), canvas, 3],
      ['tap pulse text', color('#btn-tap', 'color'), color('#btn-tap', 'backgroundColor'), 3],
      ['beat fill', color(dot, 'backgroundColor'), raised, 3],
      ['first beat fill', color(first, 'backgroundColor'), raised, 3],
      ['navigation active text', color('.nav-btn.active', 'color'), nav, 4.5],
      ['navigation default text', color('.nav-btn:not(.active)', 'color'), nav, 4.5],
      ['step functional border', color('.step', 'borderTopColor'), canvas, 3],
      ['select functional border', color('#sel-beats', 'borderTopColor'), canvas, 3],
      ['step focus ring', color(':focus', 'outlineColor'), canvas, 3]
    ];
  });
  for (const [name, foreground, background, minimum] of pairs) {
    const ratio = contrast(foreground, background);
    t.diagnostic(`${name}: ${ratio.toFixed(2)}:1`);
    assert.ok(ratio >= minimum, name);
  }
});

test('Q15 conserva el área musical y verifica la geometría de la cápsula', async t => {
  const { page } = await openApp(t);
  const observed = [];
  for (const viewport of viewportSet) {
    await page.setViewportSize(viewport);
    const view = await layout(page);
    assert.equal(view.documentScrollWidth <= view.viewport.width, true,
      `document does not scroll horizontally at ${JSON.stringify(viewport)}`);
    assert.equal(view['.view.active'].scrollWidth <= view['.view.active'].clientWidth, true,
      `active screen does not scroll horizontally at ${JSON.stringify(viewport)}`);
    assert.ok(view['#main'].scrollWidth <= view['#main'].clientWidth, `main clips at ${viewport.width}px`);
    assert.deepEqual(view.clippedControls, [], `controls clipped at ${viewport.width}px`);
    for (const target of view.metroTargets) {
      assert.ok(target.width >= 48 && target.height >= 48 &&
        target.x >= 0 && target.x + target.width <= viewport.width + 0.1,
      `Q15 at ${viewport.width} × ${viewport.height}: ${JSON.stringify(target)}`);
    }
    observed.push(view);
  }
  {
    let baseline;
    try {
      const baselineFile = engine === 'webkit' && process.platform === 'win32'
        ? 'before-q15-layouts-webkit-win.json'
        : 'before-q15-layouts.json';
      baseline = JSON.parse(await readFile(path.join(evidence, baselineFile), 'utf8'));
    } catch (error) {
      assert.fail(`Q15 baseline must be captured before applying tokens (${error.code})`);
    }
    assert.equal(observed.length, baseline.length);
    const differences = [];
    const repositioned = new Set(['.wheel-wrap', '.step-row', '.beats', '.main-actions']);
    for (let index = 0; index < baseline.length; index++) {
      assert.deepEqual(observed[index].viewport, baseline[index].viewport);
      for (const selector of Object.keys(baseline[index]).filter(key => key.startsWith('#') || key.startsWith('.'))) {
        if (selector === '#nav') continue; // Capsule dimensions are measured independently.
        const before = baseline[index][selector];
        const after = observed[index][selector];
        assert.ok(after, `${selector} remains present at ${JSON.stringify(viewportSet[index])}`);
        if (repositioned.has(selector)) continue;
        for (const key of ['x', 'y', 'width', 'height']) {
          if (selector === '#main' && key === 'height') continue; // The dock reserves additional flow space.
          if (selector === '.view.active' && key === 'height') continue; // The 3.2 instrument reflows and scrolls.
          if (Math.abs(after[key] - before[key]) > 2) {
            differences.push(`${JSON.stringify(viewportSet[index])} ${selector}.${key} ${before[key]}→${after[key]}`);
          }
        }
      }
    }
    assert.deepEqual(differences, [], `layout differences from the 1.1 baseline: ${differences.join('; ')}`);
    assert.ok(observed.every(view => view['.main-actions'].height >= 64 && view['.step-row'].height >= 48),
      'metro preserves minimum transport and step sizes at each viewport');
  }
  await page.setViewportSize({ width: 390, height: 844 });
  await capture(page, 'q15-metro');
});

test('Q15 registra objetivos heredados de Metro y Biblioteca', async t => {
  const { page } = await openApp(t);
  const collect = () => page.evaluate(() => Array.from(document.querySelectorAll('button'))
    .filter(button => button.getClientRects().length > 0)
    .map(button => {
      const rect = button.getBoundingClientRect();
      return {
        name: (button.getAttribute('aria-label') || button.textContent).trim().replace(/\s+/g, ' '),
        width: Number(rect.width.toFixed(2)),
        height: Number(rect.height.toFixed(2))
      };
    }));
  const measurements = { metro: await collect() };
  await page.locator('[data-tab="library"]').click();
  measurements.library = await collect();
  const belowWcagMinimum = Object.entries(measurements).flatMap(([view, targets]) =>
    targets.filter(target => target.width < 24 || target.height < 24)
      .map(target => `${view}: ${target.name} ${target.width}x${target.height}`));
  assert.deepEqual(belowWcagMinimum, []);
});

test('a 320px el título largo del metrónomo conserva el texto y su elipsis heredada', async t => {
  const { page } = await openApp(t);
  await page.locator('[data-tab="playlists"]').click();
  await page.locator('.pl-card').first().click();
  await page.getByRole('button', { name: 'Abrir en metrónomo' }).click();
  await page.setViewportSize({ width: 320, height: 568 });
  const title = await page.locator('#now-title').evaluate(element => ({
    text: element.textContent,
    clipped: element.scrollWidth > element.clientWidth,
    overflow: getComputedStyle(element).textOverflow
  }));
  assert.deepEqual(title, { text: longTitle, clipped: true, overflow: 'ellipsis' });
  const measured = await layout(page);
  assert.ok(measured['#main'].scrollWidth <= measured['#main'].clientWidth);
  assert.deepEqual(measured.clippedControls, []);
});

test('las opciones de Metro no invaden el borde con texto CSS duplicado', async t => {
  const { page } = await openApp(t, { width: 320, height: 568 });
  const sizes = await page.locator('.opts-row').evaluate(row => {
    const elements = [row, ...row.querySelectorAll('*')];
    const sizes = elements.map(element => [element, parseFloat(getComputedStyle(element).fontSize)]);
    for (const [element, size] of sizes) element.style.fontSize = `${size * 2}px`;
    const last = row.querySelector('.switch');
    return {
      doubled: parseFloat(getComputedStyle(last).fontSize) === sizes.find(([element]) => element === last)[1] * 2,
      optionsRight: last.getBoundingClientRect().right,
      mainRight: document.querySelector('#main').getBoundingClientRect().right
    };
  });
  assert.equal(sizes.doubled, true);
  assert.ok(sizes.optionsRight <= sizes.mainRight,
    `last option ends at ${sizes.optionsRight}px, main ends at ${sizes.mainRight}px`);
});

test('cuota al guardar una canción conserva el formulario y permite reintentar', async t => {
  const { page } = await openApp(t);
  const before = await page.evaluate(key => localStorage.getItem(key), storageKey);
  await page.locator('[data-tab=library]').click();
  await page.locator('[data-action=add-song]').click();
  await page.locator('#f-title').fill('Canción sintética pendiente');
  await page.evaluate(key => {
    const save = Storage.prototype.setItem;
    Storage.prototype.setItem = function (name, value) {
      if (window.injectQuota && name === key) throw new DOMException('Prueba', 'QuotaExceededError');
      return save.call(this, name, value);
    };
    window.injectQuota = true;
  }, storageKey);
  await page.getByRole('button', { name: 'Guardar', exact: true }).click();
  assert.equal(await page.locator('#f-title').count(), 1, 'el borrador debe seguir abierto');
  assert.equal(await page.locator('#f-title').inputValue(), 'Canción sintética pendiente');
  assert.match(await page.locator('#f-err').textContent(), /espacio/i);
  assert.equal(await page.evaluate(key => localStorage.getItem(key), storageKey), before);
  await page.evaluate(() => { window.injectQuota = false; });
  await page.getByRole('button', { name: 'Guardar', exact: true }).click();
  assert.equal(await page.locator('#f-title').count(), 0);
  assert.ok((await page.evaluate(key => JSON.parse(localStorage.getItem(key)), storageKey))
    .songs.some(song => song.title === 'Canción sintética pendiente'));
});

const fixedSongs = sample.songs.map(song => ({ ...song, notes: '<ensayo> & música', created: 42 }));
const fixedList = { ...sample.playlists[0], songIds: ['luz', 'ruta', 'luz'],
  appearance: { color: '#102ABC', icon: 'radio' } };
const fixedCatalog = { songs: fixedSongs, playlists: [fixedList], bpm: 108, beats: 4, sound: true };
const prefKey = 'setlisttempo.preferences.v1';
const openBackup = async page => {
  await page.locator('[data-tab=library]').click();
  await page.getByRole('button', { name: 'Respaldo', exact: true }).click();
};
const readRaw = (page, key = storageKey) => page.evaluate(name => localStorage.getItem(name), key);

async function injectCatalogQuota(page) {
  await page.evaluate(key => {
    const save = Storage.prototype.setItem;
    Storage.prototype.setItem = function (name, value) {
      if (window.catalogQuota && name === key) throw new DOMException('Prueba', 'QuotaExceededError');
      return save.call(this, name, value);
    };
    window.catalogQuota = true;
  }, storageKey);
}

test('un arrastre rechazado restaura el DOM y permite reordenar después', async t => {
  const { page } = await openApp(t, { width: 390, height: 1000 });
  await page.locator('[data-tab=playlists]').click();
  await page.locator('.pl-card').first().click();
  await page.locator('#pl-edit').click();
  const titles = () => page.locator('#pl-songs .row-title').allTextContents();
  const original = await titles();
  const raw = await readRaw(page);
  await injectCatalogQuota(page);
  async function drag() {
    const start = await page.locator('.pl-drag-handle').first().boundingBox();
    const first = await page.locator('#pl-songs > li').first().boundingBox();
    const last = await page.locator('#pl-songs > li').last().boundingBox();
    const distance = last.y + last.height / 2 - first.y - first.height / 2;
    await page.mouse.move(start.x + 14, start.y + 20);
    await page.mouse.down();
    await page.mouse.move(start.x + 14, start.y + 20 + distance + 8, { steps: 12 });
    await page.locator('#pl-songs > li:last-child.pl-drag-source').waitFor();
    await page.mouse.up();
  }
  await drag();
  assert.equal(await readRaw(page), raw);
  assert.deepEqual(await titles(), original);
  assert.match(await page.locator('#toast').textContent(), /espacio/);
  await page.evaluate(() => { window.catalogQuota = false; });
  await drag();
  assert.deepEqual(await titles(), [original[1], original[2], original[0]]);
  assert.deepEqual(JSON.parse(await readRaw(page)).playlists[0].songIds, ['ruta', 'sombra', 'luz']);
});

test('retirar, Deshacer, duplicar y eliminar conservan su estado y permiten reintentar tras cuota', async t => {
  const { page } = await openApp(t, undefined, false, false, { raw: JSON.stringify(fixedCatalog) });
  const quota = value => page.evaluate(value => { window.catalogQuota = value; }, value);
  const rows = page.locator('#pl-songs > li');
  const undo = page.locator('[data-action=pl-undo]');
  const remove = page.locator('[data-action=pl-remove]').first();
  await page.locator('[data-tab=playlists]').click();
  await page.locator('.pl-card').first().click();
  await page.locator('#pl-edit').click();
  const raw = await readRaw(page);
  await injectCatalogQuota(page);
  await remove.click();
  assert.equal(await rows.count(), 3);
  assert.equal(await undo.isVisible(), false);
  assert.equal(await readRaw(page), raw);
  await quota(false);
  await remove.click();
  assert.equal(await rows.count(), 2);
  const removed = await readRaw(page);
  await quota(true);
  await undo.click();
  assert.equal(await rows.count(), 2);
  assert.equal(await undo.isVisible(), true);
  assert.equal(await readRaw(page), removed);
  await quota(false);
  await undo.click();
  assert.equal(await rows.count(), 3);
  assert.equal(await undo.isVisible(), false);
  assert.equal(await readRaw(page), raw);

  await page.locator('[data-action=pl-menu]').click();
  await page.getByRole('button', { name: 'Duplicar playlist' }).click();
  const draft = page.locator('#f-text');
  await draft.fill('Copia sintética');
  await quota(true);
  await page.getByRole('button', { name: 'Duplicar', exact: true }).click();
  assert.equal(await draft.inputValue(), 'Copia sintética');
  assert.equal(await readRaw(page), raw);
  await quota(false);
  await page.getByRole('button', { name: 'Duplicar', exact: true }).click();
  assert.equal(await page.locator('#pl-title').textContent(), 'Copia sintética');
  const duplicated = await readRaw(page);
  assert.deepEqual(JSON.parse(duplicated).playlists.map(list => list.songIds), [fixedList.songIds, fixedList.songIds]);
  await page.locator('[data-action=pl-menu]').click();
  await page.getByRole('button', { name: 'Eliminar playlist' }).click();
  await quota(true);
  const removePlaylist = page.getByRole('button', { name: 'Eliminar', exact: true });
  await removePlaylist.click();
  assert.equal(await removePlaylist.isVisible(), true);
  assert.equal(await page.locator('#pl-title').textContent(), 'Copia sintética');
  assert.equal(await readRaw(page), duplicated);
  await quota(false);
  await removePlaylist.click();
  assert.equal(await page.locator('.pl-card').count(), 1);
  assert.equal(await readRaw(page), raw);
});

test('otra pestaña reconcilia preferencias y notifica una revisión sin reescribir', async t => {
  const { page } = await openApp(t);
  await page.evaluate(() => {
    window.preferenceChanges = [];
    SetlistTempo.preferences.subscribe((value, revision) => preferenceChanges.push([value.volume, revision]));
  });
  const other = await page.context().newPage();
  await other.goto(origin);
  await other.evaluate(() => SetlistTempo.preferences.patch({ volume: 55 }));
  await page.waitForFunction(() => SetlistTempo.preferences.get().volume === 55);
  assert.deepEqual(await page.evaluate(() => preferenceChanges), [[55, 1]]);
  assert.equal(JSON.parse(await readRaw(page, prefKey)).volume, 55);
});

test('guardar inmediatamente combina el tempo pendiente con el respaldo y excluye BPM temporal', async t => {
  const { page } = await openApp(t, undefined, false, false, { raw: JSON.stringify(fixedCatalog) });
  const importedSong = { id: 'constructor', title: '<a>Literal</a>', artist: '', bpm: 145, beats: 7, notes: '', created: 0 };
  await openBackup(page);
  await page.locator('#f-backup').fill(JSON.stringify({ songs: [importedSong] }));
  const immediate = await page.evaluate(key => {
    SetlistTempo.setBpm(113);
    SetlistTempo.applyCatalogBpm(174);
    document.querySelector('[data-m=import]').click();
    return JSON.parse(localStorage.getItem(key));
  }, storageKey);
  const expected = { ...fixedCatalog, bpm: 113, songs: [...fixedSongs, importedSong] };
  assert.deepEqual(immediate, expected);
  assert.equal(await page.locator('#bpm-val').textContent(), '174');
  await page.evaluate(() => window.dispatchEvent(new Event('pagehide')));
  assert.deepEqual(JSON.parse(await readRaw(page)), expected);
  await page.reload();
  assert.equal(await page.locator('#bpm-val').textContent(), '113');
  assert.deepEqual(JSON.parse(await readRaw(page)), expected);
  await page.locator('[data-tab=metro]').click();
  await page.evaluate(() => {
    SetlistTempo.setBpm(119);
    window.dispatchEvent(new Event('pagehide'));
  });
  assert.deepEqual(JSON.parse(await readRaw(page)), { ...expected, bpm: 119 });
});

test('cuota durante importación y flush conserva el borrador y reintenta sobre el último catálogo', async t => {
  const { page } = await openApp(t, undefined, false, false, { raw: JSON.stringify(fixedCatalog) });
  const raw = await readRaw(page);
  await openBackup(page);
  const draft = '{"playlists":[{"id":"nueva","name":"Nueva lista","songIds":["ruta"]}]}';
  await page.locator('#f-backup').fill(draft);
  await injectCatalogQuota(page);
  await page.evaluate(() => {
    SetlistTempo.setBpm(117);
    window.dispatchEvent(new Event('pagehide'));
    document.querySelector('[data-m=import]').click();
  });
  assert.equal(await readRaw(page), raw);
  assert.equal(await page.locator('#f-backup').inputValue(), draft);
  await page.evaluate(() => { window.catalogQuota = false; });
  await page.getByRole('button', { name: 'Importar', exact: true }).click();
  const expected = { ...fixedCatalog, bpm: 117, playlists: [...fixedCatalog.playlists, JSON.parse(draft).playlists[0]] };
  assert.deepEqual(JSON.parse(await readRaw(page)), expected);
  await page.evaluate(() => {
    SetlistTempo.setBpm(118);
    window.dispatchEvent(new Event('pagehide'));
  });
  assert.deepEqual(JSON.parse(await readRaw(page)), { ...expected, bpm: 118 });
});

test('una edición externa se lee si está limpio y bloquea mezcla con un borrador abierto', async t => {
  const { page } = await openApp(t, undefined, false, false, { raw: JSON.stringify(fixedCatalog) });
  const other = await page.context().newPage();
  await other.goto(origin);
  const external = { ...fixedCatalog, bpm: 102 };
  await other.evaluate(({ key, raw }) => localStorage.setItem(key, raw), { key: storageKey, raw: JSON.stringify(external) });
  await page.locator('#bpm-val').filter({ hasText: /^102$/ }).waitFor();
  await openBackup(page);
  await page.locator('#f-backup').fill('{"playlists":[{"id":"local","name":"Lista local","songIds":[]}]}');
  await other.evaluate(key => {
    const snapshot = JSON.parse(localStorage.getItem(key));
    snapshot.bpm = 122;
    localStorage.setItem(key, JSON.stringify(snapshot));
  }, storageKey);
  await page.locator('#f-err').filter({ hasText: /Otra pestaña/ }).waitFor();
  await page.getByRole('button', { name: 'Importar', exact: true }).click();
  assert.match(await page.locator('#f-err').textContent(), /Otra pestaña/);
  assert.deepEqual(JSON.parse(await readRaw(page)), { ...fixedCatalog, bpm: 122 });
  await page.reload();
  assert.equal(await page.locator('#bpm-val').textContent(), '122');
});

test('JSON corrupto permanece intacto y se puede recuperar desde Respaldo', async t => {
  const raw = '{"songs":[<literal>]}';
  const { page } = await openApp(t, undefined, false, false, { raw });
  assert.equal(await readRaw(page), raw);
  await openBackup(page);
  assert.equal(await page.locator('#f-recovery').inputValue(), raw);
  await page.locator('#f-backup').fill(JSON.stringify({ app: 'setlist-tempo', version: 2, songs: fixedSongs }));
  await page.getByRole('button', { name: 'Importar', exact: true }).click();
  assert.match(await page.locator('#f-err').textContent(), /otra aplicación o versión/);
  await page.locator('#f-backup').fill(JSON.stringify({ songs: fixedSongs }));
  await page.getByRole('button', { name: 'Importar', exact: true }).click();
  assert.match(await page.locator('#f-err').textContent(), /original/);
  await page.reload();
  assert.equal(await readRaw(page), raw);
});

test('los colores y las repeticiones sobreviven al duplicar y al respaldo, al margen de preferencias', async t => {
  const seed = { raw: JSON.stringify(fixedCatalog), prefs: { version: 1, startTab: 'playlists' } };
  const { page } = await openApp(t, undefined, false, false, seed);
  assert.equal(await page.locator('[data-tab=playlists]').getAttribute('aria-current'), 'page');
  await page.locator('.pl-card').click();
  await page.getByRole('button', { name: 'Opciones de playlist' }).click();
  await page.getByRole('button', { name: 'Duplicar playlist' }).click();
  await page.getByRole('button', { name: 'Duplicar', exact: true }).click();
  const snapshot = JSON.parse(await readRaw(page));
  const duplicate = snapshot.playlists[1];
  assert.notEqual(duplicate.id, fixedList.id);
  assert.deepEqual(duplicate, { ...fixedList, id: duplicate.id, name: fixedList.name + ' (copia)' });
  assert.deepEqual(snapshot.playlists[0], fixedList);
  await page.evaluate(() => SetlistTempo.preferences.patch({ startTab: 'library', volume: 55 }));
  await page.reload();
  assert.equal(await page.locator('[data-tab=library]').getAttribute('aria-current'), 'page');
  await openBackup(page);
  const exported = JSON.parse(await page.locator('#f-backup').inputValue());
  assert.deepEqual(exported, { app: 'setlist-tempo', version: 1, songs: fixedSongs, playlists: [fixedList, duplicate] });
  assert.equal(JSON.parse(await readRaw(page, prefKey)).volume, 55);
  assert.deepEqual(JSON.parse(await readRaw(page)), snapshot);
});

test('motion y feedback se enlazan localmente y reaccionan a preferencias y reducción del sistema', async t => {
  const { page, externalRequests } = await openApp(t);
  const available = await page.evaluate(() => ({
    motion: !!window.SetlistMotion,
    feedback: !!window.SetlistFeedback,
    preferences: !!(window.SetlistTempo && window.SetlistTempo.preferences),
    animeGlobal: !!window.anime,
    animeRequested: performance.getEntriesByType('resource').some(entry => /anime/i.test(entry.name))
  }));
  assert.deepEqual(available, { motion: true, feedback: true, preferences: true, animeGlobal: false, animeRequested: false });
  assert.deepEqual(externalRequests, []);

  const initial = await page.evaluate(() => ({
    screens: SetlistMotion.enabled('screens'),
    visualizer: SetlistMotion.enabled('visualizer'),
    categories: SetlistMotion.categories.length
  }));
  assert.deepEqual(initial, { screens: true, visualizer: false, categories: 11 });
  await page.evaluate(() => SetlistTempo.preferences.patch({ motion: { profile: 'reduced' } }));
  assert.equal(await page.evaluate(() => SetlistMotion.enabled('screens')), false);
  await page.evaluate(() => SetlistTempo.preferences.patch({ motion: { profile: 'light' } }));
  await page.evaluate(() => {
    window.__motionCleanup = 0;
    const job = SetlistMotion.run({
      scope: 'system-reduce-probe', key: 'screens', nodes: [document.getElementById('view-metro')],
      commit() {}, animate() { return () => { window.__motionCleanup += 1; }; },
      settle(result) { window.__motionStatus = result.status; }
    });
    window.__motionFinished = job.finished.then(result => result.status);
  });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const reducedState = await page.evaluate(async () => {
    const status = await window.__motionFinished;
    return {
      media: matchMedia('(prefers-reduced-motion: reduce)').matches,
      enabled: SetlistMotion.enabled('screens'), status,
      cleanup: window.__motionCleanup
    };
  });
  assert.deepEqual(reducedState, { media: true, enabled: false, status: 'cancelled', cleanup: 1 });
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  assert.equal(await page.evaluate(() => SetlistMotion.enabled('screens')), true);

  const impacts = await page.evaluate(async () => {
    const values = [];
    window.__tapVibrations = 0;
    Object.defineProperty(navigator, 'vibrate', { configurable: true, value: () => { window.__tapVibrations += 1; return true; } });
    SetlistFeedback.setAdapter({ impact: style => values.push(style) });
    SetlistTempo.preferences.patch({ haptics: false });
    const disabled = await SetlistFeedback.emit('tap');
    SetlistTempo.preferences.patch({ haptics: true });
    document.getElementById('btn-tap').click();
    return { values, disabled, directVibrations: window.__tapVibrations };
  });
  assert.deepEqual(impacts, { values: ['LIGHT'], disabled: false, directVibrations: 0 });
  assert.deepEqual(await page.evaluate(() => performance.getEntriesByType('resource').filter(entry => /anime/i.test(entry.name))), []);

  await page.route('**/vendor/anime/**', route => route.abort());
  await page.reload({ waitUntil: 'networkidle' });
  const warmOffline = await page.evaluate(() => ({
    motion: !!window.SetlistMotion && SetlistMotion.enabled('screens'),
    feedback: !!window.SetlistFeedback,
    animeRequested: performance.getEntriesByType('resource').some(entry => /anime/i.test(entry.name))
  }));
  assert.deepEqual(warmOffline, { motion: true, feedback: true, animeRequested: false });
  assert.deepEqual(externalRequests, []);
  await capture(page, 'motion');
});

test('el dial emite hápticos solo al cambiar el BPM entero y respeta 80 ms', async t => {
  const { page } = await openApp(t);
  const result = await page.evaluate(async () => {
    const impacts = [];
    let clock = 100;
    Object.defineProperty(performance, 'now', { value: () => clock });
    SetlistFeedback.setAdapter({ impact(style, kind, bpm) {
      if (kind === 'dial') impacts.push({ at: performance.now(), style, bpm });
    } });
    const wheel = document.getElementById('wheel');
    const rect = wheel.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const radius = rect.width * 0.34;
    const hit = document.getElementById('dial-hit');
    const pointer = (target, type, x, y) => target.dispatchEvent(new PointerEvent(type, {
      bubbles: true, pointerId: 8, pointerType: 'touch', isPrimary: true, clientX: x, clientY: y
    }));
    pointer(hit, 'pointerdown', cx + radius, cy);
    for (let degrees = 3; degrees <= 36; degrees += 3) {
      const radians = degrees * Math.PI / 180;
      pointer(hit, 'pointermove', cx + radius * Math.cos(radians), cy + radius * Math.sin(radians));
    }
    pointer(hit, 'pointerup', cx, cy);
    clock += 80;
    wheel.dispatchEvent(new WheelEvent('wheel', { bubbles: true, cancelable: true, deltaY: -1 }));
    document.getElementById('tempo-dial').dispatchEvent(new KeyboardEvent('keydown', { key: 'End' }));
    clock += 80;
    const beforeLimit = impacts.length;
    wheel.dispatchEvent(new WheelEvent('wheel', { bubbles: true, cancelable: true, deltaY: -1 }));
    return { impacts, atLimit: impacts.length - beforeLimit, bpm: document.getElementById('bpm-val').textContent };
  });
  assert.equal(result.bpm, '300');
  assert.equal(result.atLimit, 0);
  assert.ok(result.impacts.length > 1, 'el giro y la rueda del ratón deben emitir impactos');
  assert.equal(result.impacts[result.impacts.length - 1].bpm, 113);
  assert.ok(result.impacts.every(impact => Number.isInteger(impact.bpm)));
  for (let index = 1; index < result.impacts.length; index += 1) {
    assert.ok(result.impacts[index].at - result.impacts[index - 1].at >= 80, 'los impactos deben distar al menos 80 ms');
  }
});

test('la rueda no emite hápticos al intentar sobrepasar 30 o 300 BPM', async t => {
  const { page } = await openApp(t);
  const result = await page.evaluate(async () => {
    const impacts = [];
    SetlistFeedback.setAdapter({ impact: (style, kind, bpm) => impacts.push(bpm) });
    const wheel = document.getElementById('wheel');
    for (const [bpm, deltaY] of [[30, 1], [300, -1]]) {
      SetlistTempo.setBpm(bpm);
      wheel.dispatchEvent(new WheelEvent('wheel', { cancelable: true, deltaY }));
      await new Promise(resolve => setTimeout(resolve, 85));
    }
    return { impacts, bpm: document.getElementById('bpm-val').textContent };
  });
  assert.deepEqual(result, { impacts: [], bpm: '300' });
});

test('FLIP reemplaza antes de medir y restaura estilos CSSOM al cancelar antes y después de rAF', async t => {
  const { page } = await openApp(t);
  const result = await page.evaluate(async () => {
    SetlistMotion.refresh({ motion: { profile: 'full' } });
    const host = document.createElement('div');
    host.style.cssText = 'position:fixed;left:0;top:0';
    document.body.append(host);
    const rows = ['a', 'b'].map((id, index) => {
      const row = document.createElement('div');
      row.dataset.flipId = id;
      row.style.cssText = 'position:absolute;width:20px;height:20px;left:' + index * 50.125 + 'px';
      row.style.setProperty('transform', index ? 'rotate(2deg)' : 'none', 'important');
      row.style.setProperty('transition', 'opacity 80ms linear', 'important');
      host.append(row);
      return row;
    });
    const snapshot = () => rows.map(row => ['transform', 'transition'].map(name =>
      [row.style.getPropertyValue(name), row.style.getPropertyPriority(name)]));
    const original = snapshot(), order = [];
    const offsetWidth = Object.getOwnPropertyDescriptor(HTMLElement.prototype, 'offsetWidth').get;
    for (const row of rows) {
      const rect = row.getBoundingClientRect.bind(row);
      row.getBoundingClientRect = () => { order.push('rect'); return rect(); };
      Object.defineProperty(row, 'offsetWidth', { get() {
        order.push('flush');
        return offsetWidth.call(row);
      } });
    }
    const flip = left => SetlistMotion.flip({
      scope: 'real-flip', rows, commit() { rows.forEach((row, i) => { row.style.left = left + i * 50.125 + 'px'; }); }
    });
    const first = flip(25.125);
    const firstOrder = order.splice(0);
    const duringFirst = snapshot();
    const second = flip(75.375);
    const duringSecond = snapshot();
    const staleCancel = first.cancel();
    second.cancel();
    const beforeFrame = snapshot();
    const third = flip(100.125);
    await new Promise(resolve => requestAnimationFrame(resolve));
    const duringFrame = snapshot();
    third.cancel();
    return {
      firstOrder, original, duringFirst, duringSecond, staleCancel, beforeFrame, duringFrame, afterFrame: snapshot(),
      reasons: await Promise.all([first, second, third].map(job => job.finished.then(result => result.reason)))
    };
  });
  t.diagnostic(JSON.stringify(result));
  assert.deepEqual(result.firstOrder, ['rect', 'rect', 'rect', 'rect', 'flush']);
  assert.match(result.duringFirst[0][0][0], /^translate\(-25\.125px/);
  assert.match(result.duringSecond[0][0][0], /^translate\(-50\.25px/);
  assert.equal(result.staleCancel, false);
  assert.deepEqual(result.beforeFrame, result.original);
  assert.match(result.duringFrame[0][1][0], /transform/);
  assert.deepEqual(result.afterFrame, result.original);
  assert.deepEqual(result.reasons, ['replaced', 'cancelled', 'cancelled']);
});

test('Q8 legado · conserva BPM visible, límites y persistencia temporal de catálogo', async t => {
  const { page } = await openApp(t, undefined, false, false, { raw: JSON.stringify(fixedCatalog) });
  await page.evaluate(() => SetlistTempo.setBpm(12));
  assert.equal(await page.locator('#bpm-val').textContent(), '30');
  await page.evaluate(() => SetlistTempo.setBpm(430));
  assert.equal(await page.locator('#bpm-val').textContent(), '300');
  assert.equal(await page.evaluate(() => SetlistTempo.applyCatalogBpm(142)), true);
  await page.evaluate(() => {
    SetlistTempo.setBpm(143);
    window.dispatchEvent(new Event('pagehide'));
  });
  assert.equal(await page.locator('#bpm-val').textContent(), '143');
  assert.equal(JSON.parse(await readRaw(page)).bpm, 300);
});

test('Q8 · Detener durante resume pendiente nunca programa una fuente', async t => {
  const { page } = await openApp(t);
  await page.evaluate(() => {
    window.q8Starts = 0;
    window.q8Release = null;
    window.AudioContext = function () {
      const ctx = { currentTime: 0 };
      Object.defineProperty(ctx, 'state', { get: () => window.q8Release ? 'running' : 'suspended' });
      ctx.resume = () => new Promise(resolve => {
        window.q8Finish = () => { window.q8Release = true; resolve(); };
      });
      ctx.createGain = () => ({
        gain: { setValueAtTime() {}, exponentialRampToValueAtTime() {} },
        connect() {}, disconnect() {}
      });
      ctx.createOscillator = () => {
        window.q8Starts++;
        return { frequency: {}, connect() {}, disconnect() {}, start() {}, stop() {} };
      };
      return ctx;
    };
  });
  const play = page.locator('#btn-play');
  await play.click();
  assert.match(await play.textContent(), /Parar/);
  await play.click();
  await page.evaluate(() => window.q8Finish());
  await page.waitForTimeout(160);
  assert.match(await play.textContent(), /Iniciar/);
  assert.equal(await page.evaluate(() => window.q8Starts), 0, 'resume pendiente no debe crear clics');
});

test('Q8 · salida web real o error explícito cuando el motor carece de AudioContext', async t => {
  const { page, externalRequests } = await openApp(t);
  const play = page.locator('#btn-play');
  if (!await page.evaluate(() => !!(window.AudioContext || window.webkitAudioContext))) {
    await play.click();
    assert.match(await page.locator('#toast').textContent(), /No se pudo iniciar/);
    assert.match(await play.textContent(), /Iniciar/);
    assert.equal(await page.locator('#beats .dot.on').count(), 0);
    t.diagnostic('AudioContext y webkitAudioContext ausentes. Se verificó degradación, sin salida nativa.');
    return;
  }
  await page.locator('#chk-sound').uncheck();
  await play.click();
  await page.locator('#beats .dot.on').waitFor();
  await play.click();
  await play.click();
  await page.locator('#sel-beats').selectOption('3');
  await page.evaluate(() => SetlistTempo.setBpm(300));
  await page.locator('#beats .dot').nth(3).waitFor({ state: 'detached' });
  assert.equal(await page.locator('#beats .dot').count(), 3);
  await page.getByRole('slider', { name: 'Tempo' }).press('PageDown');
  assert.equal(await page.locator('#bpm-val').textContent(), '295');
  await page.locator('#beats .dot.on').waitFor();
  assert.match(await play.textContent(), /Parar/);
  await play.click();
  await page.locator('#chk-sound').check();
  await play.click();
  await page.locator('#beats .dot.on').waitFor();
  await play.click();
  await page.waitForTimeout(240);
  assert.equal(await page.locator('#beats .dot.on').count(), 0);
  assert.match(await play.textContent(), /Iniciar/);
  assert.deepEqual(externalRequests, []);
});

test('Q8 · ocultar durante audio activo libera un wake lock tardío y no reinicia al volver', async t => {
  const { page } = await openApp(t);
  await page.evaluate(() => {
    let hidden = false;
    window.q8Lifecycle = { starts: 0, stops: 0, releases: 0, closes: 0 };
    const counts = window.q8Lifecycle;
    window.AudioContext = function () {
      return {
        state: 'running', currentTime: 0,
        close() { counts.closes++; return Promise.resolve(); },
        createGain() {
          return { gain: { setValueAtTime() {}, exponentialRampToValueAtTime() {} },
            connect() {}, disconnect() {} };
        },
        createOscillator() {
          return { frequency: {}, connect() {}, disconnect() {},
            start() { counts.starts++; }, stop(at) { if (at === 0) counts.stops++; } };
        }
      };
    };
    Object.defineProperty(navigator, 'wakeLock', { configurable: true, value: {
      request: () => new Promise(resolve => {
        window.q8ResolveWake = () => resolve({
          release() { counts.releases++; return Promise.resolve(); }
        });
      })
    } });
    Object.defineProperty(document, 'hidden', { configurable: true, get: () => hidden });
    window.q8Visibility = value => {
      hidden = value;
      document.dispatchEvent(new Event('visibilitychange'));
    };
  });
  const play = page.locator('#btn-play');
  await play.click();
  assert.match(await play.textContent(), /Parar/);
  await page.evaluate(async () => {
    window.q8Visibility(true);
    window.q8ResolveWake();
    await Promise.resolve();
    window.q8Visibility(false);
    window.dispatchEvent(new Event('pagehide'));
  });
  assert.match(await play.textContent(), /Iniciar/);
  assert.equal(await page.locator('#beats .dot.on').count(), 0);
  assert.deepEqual(await page.evaluate(() => window.q8Lifecycle), {
    starts: 1, stops: 1, releases: 1, closes: 1
  });
});

test('Q5 · Atrás web vuelve al disparador del detector y conserva historial externo', async t => {
  const { page } = await openApp(t);
  await page.goto(origin + '/origen-sintetico');
  await page.goto(origin);
  const start = await page.evaluate(() => history.length);
  await page.locator('[data-tab="library"]').click();
  await page.locator('[data-tab="metro"]').click();
  await page.locator('[data-action="open-detect"]').click();
  await page.locator('#detect-title:focus').waitFor();
  await page.goBack();
  await page.locator('[data-action="open-detect"]:focus').waitFor();
  assert.equal(await page.evaluate(() => history.state.depth), 0);
  assert.equal(await page.evaluate(() => history.length), start + 1);
  await page.goBack();
  assert.equal(new URL(page.url()).pathname, '/origen-sintetico');
});

test('Q5/Q15 · el compacto permanece operativo en todos los tamaños y ofrece Detener en un modal', async t => {
  const { page, externalRequests } = await openApp(t);
  await page.evaluate(() => {
    if (window.AudioContext || window.webkitAudioContext) return;
    window.AudioContext = function () {
      return { state: 'running', currentTime: 0,
        createGain: () => ({ gain: { setValueAtTime() {}, exponentialRampToValueAtTime() {} }, connect() {}, disconnect() {} }),
        createOscillator: () => ({ frequency: {}, connect() {}, disconnect() {}, start() {}, stop() {} })
      };
    };
  });
  await page.locator('#btn-play').click();
  await page.locator('[data-tab="library"]').click();
  await page.locator('#compact-transport').waitFor();
  assert.equal(await page.locator('#compact-bpm').textContent(), '100 BPM');
  const sizes = new Set(['320x568', '390x844', '768x1024', '1024x768']);
  for (const viewport of viewportSet) {
    await page.setViewportSize(viewport);
    const rects = await page.evaluate(() => {
      const main = document.querySelector('#main').getBoundingClientRect();
      return [...document.querySelectorAll('#compact-transport button, #nav button')].map(button => {
        const rect = button.getBoundingClientRect();
        return { height: rect.height, width: rect.width, inside: rect.left >= 0 && rect.right <= innerWidth &&
          rect.bottom <= innerHeight && rect.top >= main.bottom };
      });
    });
    assert.ok(rects.every(rect => rect.inside && rect.height >= 48 && rect.width >= 48), JSON.stringify({ viewport, rects }));
    const size = viewport.width + 'x' + viewport.height;
    if (sizes.has(size) && process.env.SETLIST_SHELL_CAPTURES) {
      await page.screenshot({ path: path.join(process.env.SETLIST_SHELL_CAPTURES, engine + '-' + size + '.png'),
        animations: 'disabled' });
    }
  }
  await page.setViewportSize({ width: 320, height: 568 });
  const largerText = await page.addStyleTag({ content: '#studio-dock { --type-meta-compact: 24px; --type-meta: 26px; } .compact-return { font-size: 32px; }' });
  await page.locator('.compact-return').focus();
  await page.keyboard.press('Tab');
  await page.locator('#compact-transport [data-action="transport-stop"]:focus').waitFor();
  const enlarged = await page.evaluate(() => [...document.querySelectorAll('#studio-dock button')].map(node => {
    const rect = node.getBoundingClientRect();
    return { label: node.textContent.trim(), right: rect.right, bottom: rect.bottom, width: node.clientWidth, scrollWidth: node.scrollWidth, fits: rect.right <= innerWidth && rect.bottom <= innerHeight && node.scrollWidth <= node.clientWidth + 1 };
  }));
  assert.ok(enlarged.every(control => control.fits), JSON.stringify(enlarged));
  await largerText.evaluate(node => node.remove());

  await page.setViewportSize({ width: 390, height: 844 });
  await page.locator('[data-action="add-song"]').click();
  await page.locator('#modal-stop').click();
  await page.locator('#compact-transport').waitFor({ state: 'hidden' });
  assert.equal(await page.locator('#modal').isVisible(), true);
  await page.keyboard.press('Escape');
  await page.locator('[data-action="add-song"]:focus').waitFor();
  assert.deepEqual(externalRequests, []);
  await page.locator('[data-tab="metro"]').click();
  await page.locator('#btn-play').click();
  const immediate = await page.evaluate(() => {
    document.querySelector('[data-tab="playlists"]').click();
    const compact = document.getElementById('compact-transport');
    const visibleBeforeStop = !compact.hidden;
    compact.querySelector('[data-action="transport-stop"]').click();
    return { visibleBeforeStop, hiddenAfterStop: compact.hidden };
  });
  assert.deepEqual(immediate, { visibleBeforeStop: true, hiddenAfterStop: true });
});
test('Q5 · navegación rápida conserva búsqueda, foco, scroll y contexto de playlist', async t => {
  const songs = Array.from({ length: 32 }, (_, i) => ({ id: 'song-' + i, title: 'Tema ensayo ' + i, bpm: 100, beats: 4 }));
  const raw = JSON.stringify({ songs, playlists: [{ id: 'ensayo', name: 'Ensayo', songIds: songs.map(song => song.id) }] });
  const { page } = await openApp(t, { width: 390, height: 568 }, false, false, { raw, prefs: { motion: { profile: 'full' } } });
  await page.locator('[data-tab="library"]').click();
  await page.locator('#search').fill('ensayo');
  await page.locator('#sort').selectOption('bpm');
  await page.locator('#main').evaluate(node => { node.scrollTop = 440; });
  const initialScroll = await page.locator('#main').evaluate(node => node.scrollTop);
  await page.evaluate(() => {
    for (const tab of ['playlists', 'library', 'playlists', 'library', 'playlists']) {
      document.querySelector('[data-tab="' + tab + '"]').click();
    }
  });
  await page.locator('[data-action="open-playlist"]').click();
  await page.locator('[data-index="2"][data-action="pl-play-from"]').click();
  await page.locator('#now-title:focus').waitFor();
  await page.keyboard.press('Escape');
  await page.locator('[data-index="2"][data-action="pl-play-from"]:focus').waitFor();
  await page.locator('[data-tab="library"]').click();
  assert.equal(await page.locator('#search').inputValue(), 'ensayo');
  assert.equal(await page.locator('#sort').inputValue(), 'bpm');
  assert.equal(await page.locator('#main').evaluate(node => node.scrollTop), initialScroll);
  assert.equal(await page.locator('.view.active').count(), 1);
  assert.equal(await page.locator('#nav [aria-current="page"]').count(), 1);
});

test('Q5 · Android simulado registra Atrás una vez y entrega la raíz a minimizar', async t => {
  const context = await browser.newContext({ serviceWorkers: 'block' });
  t.after(() => context.close());
  await context.route('**/*', route => new URL(route.request().url()).origin === origin ? route.continue() : route.abort());
  await context.addInitScript(() => {
    window.navNative = { registered: 0, minimized: 0, removed: 0 };
    window.Capacitor = { getPlatform: () => 'android', Plugins: { App: {
      addListener(name, callback) {
        if (name === 'backButton') {
          window.navNative.registered++;
          window.nativeBack = callback;
        }
        return Promise.resolve({ remove() { window.navNative.removed++; } });
      },
      minimizeApp() { window.navNative.minimized++; }
    } } };
  });
  const page = await context.newPage();
  await page.goto(origin);
  const start = await page.evaluate(() => history.length);
  await page.locator('[data-tab="library"]').click();
  await page.locator('[data-action="add-song"]').click();
  await page.evaluate(() => window.nativeBack());
  await page.locator('#modal').waitFor({ state: 'hidden' });
  await page.evaluate(() => window.nativeBack());
  await page.locator('#view-metro.active').waitFor();
  await page.keyboard.press('Escape');
  assert.equal(await page.evaluate(() => window.navNative.minimized), 0);
  await page.evaluate(() => window.nativeBack());
  assert.deepEqual(await page.evaluate(() => ({ ...window.navNative, length: history.length })),
    { registered: 1, minimized: 1, removed: 0, length: start });
});

test('revisión 2.2 · recargar conserva el detalle y permite Atrás y Adelante', async t => {
  const { page } = await openApp(t, undefined, false, false, { raw: JSON.stringify(fixedCatalog) });
  await page.goto(origin + '/origen-sintetico');
  await page.goto(origin);
  await page.locator('[data-tab="playlists"]').click();
  await page.locator('[data-action="open-playlist"]').click();
  const title = await page.locator('#pl-title').textContent();
  await page.reload();
  assert.equal(await page.locator('#pl-title').isVisible(), true);
  assert.equal(await page.locator('#pl-title').textContent(), title);
  assert.match(await page.locator('#btn-play').textContent(), /Iniciar/);
  await page.goBack();
  await page.locator('#pl-index-title').waitFor();
  await page.goForward();
  await page.locator('#pl-title').waitFor();
  await page.goBack();
  await page.locator('#pl-index-title').waitFor();
  await page.goBack();
  await page.locator('#view-metro.active').waitFor();
  await page.goBack();
  assert.equal(new URL(page.url()).pathname, '/origen-sintetico');
});

test('revisión 2.2 · el título y BPM del compacto cambian juntos al aplicar Configure', async t => {
  const { page } = await openApp(t, undefined, false, false, { raw: JSON.stringify(fixedCatalog) });
  await page.evaluate(() => {
    window.reviewClock = 0;
    window.AudioContext = function () {
      return { state: 'running', get currentTime() { return window.reviewClock; },
        createGain: () => ({ gain: { setValueAtTime() {}, exponentialRampToValueAtTime() {} }, connect() {}, disconnect() {} }),
        createOscillator: () => ({ frequency: {}, connect() {}, disconnect() {}, start() {}, stop() {} })
      };
    };
  });
  await page.locator('#btn-play').click();
  await page.locator('[data-tab="library"]').click();
  const requestedTitle = await page.locator('[data-action="load-song"][data-id="luz"] .row-title').textContent();
  await page.locator('[data-action="load-song"][data-id="luz"]').click();
  await page.locator('[data-tab="library"]').click();
  assert.equal(await page.locator('#compact-bpm').textContent(), '108 BPM');
  assert.equal(await page.locator('#compact-title').textContent(), 'Tempo libre');
  await page.evaluate(() => { window.reviewClock = 0.54; });
  await page.waitForFunction(title => document.getElementById('compact-title').textContent === title, requestedTitle);
  assert.equal(await page.locator('#compact-bpm').textContent(), '96 BPM');
  await page.locator('#compact-transport [data-action="transport-stop"]').click();
});

test('Q5 · una ruta solicitada durante history.go conserva un solo retorno', async t => {
  const { page } = await openApp(t, undefined, false, false, { raw: JSON.stringify(fixedCatalog) });
  await page.evaluate(() => {
    document.querySelector('[data-tab="library"]').click();
    document.querySelector('[data-tab="playlists"]').click();
    document.querySelector('[data-tab="metro"]').click();
    document.querySelector('[data-tab="library"]').click();
  });
  await page.waitForFunction(() => history.state.depth === 1 &&
    history.state.route.visits.join(',') === 'metro,library');
  await page.locator('#view-library.active').waitFor();
  await page.goBack();
  await page.locator('#view-metro.active').waitFor();
  await page.goForward();
  await page.locator('#view-library.active').waitFor();
});

test('Q5 · el dock sin Web Animations y Detener conservan el borrador del modal', async t => {
  const { page } = await openApp(t);
  await page.evaluate(() => {
    Element.prototype.animate = undefined;
    window.AudioContext = function () {
      return { state: 'running', currentTime: 0,
        createGain: () => ({ gain: { setValueAtTime() {}, exponentialRampToValueAtTime() {} }, connect() {}, disconnect() {} }),
        createOscillator: () => ({ frequency: {}, connect() {}, disconnect() {}, start() {}, stop() {} })
      };
    };
  });
  await page.locator('#btn-play').click();
  await page.locator('[data-tab="library"]').click();
  await page.locator('[data-action="add-song"]').click();
  await page.locator('#f-title').fill('Borrador de revisión');
  await page.locator('#modal-stop').click();
  assert.equal(await page.locator('#f-title').inputValue(), 'Borrador de revisión');
  assert.equal(await page.locator('#modal').isVisible(), true);
  await page.keyboard.press('Escape');
  await page.locator('[data-action="add-song"]:focus').waitFor();
});

test('Q6 · reemplazar una hoja conserva el disparador y los borradores se descartan al salir', async t => {
  const { page } = await openApp(t, { width: 390, height: 844 });
  await page.locator('[data-tab="library"]').click();
  const trigger = page.locator('[data-action="song-menu"][data-id="luz"]');
  await trigger.click();
  await page.getByRole('button', { name: 'Editar', exact: true }).click();
  assert.equal(await page.locator('dialog#modal[open]').count(), 1);
  assert.equal(await page.locator('#modal-title').textContent(), 'Editar canción');
  await page.locator('#f-title').fill('Borrador sin guardar');
  await page.keyboard.press('Escape');
  await page.waitForFunction(() => document.activeElement === document.querySelector('[data-action="song-menu"][data-id="luz"]'));
  assert.equal(await readRaw(page), JSON.stringify(sample));

  await page.locator('[data-action="add-song"]').click();
  const before = await readRaw(page);
  await page.locator('#f-title').fill('Nueva canción sin guardar');
  await page.keyboard.press('Escape');
  await page.locator('[data-action="add-song"]:focus').waitFor();
  assert.equal(await readRaw(page), before);
  assert.equal(await page.locator('#modal').isVisible(), false);
});

test('Q6 · confirmaciones no se cierran con el fondo y mantienen Cancelar como foco inicial', async t => {
  const { page } = await openApp(t);
  await page.locator('[data-tab="library"]').click();
  await page.locator('[data-action="song-menu"][data-id="luz"]').click();
  await page.getByRole('button', { name: 'Eliminar', exact: true }).click();
  assert.equal(await page.evaluate(() => document.activeElement.getAttribute('data-m')), 'cancel');
  await page.locator('#modal').click({ position: { x: 3, y: 3 } });
  assert.equal(await page.locator('dialog#modal[open]').count(), 1);
  const handle = await page.locator('[data-sheet-handle]').boundingBox();
  await page.mouse.move(handle.x + handle.width / 2, handle.y + handle.height / 2);
  await page.mouse.down();
  await page.mouse.move(handle.x + handle.width / 2, handle.y + handle.height / 2 + 220, { steps: 6 });
  await page.mouse.up();
  assert.equal(await page.locator('dialog#modal[open]').count(), 1);
  await page.keyboard.press('Escape');
  await page.locator('[data-action="song-menu"][data-id="luz"]:focus').waitFor();
  assert.equal(JSON.parse(await readRaw(page)).songs.length, sample.songs.length);
});

test('Q6 · el asa y sus botones cambian nivel, cancelan el arrastre al girar y generan una salida decorativa', async t => {
  const { page } = await openApp(t, { width: 390, height: 844 }, false, false, { prefs: { motion: { profile: 'full' } } });
  await page.locator('[data-tab="library"]').click();
  const trigger = page.locator('[data-action="add-song"]');
  await trigger.click();
  await page.waitForFunction(() => getComputedStyle(document.querySelector('#modal-card')).transform === 'none');
  const handle = await page.locator('[data-sheet-handle]').boundingBox();
  await page.mouse.move(handle.x + handle.width / 2, handle.y + handle.height / 2);
  await page.mouse.down();
  await page.mouse.move(handle.x + handle.width / 2, handle.y + handle.height / 2 - 100, { steps: 6 });
  await page.mouse.up();
  await page.waitForFunction(() => document.querySelector('#modal-card').getAttribute('data-sheet-level') === 'expanded');
  assert.equal(await page.locator('[data-sheet-toggle]').getAttribute('aria-label'), 'Contraer hoja');
  await page.locator('[data-sheet-toggle]').click();
  await page.waitForFunction(() => document.querySelector('#modal-card').getAttribute('data-sheet-level') === 'compact');
  await page.locator('[data-sheet-handle]').evaluate(node => {
    const rect = node.getBoundingClientRect();
    node.dispatchEvent(new MouseEvent('mousedown', { bubbles: true, clientX: rect.left + rect.width / 2, clientY: rect.top + rect.height / 2 }));
    window.dispatchEvent(new MouseEvent('mousemove', { bubbles: true, clientX: rect.left + rect.width / 2, clientY: rect.top + rect.height / 2 - 30 }));
    window.dispatchEvent(new Event('orientationchange'));
    window.dispatchEvent(new MouseEvent('mouseup', { bubbles: true, clientX: rect.left + rect.width / 2, clientY: rect.top + rect.height / 2 - 30 }));
  });
  assert.equal(await page.locator('#modal-card').getAttribute('data-sheet-level'), 'compact');
  assert.equal(await page.locator('#modal-card').evaluate(node => node.style.transform), '');
  await page.keyboard.press('Escape');
  const ghost = page.locator('.sheet-exit-ghost');
  await page.waitForFunction(() => !!document.querySelector('.sheet-exit-ghost'));
  const decorative = await ghost.evaluate(node => ({
    ariaHidden: node.getAttribute('aria-hidden'),
    ids: node.querySelectorAll('[id]').length,
    controls: node.querySelectorAll('button,input,select,textarea,a[href],[tabindex]').length
  }));
  assert.deepEqual(decorative, { ariaHidden: 'true', ids: 0, controls: 0 });
  await page.waitForFunction(() => !document.querySelector('.sheet-exit-ghost'));
  await trigger.click();
  await page.waitForFunction(() => getComputedStyle(document.querySelector('#modal-card')).transform === 'none');
  const lowerHandle = await page.locator('[data-sheet-handle]').boundingBox();
  await page.mouse.move(lowerHandle.x + lowerHandle.width / 2, lowerHandle.y + lowerHandle.height / 2);
  await page.mouse.down();
  await page.mouse.move(lowerHandle.x + lowerHandle.width / 2, lowerHandle.y + lowerHandle.height / 2 + 190, { steps: 6 });
  await page.mouse.up();
  await page.waitForFunction(() => !document.querySelector('#modal').open);
  await page.waitForFunction(() => document.activeElement === document.querySelector('[data-action="add-song"]'));
});

test('Q6 · la reducción del sistema y el fallback sin dialog conservan foco y cierre', async t => {
  const { page } = await openApp(t, { width: 390, height: 844 }, false, false, { prefs: { motion: { profile: 'full' } } });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.locator('[data-tab="library"]').click();
  const trigger = page.locator('[data-action="add-song"]');
  await page.evaluate(() => {
    if (window.HTMLDialogElement) {
      window.HTMLDialogElement.prototype.showModal = undefined;
      window.HTMLDialogElement.prototype.close = undefined;
    }
  });
  await trigger.click();
  assert.equal(await page.locator('#modal').getAttribute('role'), 'dialog');
  assert.equal(await page.locator('#modal').getAttribute('aria-modal'), 'true');
  assert.equal(await page.locator('#app').getAttribute('aria-hidden'), 'true');
  assert.equal(await page.locator('#app').getAttribute('inert'), '');
  assert.equal(await page.locator('#modal-card').evaluate(node => getComputedStyle(node).transform), 'none');
  await page.locator('#modal-card button:not([hidden])').last().focus();
  await page.keyboard.press('Tab');
  const wrapped = await page.evaluate(() => {
    const candidates = [...document.querySelectorAll('#modal-card button:not([hidden]), #modal-card input:not([disabled]), #modal-card select:not([disabled]), #modal-card textarea:not([disabled])')]
      .filter(node => node.getClientRects().length);
    return document.activeElement === candidates[0];
  });
  assert.equal(wrapped, true);
  await page.keyboard.press('Escape');
  await page.locator('[data-action="add-song"]:focus').waitFor();
  assert.equal(await page.locator('#app').getAttribute('aria-hidden'), null);
  assert.equal(await page.locator('#app').getAttribute('inert'), null);

  await page.evaluate(() => { HTMLDialogElement.prototype.showModal = function () { this.open = true; }; HTMLDialogElement.prototype.close = function () { this.open = false; }; });
  await trigger.click();
  await page.waitForFunction(() => document.querySelector('#modal-card').getAttribute('data-sheet-level') === 'compact');
  await page.locator('[data-sheet-toggle]').click();
  assert.equal(await page.locator('#modal-card').getAttribute('data-sheet-level'), 'expanded');
  assert.equal(await page.locator('#modal-card').evaluate(node => node.style.height), '');
  await page.keyboard.press('Escape');
});

test('Q6 · texto, acciones y foco de las hojas conservan contraste AA sobre la superficie real', async t => {
  const { page } = await openApp(t);
  await page.locator('[data-tab="library"]').click();
  await page.locator('[data-action="add-song"]').click();
  await page.waitForFunction(() => getComputedStyle(document.querySelector('#modal-card')).transform === 'none');
  await page.locator('#modal-content input').first().focus();
  await page.keyboard.press('Tab');
  await page.keyboard.press('Shift+Tab');
  const contrast = await page.evaluate(() => {
    function luminance(color) {
      const channels = String(color).match(/[\d.]+/g).slice(0, 3).map(Number).map(function (value) {
        value /= 255;
        return value <= 0.04045 ? value / 12.92 : Math.pow((value + 0.055) / 1.055, 2.4);
      });
      return channels[0] * 0.2126 + channels[1] * 0.7152 + channels[2] * 0.0722;
    }
    function ratio(foreground, background) {
      const values = [luminance(foreground), luminance(background)].sort(function (a, b) { return b - a; });
      return (values[0] + 0.05) / (values[1] + 0.05);
    }
    function sample(selector, backgroundSelector) {
      const node = document.querySelector(selector);
      const style = getComputedStyle(node);
      const background = backgroundSelector ? getComputedStyle(document.querySelector(backgroundSelector)).backgroundColor : style.backgroundColor;
      return { text: style.color, background: background, ratio: ratio(style.color, background) };
    }
    const input = document.querySelector('#modal-content input');
    const inputStyle = getComputedStyle(input);
    return {
      title: sample('#modal-title', '#modal-card'),
      label: sample('#modal-content label', '#modal-card'),
      input: { text: inputStyle.color, background: inputStyle.backgroundColor,
        ratio: ratio(inputStyle.color, inputStyle.backgroundColor) },
      buttons: Array.from(document.querySelectorAll('#modal-footer .btn')).filter(function (button) {
        return !button.hidden && button.getClientRects().length;
      }).map(function (button) {
        const style = getComputedStyle(button);
        return { label: button.textContent.trim(), ratio: ratio(style.color, style.backgroundColor), color: style.color, background: style.backgroundColor };
      }),
      focus: { color: getComputedStyle(input).outlineColor, width: getComputedStyle(input).outlineWidth,
        ratio: ratio(getComputedStyle(input).outlineColor, getComputedStyle(document.querySelector('#modal-card')).backgroundColor) }
    };
  });
  assert.ok(contrast.title.ratio >= 4.5, JSON.stringify(contrast.title));
  assert.ok(contrast.label.ratio >= 4.5, JSON.stringify(contrast.label));
  assert.ok(contrast.input.ratio >= 4.5, JSON.stringify(contrast.input));
  assert.ok(contrast.buttons.length >= 2 && contrast.buttons.every(button => button.ratio >= 4.5), JSON.stringify(contrast.buttons));
  assert.ok(parseFloat(contrast.focus.width) >= 3 && contrast.focus.ratio >= 3, JSON.stringify(contrast.focus));
  t.diagnostic(JSON.stringify({ title: contrast.title.ratio, label: contrast.label.ratio,
    input: contrast.input.ratio, buttons: contrast.buttons.map(button => [button.label, button.ratio]), focus: contrast.focus.ratio }));
  await page.keyboard.press('Escape');
  await page.locator('[data-tab="playlists"]').click();
  await page.locator('[data-action="open-playlist"][data-id="ensayo"]').click();
  await page.locator('#pl-actions [data-action="pl-add-songs"]').click();
  await page.waitForFunction(() => getComputedStyle(document.querySelector('#modal-card')).transform === 'none');
  const placeholder = await page.evaluate(() => {
    function luminance(color) {
      const channels = String(color).match(/[\d.]+/g).slice(0, 3).map(Number).map(function (value) {
        value /= 255;
        return value <= 0.04045 ? value / 12.92 : Math.pow((value + 0.055) / 1.055, 2.4);
      });
      return channels[0] * 0.2126 + channels[1] * 0.7152 + channels[2] * 0.0722;
    }
    const input = document.querySelector('#pl-picker-search');
    const foreground = getComputedStyle(input, '::placeholder').color;
    const background = getComputedStyle(input).backgroundColor;
    const values = [luminance(foreground), luminance(background)].sort(function (a, b) { return b - a; });
    return { foreground, background, ratio: (values[0] + 0.05) / (values[1] + 0.05) };
  });
  assert.ok(placeholder.ratio >= 4.5, JSON.stringify(placeholder));
  t.diagnostic('selector placeholder ' + placeholder.ratio.toFixed(2) + ':1');
  await page.keyboard.press('Escape');
});

test('Q6 · la hoja nativa mantiene el foco dentro tras Tab y Shift+Tab en altura reducida', async t => {
  const { page } = await openApp(t, { width: 390, height: 844 });
  await page.locator('[data-tab="playlists"]').click();
  await page.locator('[data-action="open-playlist"][data-id="ensayo"]').click();
  await page.locator('#pl-actions [data-action="pl-add-songs"]').click();
  await page.setViewportSize({ width: 320, height: 340 });
  await page.keyboard.press('Shift+Tab');
  const reverseFocus = await page.evaluate(() => ({
    id: document.activeElement.id,
    action: document.activeElement.getAttribute('data-m'),
    inside: document.querySelector('#modal').contains(document.activeElement)
  }));
  await page.keyboard.press('Tab');
  const forwardFocus = await page.evaluate(() => ({
    id: document.activeElement.id,
    inside: document.querySelector('#modal').contains(document.activeElement)
  }));
  t.diagnostic(JSON.stringify({ reverseFocus, forwardFocus }));
  assert.equal(reverseFocus.action, 'cancel');
  assert.equal(forwardFocus.inside, true);
  await page.keyboard.press('Escape');
});

test('Q15 · las hojas conservan límites, acciones fijas y niveles en tamaños representativos', async t => {
  const { page } = await openApp(t);
  await page.locator('[data-tab="library"]').click();
  for (const viewport of viewportSet) {
    await page.setViewportSize(viewport);
    await page.locator('[data-action="add-song"]').click();
    await page.waitForFunction(() => getComputedStyle(document.querySelector('#modal-card')).transform === 'none');
    const geometry = await page.evaluate(() => {
      const card = document.querySelector('#modal-card').getBoundingClientRect();
      const head = document.querySelector('.sheet-header').getBoundingClientRect();
      const footer = document.querySelector('#modal-footer').getBoundingClientRect();
      return {
        card: { top: card.top, right: card.right, bottom: card.bottom, height: card.height },
        head: { top: head.top, bottom: head.bottom },
        footer: { top: footer.top, bottom: footer.bottom, height: footer.height },
        actions: [...document.querySelectorAll('#modal-footer button')].map(button => {
          const rect = button.getBoundingClientRect();
          return { top: rect.top, right: rect.right, bottom: rect.bottom, width: rect.width, hidden: button.hidden };
        }),
        width: innerWidth, height: innerHeight
      };
    });
    if (viewport.width === 390 && viewport.height === 844) t.diagnostic('sheet 390x844 ' + JSON.stringify(geometry));
    assert.ok(geometry.card.top >= -1 && geometry.card.right <= geometry.width + 1 && geometry.card.bottom <= geometry.height + 1,
      JSON.stringify({ viewport, geometry }));
    assert.ok(geometry.head.bottom <= geometry.footer.top + 1 && geometry.footer.bottom <= geometry.card.bottom + 1,
      JSON.stringify({ viewport, geometry }));
    assert.ok(geometry.actions.length && geometry.actions.every(action => action.hidden ||
      action.top >= 0 && action.right <= geometry.width + 1 && action.bottom <= geometry.height + 1),
      JSON.stringify({ viewport, geometry }));
    assert.ok(geometry.actions.every(action => action.hidden ||
      action.top >= geometry.footer.top - 1 && action.bottom <= geometry.footer.bottom + 1),
      'sheet footer must not clip its actions: ' + JSON.stringify({ viewport, geometry }));
    if (viewport.width === 390 && viewport.height === 844) {
      await capture(page, '2-3-form');
      const compactHeight = geometry.card.height;
      assert.ok(Math.abs(compactHeight - viewport.height * 0.70) < 2, JSON.stringify({ compactHeight, viewport }));
      await page.locator('[data-sheet-toggle]').click();
      await page.waitForFunction(() => Math.abs(document.querySelector('#modal-card').getBoundingClientRect().height - innerHeight * 0.94) < 2);
      const expandedHeight = await page.locator('#modal-card').evaluate(node => node.getBoundingClientRect().height);
      assert.ok(expandedHeight > compactHeight, JSON.stringify({ compactHeight, expandedHeight }));
      assert.ok(Math.abs(expandedHeight - viewport.height * 0.94) < 2, JSON.stringify({ expandedHeight, viewport }));
      assert.equal(await page.locator('[data-sheet-toggle]').getAttribute('aria-label'), 'Contraer hoja');
      await page.locator('[data-sheet-toggle]').click();
    }
    if (viewport.height === 320) assert.ok(geometry.card.height >= 319, JSON.stringify({ viewport, geometry }));
    await page.keyboard.press('Escape');
    await page.locator('[data-action="add-song"]:focus').waitFor();
  }
  await page.setViewportSize({ width: 390, height: 844 });
  await page.locator('[data-tab="playlists"]').click();
  await page.locator('[data-action="open-playlist"][data-id="ensayo"]').click();
  await page.locator('#pl-actions [data-action="pl-add-songs"]').click();
  await page.waitForFunction(() => getComputedStyle(document.querySelector('#modal-card')).transform === 'none');
  await capture(page, '2-3-selector');
  const selectorMetrics = await page.locator('#modal-card').evaluate(node => ({ height: node.getBoundingClientRect().height, level: node.getAttribute('data-sheet-level'), style: node.style.cssText }));
  const selectorHeight = selectorMetrics.height;
  assert.ok(Math.abs(selectorHeight - 844 * 0.70) < 2, JSON.stringify({ selectorMetrics }));
  await page.locator('[data-sheet-toggle]').click();
  await page.waitForFunction(() => Math.abs(document.querySelector('#modal-card').getBoundingClientRect().height - innerHeight * 0.94) < 2);
  const expandedSelectorHeight = await page.locator('#modal-card').evaluate(node => node.getBoundingClientRect().height);
  assert.ok(Math.abs(expandedSelectorHeight - 844 * 0.94) < 2, JSON.stringify({ expandedSelectorHeight }));
  await page.keyboard.press('Escape');
  await page.locator('#pl-actions [data-action="pl-add-songs"]:focus').waitFor();
  await page.locator('[data-tab="library"]').click();
  await page.locator('[data-action="song-menu"][data-id="luz"]').click();
  await page.waitForFunction(() => getComputedStyle(document.querySelector('#modal-card')).transform === 'none');
  await capture(page, '2-3-menu');
  const menuHeight = await page.locator('#modal-card').evaluate(node => node.getBoundingClientRect().height);
  assert.ok(menuHeight <= 844 * 0.60 + 1, JSON.stringify({ menuHeight }));
  await page.keyboard.press('Escape');
});

test('revisión 2.3 · close nativo tardío respeta la hoja reabierta', async t => {
  const { page } = await openApp(t);
  await page.locator('[data-tab="library"]').click();
  await page.locator('[data-action="add-song"]').click();
  const state = await page.evaluate(async () => {
    const dialog = document.getElementById('modal');
    const close = new Promise(resolve => dialog.addEventListener('close', resolve, { once: true }));
    dialog.querySelector('[data-m="cancel"]').click();
    document.querySelector('[data-action="add-song"]').click();
    document.getElementById('f-title').value = 'Sucesor';
    await close;
    return { open: dialog.open, draft: document.getElementById('f-title')?.value };
  });
  assert.deepEqual(state, { open: true, draft: 'Sucesor' });
  await page.evaluate(() => document.getElementById('modal').close());
  await page.locator('#f-title').waitFor({ state: 'detached' });
  await page.locator('[data-action="add-song"]:focus').waitFor();
  assert.equal(await page.locator('#f-title').count(), 0);
});

test('revisión 2.3 · reemplazar durante el arrastre invalida la suelta anterior', async t => {
  const { page } = await openApp(t);
  await page.locator('[data-tab="library"]').click();
  await page.locator('[data-action="song-menu"][data-id="luz"]').click();
  const result = await page.evaluate(() => {
    const handle = document.querySelector('[data-sheet-handle]');
    handle.dispatchEvent(new MouseEvent('mousedown', { bubbles: true, clientX: 50, clientY: 50 }));
    window.dispatchEvent(new MouseEvent('mousemove', { clientX: 50, clientY: 300 }));
    document.querySelector('[data-m="edit"]').click();
    window.dispatchEvent(new MouseEvent('mouseup', { clientX: 50, clientY: 800 }));
    const panel = document.getElementById('modal-card');
    return { open: document.getElementById('modal').open, dragging: panel.classList.contains('sheet-dragging'),
      draft: document.getElementById('f-title')?.value };
  });
  assert.deepEqual(result, { open: true, dragging: false, draft: sample.songs[0].title });
});

test('revisión 2.3 · fallback conjunto cubre el viewport y encierra el foco sin inert', async t => {
  const { page } = await openApp(t, { width: 568, height: 320 });
  await page.route('**/css/sheets.css', async route => {
    const response = await route.fetch();
    await route.fulfill({ response, body: (await response.text()).replace(/\binset:\s*0\s*;/g, '') });
  });
  await page.reload();
  await page.evaluate(() => {
    HTMLDialogElement.prototype.showModal = undefined;
    HTMLDialogElement.prototype.close = undefined;
    delete HTMLElement.prototype.inert;
    Object.defineProperty(window, 'visualViewport', { value: undefined, configurable: true });
    Element.prototype.animate = undefined;
  });
  await page.locator('[data-tab="library"]').click();
  await page.locator('[data-action="add-song"]').click();
  assert.equal(await page.getByRole('dialog', { name: 'Nueva canción' }).count(), 1);
  const rect = await page.locator('#modal').evaluate(node => {
    const box = node.getBoundingClientRect();
    return { top: box.top, left: box.left, right: box.right, bottom: box.bottom };
  });
  assert.deepEqual(rect, { top: 0, left: 0, right: 568, bottom: 320 });
  await page.evaluate(() => document.querySelector('[data-tab="metro"]').focus());
  assert.equal(await page.evaluate(() => document.getElementById('modal-card').contains(document.activeElement)), true);
  await page.keyboard.press('Escape');
  await page.locator('[data-action="add-song"]:focus').waitFor();
});

test('revisión 2.3 · teclado simulado y texto al 200% mantienen Detener, Cancelar y Guardar alcanzables', async t => {
  const { page } = await openApp(t, { width: 320, height: 568 });
  await page.evaluate(() => {
    Object.defineProperty(window, 'visualViewport', { value: { scale: 1, height: 190, offsetTop: 30 }, configurable: true });
    window.AudioContext = function () {
      return { state: 'running', currentTime: 0,
        createGain: () => ({ gain: { setValueAtTime() {}, exponentialRampToValueAtTime() {} }, connect() {}, disconnect() {} }),
        createOscillator: () => ({ frequency: {}, connect() {}, disconnect() {}, start() {}, stop() {} })
      };
    };
  });
  await page.addStyleTag({ content: '#modal-card #modal-title {font-size:38px} #modal-card .btn, #modal-stop {font-size:28px}' });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.locator('#btn-play').click();
  await page.locator('[data-tab="library"]').click();
  await page.locator('[data-action="add-song"]').click();
  const geometry = await page.evaluate(() => {
    const panel = document.querySelector('#modal-card');
    return ['#modal-stop', '[data-m="cancel"]', '[data-m="ok"]'].map(selector => {
      const button = panel.querySelector(selector);
      button.scrollIntoView({ block: 'nearest' });
      const rect = button.getBoundingClientRect();
      const hit = document.elementFromPoint(rect.x + rect.width / 2, rect.y + rect.height / 2);
      return { selector, reachable: rect.top >= 30 && rect.bottom <= 220 && button.contains(hit) };
    });
  });
  assert.ok(geometry.every(button => button.reachable), JSON.stringify(geometry));
});

test('revisión 2.3 · expandir confirma la altura final antes de animar solo transform', async t => {
  const { page } = await openApp(t, { width: 390, height: 844 }, false, false,
    { prefs: { motion: { profile: 'full' } } });
  await page.locator('[data-tab="library"]').click();
  await page.locator('[data-action="add-song"]').click();
  await page.waitForFunction(() => document.getElementById('modal-card').style.transform === '');
  const expanded = await page.evaluate(async () => {
    const panel = document.getElementById('modal-card');
    panel.querySelector('[data-sheet-toggle]').click();
    const initial = panel.offsetHeight;
    await new Promise(requestAnimationFrame);
    return { initial, height: panel.offsetHeight, transition: panel.style.transitionProperty };
  });
  assert.equal(expanded.initial, Math.round(844 * 0.94));
  assert.equal(expanded.height, expanded.initial);
  assert.equal(expanded.transition, 'transform');
});
