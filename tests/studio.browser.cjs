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
      const body = await readFile(filename);
      response.writeHead(200, { 'Content-Type': mime[path.extname(filename)] || 'application/octet-stream' }).end(body);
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
  const context = await browser.newContext({ viewport, screen: viewport, deviceScaleFactor: 1, serviceWorkers: 'block' });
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

test('los viewports Q15 mantienen las dimensiones de estructura del corte anterior', async t => {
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
    const intrinsicContentHeightChanges = [];
    for (let index = 0; index < baseline.length; index++) {
      assert.deepEqual(observed[index].viewport, baseline[index].viewport);
      for (const selector of Object.keys(baseline[index]).filter(key => key.startsWith('#') || key.startsWith('.'))) {
        const before = baseline[index][selector];
        const after = observed[index][selector];
        assert.ok(after, `${selector} remains present at ${JSON.stringify(viewportSet[index])}`);
        for (const key of ['x', 'y', 'width', 'height']) {
          if (selector === '.view.active' && key === 'height') {
            const delta = Number((after[key] - before[key]).toFixed(2));
            if (Math.abs(delta) > 2) {
              intrinsicContentHeightChanges.push({ viewport: viewportSet[index], before: before[key], after: after[key], delta });
            }
            continue;
          }
          if (Math.abs(after[key] - before[key]) > 2) {
            differences.push(`${JSON.stringify(viewportSet[index])} ${selector}.${key} ${before[key]}→${after[key]}`);
          }
        }
      }
    }
    assert.deepEqual(differences, [], `layout differences from the 1.1 baseline: ${differences.join('; ')}`);
    assert.ok(intrinsicContentHeightChanges.every(change => Math.abs(change.delta) <= 24),
      `content height changes stay within one text line: ${JSON.stringify(intrinsicContentHeightChanges)}`);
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
    SetlistFeedback.setAdapter({ impact(style, kind, bpm) {
      if (kind === 'dial') impacts.push({ at: performance.now(), style, bpm });
    } });
    const wheel = document.getElementById('wheel');
    const rect = wheel.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const radius = rect.width * 0.34;
    wheel.dispatchEvent(new MouseEvent('mousedown', { bubbles: true, clientX: cx + radius, clientY: cy }));
    for (let degrees = 3; degrees <= 36; degrees += 3) {
      const radians = degrees * Math.PI / 180;
      document.dispatchEvent(new MouseEvent('mousemove', {
        bubbles: true,
        clientX: cx + radius * Math.cos(radians),
        clientY: cy + radius * Math.sin(radians)
      }));
    }
    document.dispatchEvent(new MouseEvent('mouseup', { bubbles: true, clientX: cx, clientY: cy }));
    await new Promise(resolve => setTimeout(resolve, 85));
    wheel.dispatchEvent(new WheelEvent('wheel', { bubbles: true, cancelable: true, deltaY: -1 }));
    return { impacts, bpm: document.getElementById('bpm-val').textContent };
  });
  assert.equal(result.bpm, '113');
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
