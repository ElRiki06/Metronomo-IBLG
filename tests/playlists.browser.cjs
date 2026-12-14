'use strict';

// Run with node --test. If Playwright is installed outside the project,
// set SETLIST_PLAYWRIGHT to the path of its package directory.
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { createServer } = require('node:http');
const { readFile } = require('node:fs/promises');
const path = require('node:path');
const playwright = require(process.env.SETLIST_PLAYWRIGHT || 'playwright');
const root = path.resolve(__dirname, '../www');
const mime = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.wasm': 'application/wasm', '.woff2': 'font/woff2' };
const sample = [
  { id: 'luz', title: 'Luz de domingo', artist: 'Los Ríos', bpm: 96, beats: 4 },
  { id: 'ruta', title: 'Ruta al sur', artist: 'Mar de Fondo', bpm: 132, beats: 3 },
  { id: 'sombra', title: 'Sombra azul', artist: 'Proyecto Nocturno', bpm: 108, beats: 6 }
];
const rehearsal = { id: 'ensayo', name: 'Ensayo de viernes', songIds: sample.map(song => song.id) };
const options = { songs: sample, playlists: [rehearsal] };
const key = 'setlisttempo.v1';
let browser, server, url;

before(async () => {
  server = createServer(async (request, response) => {
    const pathname = new URL(request.url, 'http://localhost').pathname;
    const filename = path.join(root, pathname === '/' ? 'index.html' : pathname);
    if (!filename.startsWith(root + path.sep)) { response.writeHead(403).end(); return; }
    try {
      const body = await readFile(filename);
      response.writeHead(200, { 'Content-Type': mime[path.extname(filename)] || 'application/octet-stream' }).end(body);
    } catch { response.writeHead(404).end(); }
  });
  await new Promise((resolve, reject) => { server.once('error', reject); server.listen(0, '127.0.0.1', resolve); });
  url = `http://127.0.0.1:${server.address().port}`;
  const engine = process.env.SETLIST_ENGINE || 'chromium';
  browser = await playwright[engine].launch(process.env.SETLIST_CHROME ? { channel: 'chrome' } : {});
});
after(async () => { await browser?.close(); if (server?.listening) await new Promise(resolve => server.close(resolve)); });

async function session(t, data = options, contextOptions = {}, setup) {
  const viewport = { width: 390, height: 844 };
  const context = await browser.newContext({
    ...playwright.devices['iPhone 14'], viewport, screen: viewport, ...contextOptions, serviceWorkers: 'block'
  });
  t.after(() => context.close());
  await context.route('**/*', route =>
    new URL(route.request().url()).origin === url ? route.continue() : route.abort());
  await context.addInitScript(({ key, data }) => {
    if (data !== null && !localStorage.getItem(key)) localStorage.setItem(key, JSON.stringify(data));
  }, { key, data });
  if (setup) await context.addInitScript(setup);
  const page = await context.newPage();
  page.setDefaultTimeout(1600);
  await page.goto(url);
  await tab(page, 'playlists');
  return page;
}
const tab = (page, name) => page.locator(`[data-tab="${name}"]`).click();
const button = (page, name) => page.getByRole('button', { name, exact: true });
const open = (page, name = rehearsal.name) => page.getByRole('button', { name: new RegExp(`^${name}`) }).click();
const saved = page => page.evaluate(key => JSON.parse(localStorage.getItem(key)), key);
const order = async (page, id = rehearsal.id) => (await saved(page)).playlists.find(list => list.id === id).songIds;
const capture = (page, name) => process.env.SETLIST_CAPTURES && page.screenshot({ path: path.join(process.env.SETLIST_CAPTURES, `${name}.png`), scale: 'css' });
const search = page => page.getByRole('searchbox', { name: 'Buscar por título o artista' });
const scroll = page => page.locator('#main').evaluate(el => el.scrollTop);
const focused = locator => locator.evaluate(el => el === document.activeElement);
const songOptions = (page, id) => page.locator('#song-list [data-action="song-menu"][data-id="' + id + '"]');

test('guardar desde Biblioteca devuelve el foco al botón de la canción renderizada', async t => {
  const page = await session(t);
  await tab(page, 'library');
  const trigger = songOptions(page, 'ruta');
  await trigger.press('Enter');
  await button(page, 'Editar').click();
  await page.locator('#f-title').fill('Ruta del ensayo');
  await button(page, 'Guardar').click();
  assert.equal(await page.getByText('Ruta del ensayo', { exact: true }).isVisible(), true);
  assert.equal(await focused(trigger), true);
});

test('eliminar desde Biblioteca devuelve el foco a una acción disponible', async t => {
  const page = await session(t);
  await tab(page, 'library');
  await songOptions(page, 'ruta').press('Enter');
  await button(page, 'Eliminar').click();
  await button(page, 'Eliminar').click();
  assert.equal(await songOptions(page, 'ruta').count(), 0);
  assert.equal(await focused(button(page, '+ Canción')), true);
});

test('el selector filtrado encierra el foco aunque todas las canciones estén ocultas', async t => {
  const page = await session(t, { ...options, playlists: [{ ...rehearsal, songIds: [] }] });
  await open(page);
  await button(page, 'Agregar canciones').click();
  await page.getByRole('checkbox', { name: /Luz de domingo/ }).check();
  await search(page).fill('inexistente');
  await page.keyboard.press('Shift+Tab');
  assert.equal(await focused(button(page, 'Agregar 1 canción')), true);
  await page.keyboard.press('Tab');
  assert.equal(await focused(search(page)), true);
});

test('crear, renombrar y escribir el nombre de una copia admiten nombres repetidos', async t => {
  const page = await session(t);
  await button(page, '+ Nueva').click();
  await page.getByLabel('Nombre').fill(rehearsal.name);
  await button(page, 'Crear').click();
  await button(page, 'Opciones de playlist').click();
  await button(page, 'Renombrar').click();
  await page.getByLabel('Nombre').fill(rehearsal.name.toUpperCase());
  await button(page, 'Guardar').click();
  await button(page, 'Opciones de playlist').click();
  await button(page, 'Duplicar playlist').click();
  assert.equal(await page.getByLabel('Nombre').inputValue(), 'ENSAYO DE VIERNES (copia)');
  await page.getByLabel('Nombre').fill(rehearsal.name);
  await button(page, 'Duplicar').click();
  assert.deepEqual((await saved(page)).playlists.map(pl => pl.name),
    [rehearsal.name, rehearsal.name.toUpperCase(), rehearsal.name]);
});

test('Deshacer no recupera una canción eliminada de Biblioteca y reimportada con el mismo ID', async t => {
  const page = await session(t);
  await open(page);
  await button(page, 'Abrir en metrónomo').click();
  await tab(page, 'playlists');
  await button(page, 'Editar').click();
  await button(page, 'Quitar Luz de domingo').click();
  await tab(page, 'library');
  await songOptions(page, 'luz').click();
  await button(page, 'Eliminar').click();
  await button(page, 'Eliminar').click();
  await button(page, 'Respaldo').click();
  await page.locator('#f-backup').fill(JSON.stringify({ songs: [{ ...sample[0], title: 'Nueva canción' }] }));
  await button(page, 'Importar').click();
  await tab(page, 'playlists');
  assert.equal(await button(page, 'Deshacer').count(), 0);
  assert.deepEqual(await order(page), ['ruta', 'sombra']);
  await tab(page, 'metro');
  assert.equal(await page.locator('#now-title').textContent(), 'Tempo libre');
  assert.equal(await page.locator('#listbar').isVisible(), false);
});

test('Deshacer restaura una aparición repetida de un respaldo anterior', async t => {
  const page = await session(t, { ...options, playlists: [{ ...rehearsal, songIds: ['luz', 'ruta', 'luz', 'sombra'] }] });
  await open(page);
  await button(page, 'Abrir en metrónomo').click();
  await page.locator('#btn-next').click();
  await page.locator('#btn-next').click();
  await tab(page, 'playlists');
  await button(page, 'Editar').click();
  await button(page, 'Quitar Luz de domingo').first().click();
  await button(page, 'Deshacer').click();
  assert.deepEqual(await order(page), ['luz', 'ruta', 'luz', 'sombra']);
  await tab(page, 'metro');
  assert.equal(await page.locator('#listbar-pos').textContent(), '3 de 4');
});

test('Deshacer mantiene la posición cuando la canción siguiente aparece más de una vez', async t => {
  const ids = ['luz', 'ruta', 'luz', 'sombra', 'luz'];
  const page = await session(t, { ...options, playlists: [{ ...rehearsal, songIds: ids }] });
  await open(page);
  await button(page, 'Editar').click();
  await button(page, 'Quitar Sombra azul').click();
  await button(page, 'Deshacer').click();
  assert.deepEqual(await order(page), ids);
});

test('los modales de BPM, canción y respaldo recuperan el control que los abrió', async t => {
  const page = await session(t);
  await tab(page, 'metro');
  const bpm = button(page, 'Escribir BPM');
  await bpm.evaluate(el => el.click());
  await page.locator('#f-bpm').fill('126');
  await button(page, 'Aplicar').click();
  assert.equal(await page.locator('#bpm-val').textContent(), '126');
  assert.equal(await focused(bpm), true);
  await tab(page, 'library');
  const add = button(page, '+ Canción');
  await add.evaluate(el => el.click());
  await page.locator('#f-title').fill('Prueba de Biblioteca');
  await button(page, 'Guardar').click();
  assert.equal(await page.getByText('Prueba de Biblioteca', { exact: true }).isVisible(), true);
  assert.equal(await focused(add), true);
  const song = songOptions(page, 'ruta');
  await song.evaluate(el => el.click());
  await button(page, 'Editar').click();
  await page.keyboard.press('Escape');
  assert.equal(await focused(song), true);
  const backup = button(page, 'Respaldo');
  await backup.evaluate(el => el.click());
  await page.locator('#f-backup').fill('{');
  await button(page, 'Importar').click();
  assert.match(await page.locator('#f-err').textContent(), /respaldo válido/);
  await button(page, 'Cerrar').click();
  assert.equal(await focused(backup), true);
});

test('índice y detalle vacíos ofrecen una acción única y regreso desde Biblioteca', async t => {
  const page = await session(t, null);
  assert.equal(await page.getByRole('heading', { name: 'Tu primer repertorio' }).count(), 1);
  assert.equal(await button(page, '+ Nueva').count(), 0);
  await capture(page, '01-indice-vacio');
  await button(page, 'Crear playlist').click();
  await page.getByLabel('Nombre').fill(rehearsal.name);
  await button(page, 'Crear').click();
  assert.equal(await page.getByRole('heading', { name: 'Agrega tu primera canción' }).count(), 1);
  assert.equal(await button(page, 'Abrir en metrónomo').count(), 0);
  await button(page, 'Ir a Biblioteca').click();
  assert.equal(await page.getByRole('heading', { name: 'Biblioteca' }).count(), 1);
  await tab(page, 'playlists');
  assert.equal(await page.locator('#pl-title').textContent(), rehearsal.name);
  await button(page, 'Opciones de playlist').click();
  await button(page, 'Renombrar').click();
  await page.getByLabel('Nombre').fill('Ensayo acústico');
  await page.getByLabel('Nombre').press('Enter');
  assert.equal(await page.locator('#pl-title').textContent(), 'Ensayo acústico');
  await button(page, 'Opciones de playlist').click();
  await button(page, 'Eliminar playlist').click();
  await button(page, 'Eliminar').click();
  assert.equal((await saved(page)).playlists.length, 0);
});

test('las tarjetas abren con teclado y el detalle distingue la canción cargada', async t => {
  const page = await session(t);
  const card = page.getByRole('button', { name: /^Ensayo de viernes/ });
  assert.match(await card.textContent(), /3 canciones.*96–132 BPM/s);
  await capture(page, '02-indice-poblado');
  await card.press('Enter');
  assert.equal(await button(page, 'Subir Luz de domingo').count(), 0);
  await button(page, 'Abrir en metrónomo').click();
  assert.equal(await page.locator('#now-title').textContent(), sample[0].title);
  assert.match(await page.locator('#btn-play').textContent(), /Iniciar/);
  await tab(page, 'playlists');
  assert.match(await page.locator('[aria-current="true"]').textContent(), /Luz de domingo.*Cargada en el metrónomo/s);
  await capture(page, '04-detalle-normal');
});

test('la canción cargada desde Biblioteca también se reconoce dentro de la playlist', async t => {
  const page = await session(t);
  await tab(page, 'library');
  await page.locator('#song-list [data-action="load-song"][data-id="ruta"]').click();
  await tab(page, 'playlists');
  await open(page);
  assert.match(await page.locator('#pl-songs [aria-current="true"]').textContent(), /Ruta al sur.*Cargada en el metrónomo/s);
  assert.equal(await page.locator('#listbar').isVisible(), false);
});

test('el selector conserva selecciones entre filtros, no duplica y cancela sin guardar', async t => {
  const data = { ...options, playlists: [{ ...rehearsal, songIds: [] }] };
  const page = await session(t, data);
  await open(page);
  await capture(page, '03-detalle-vacio');
  await button(page, 'Agregar canciones').click();
  await page.getByRole('checkbox', { name: /Luz de domingo/ }).check();
  await button(page, 'Agregar 1 canción').click();
  assert.match(await page.locator('#pl-meta').textContent(), /1 canción.*96 BPM/s);
  await button(page, 'Agregar canciones').click();
  assert.equal(await page.getByRole('dialog').count(), 1);
  assert.equal(await page.getByRole('checkbox', { name: /Luz de domingo/ }).isDisabled(), true);
  assert.equal(await button(page, 'Agregar 0 canciones').isDisabled(), true);
  await page.getByRole('checkbox', { name: /Ruta al sur/ }).check();
  await page.keyboard.press('Escape');
  assert.deepEqual(await order(page), ['luz']);
  await button(page, 'Agregar canciones').click();
  assert.equal(await page.getByRole('checkbox', { name: /Ruta al sur/ }).isChecked(), false);
  await search(page).fill('mar de fondo');
  await page.getByRole('checkbox', { name: /Ruta al sur/ }).check();
  await search(page).fill('sombra');
  await page.getByRole('checkbox', { name: /Sombra azul/ }).check();
  await search(page).fill('inexistente');
  assert.equal(await page.getByText('Sin coincidencias').isVisible(), true);
  await search(page).fill('');
  await capture(page, '07-selector');
  await button(page, 'Agregar 2 canciones').click();
  assert.deepEqual(await order(page), ['luz', 'ruta', 'sombra']);
  await button(page, 'Agregar canciones').click();
  await page.keyboard.press('Escape');
  assert.deepEqual(await order(page), ['luz', 'ruta', 'sombra']);
  assert.equal(await button(page, 'Agregar canciones').evaluate(el => el === document.activeElement), true);
});

test('cada copia tiene nombre único, identificador propio y referencias independientes', async t => {
  const page = await session(t);
  await open(page);
  async function duplicate(name) {
    await button(page, 'Opciones de playlist').click();
    await button(page, 'Duplicar playlist').click();
    assert.equal(await page.getByLabel('Nombre').inputValue(), name);
    await button(page, 'Duplicar').click();
    assert.equal(await page.locator('#pl-title').textContent(), name);
  }
  await duplicate('Ensayo de viernes (copia)');
  await button(page, 'Editar').click();
  await button(page, 'Quitar Ruta al sur').click();
  const data = await saved(page);
  assert.deepEqual(data.playlists[0].songIds, ['luz', 'ruta', 'sombra']);
  assert.deepEqual(data.playlists[1].songIds, ['luz', 'sombra']);
  assert.notEqual(data.playlists[0].id, data.playlists[1].id);
  assert.equal(data.songs.length, 3);
  await page.locator('[data-action="pl-back"]').click();
  await page.getByRole('button', { name: /^Ensayo de viernes 3/ }).click();
  await duplicate('Ensayo de viernes (copia 2)');
});

test('flechas y arrastre actualizan el orden persistido y cancelar revierte la vista previa', async t => {
  const page = await session(t);
  await open(page);
  await button(page, 'Abrir en metrónomo').click();
  await page.locator('#btn-next').click();
  await tab(page, 'playlists');
  await button(page, 'Editar').click();
  assert.equal(await button(page, 'Subir Luz de domingo').isDisabled(), true);
  assert.equal(await button(page, 'Bajar Sombra azul').isDisabled(), true);
  await capture(page, '05-edicion');
  await page.locator('#pl-songs').getByText('Ruta al sur', { exact: true }).click();
  assert.equal(await page.locator('#view-playlists').isVisible(), true);
  await button(page, 'Bajar Luz de domingo').click();
  assert.deepEqual(await order(page), ['ruta', 'luz', 'sombra']);
  async function drag() {
    const from = await page.locator('.pl-drag-handle').nth(0).boundingBox();
    const firstRow = await page.locator('#pl-songs > li').first().boundingBox();
    const lastRow = await page.locator('#pl-songs > li').last().boundingBox();
    const distance = lastRow.y + lastRow.height / 2 - (firstRow.y + firstRow.height / 2);
    await page.mouse.move(from.x + 14, from.y + 20);
    await page.mouse.down();
    await page.mouse.move(from.x + 14, from.y + 20 + distance + 8, { steps: 12 });
    await page.locator('.pl-dragging').waitFor();
    await page.waitForFunction(() => document.querySelector('#pl-songs').lastElementChild.classList.contains('pl-drag-source'));
  }
  await drag();
  await capture(page, '06-arrastre');
  assert.deepEqual(await order(page), ['ruta', 'luz', 'sombra']);
  await page.keyboard.press('Escape');
  await page.mouse.up();
  assert.deepEqual(await order(page), ['ruta', 'luz', 'sombra']);
  await drag();
  await page.mouse.move(1, 1);
  await page.mouse.up();
  assert.deepEqual(await order(page), ['ruta', 'luz', 'sombra']);
  await drag();
  await page.mouse.up();
  assert.deepEqual(await order(page), ['luz', 'sombra', 'ruta']);
  await tab(page, 'metro');
  assert.equal(await page.locator('#now-title').textContent(), 'Ruta al sur');
  assert.equal(await page.locator('#listbar-pos').textContent(), '3 de 3');
  await page.reload();
  await tab(page, 'playlists');
  await open(page);
  assert.deepEqual(await page.locator('#pl-songs .row-title').allTextContents(), ['Luz de domingo', 'Sombra azul', 'Ruta al sur']);
});

test('importar un respaldo aditivo conserva el detalle, el scroll, Deshacer y la canción cargada', async t => {
  const songs = Array.from({ length: 24 }, (_, i) => ({ ...sample[0], id: 'tema-' + i, title: 'Tema ' + i }));
  const ids = songs.map(song => song.id);
  const page = await session(t, { songs, playlists: [{ ...rehearsal, songIds: ids }] });
  await open(page);
  await button(page, 'Abrir en metrónomo').click();
  await tab(page, 'playlists');
  await button(page, 'Editar').click();
  await button(page, 'Quitar Tema 0').click();
  await page.locator('#main').evaluate(el => { el.scrollTop = 500; });
  await tab(page, 'library');
  await button(page, 'Respaldo').click();
  await page.locator('#f-backup').fill(JSON.stringify({
    songs: [{ ...songs[0], title: 'Otro título' }, sample[0]],
    playlists: [{ ...rehearsal, songIds: ['luz'] }]
  }));
  await button(page, 'Importar').click();
  assert.match(await page.locator('#f-err').textContent(), /Conflictos de ID: 2/);
  await button(page, 'Confirmar importación').click();
  assert.equal(await focused(button(page, 'Respaldo')), true);
  await tab(page, 'playlists');
  assert.equal(await scroll(page), 500);
  assert.deepEqual(await order(page), ids.slice(1));
  await button(page, 'Deshacer').click();
  await tab(page, 'metro');
  assert.equal(await page.locator('#now-title').textContent(), 'Tema 0');
  assert.equal(await page.locator('#listbar-pos').textContent(), '1 de 24');
});

test('retirar y deshacer conservan la biblioteca, la posición y el contexto activo', async t => {
  const page = await session(t);
  await open(page);
  await button(page, 'Abrir en metrónomo').click();
  await tab(page, 'playlists');
  await button(page, 'Editar').click();
  await button(page, 'Bajar Luz de domingo').click();
  await tab(page, 'metro');
  assert.equal(await page.locator('#listbar-pos').textContent(), '2 de 3');
  await page.locator('#btn-prev').click();
  assert.equal(await page.locator('#now-title').textContent(), 'Ruta al sur');
  await page.locator('#btn-next').click();
  assert.equal(await page.locator('#now-title').textContent(), 'Luz de domingo');
  await tab(page, 'playlists');
  await button(page, 'Quitar Luz de domingo').click();
  await tab(page, 'metro');
  assert.equal(await page.locator('#listbar').isVisible(), false);
  assert.equal(await page.locator('#now-title').textContent(), 'Luz de domingo');
  await tab(page, 'playlists');
  await button(page, 'Quitar Sombra azul').click();
  assert.equal((await saved(page)).songs.length, 3);
  await button(page, 'Deshacer').click();
  await button(page, 'Deshacer').click();
  assert.deepEqual(await order(page), ['ruta', 'luz', 'sombra']);
  await tab(page, 'metro');
  assert.equal(await page.locator('#now-title').textContent(), 'Luz de domingo');
  assert.equal(await page.locator('#listbar-pos').textContent(), '2 de 3');
});

test('restaura el scroll desde el metrónomo y al cerrar el selector', async t => {
  const songs = Array.from({ length: 34 }, (_, i) => ({ ...sample[0], id: `song-${i}`, title: `Canción ${i}` }));
  const page = await session(t, { songs, playlists: [{ ...rehearsal, songIds: songs.map(song => song.id) }] });
  await open(page);
  await button(page, 'Agregar canciones').focus();
  await page.locator('#main').evaluate(el => { el.scrollTop = 650; });
  assert.equal(await scroll(page), 650, 'scroll antes de abrir el selector');
  await page.keyboard.press('Enter');
  await page.getByRole('dialog').waitFor();
  const duringPicker = await scroll(page);
  await page.keyboard.press('Escape');
  assert.equal(await scroll(page), 650, `scroll al cerrar el selector (abierto: ${duringPicker})`);
  const song = page.getByRole('button', { name: /Canción 10\b/ });
  await song.scrollIntoViewIfNeeded();
  const previous = await scroll(page);
  await song.click();
  await tab(page, 'playlists');
  assert.equal(await scroll(page), previous);
});

test('el índice restaura su scroll y Deshacer queda asociado a la playlist de origen', async t => {
  const lists = Array.from({ length: 24 }, (_, i) => ({ ...rehearsal, name: `Ensayo ${i}`, id: `lista-${i}` }));
  const page = await session(t, { ...options, playlists: lists });
  await page.locator('#main').evaluate(el => { el.scrollTop = 930; });
  const initial = await scroll(page);
  await open(page, 'Ensayo 12');
  await button(page, 'Editar').click();
  await button(page, 'Quitar Ruta al sur').click();
  await page.locator('[data-action="pl-back"]').click();
  assert.equal(await scroll(page), initial);
  assert.equal(await button(page, 'Deshacer').count(), 0);
  await open(page, 'Ensayo 13');
  assert.equal(await button(page, 'Deshacer').count(), 0);
  assert.deepEqual(await order(page, 'lista-13'), ['luz', 'ruta', 'sombra']);
  await page.locator('[data-action="pl-back"]').click();
  await open(page, 'Ensayo 12');
  await button(page, 'Editar').click();
  await button(page, 'Bajar Luz de domingo').click();
  await button(page, 'Deshacer').click();
  assert.deepEqual(await order(page, 'lista-12'), ['ruta', 'sombra', 'luz']);
});

test('Deshacer valida que la canción y la playlist todavía existen', async t => {
  const page = await session(t);
  await open(page);
  await button(page, 'Editar').click();
  await button(page, 'Quitar Ruta al sur').click();
  await tab(page, 'library');
  await page.locator('#song-list .row').filter({ hasText: 'Ruta al sur' }).getByRole('button').click();
  await button(page, 'Eliminar').click();
  await button(page, 'Eliminar').click();
  await tab(page, 'playlists');
  assert.equal(await button(page, 'Deshacer').count(), 0);
  assert.deepEqual(await order(page), ['luz', 'sombra']);
  await button(page, 'Quitar Luz de domingo').click();
  await button(page, 'Opciones de playlist').click();
  await button(page, 'Eliminar playlist').click();
  await button(page, 'Eliminar').click();
  assert.equal(await button(page, 'Deshacer').count(), 0);
  assert.equal((await saved(page)).playlists.length, 0);
  assert.equal((await saved(page)).songs.length, 2);
});

test('un respaldo v1 conserva su forma, orden y texto literal al importar y exportar', async t => {
  const page = await session(t, null);
  const title = '<b>Nombre</b> & "comillas"';
  const song = { ...sample[0], id: '__proto__', title, created: 123 };
  const list = { id: 'prueba', name: '<b>Repertorio</b>', songIds: ['__proto__', 'ruta', 'luz'] };
  const backup = { app: 'setlist-tempo', version: 1, songs: [song, sample[1]], playlists: [list] };
  await tab(page, 'library');
  await button(page, 'Respaldo').click();
  await page.locator('#f-backup').fill(JSON.stringify(backup));
  await button(page, 'Importar').click();
  assert.match(await page.locator('#f-err').textContent(), /Referencias ausentes: 1/);
  await button(page, 'Confirmar importación').click();
  await tab(page, 'playlists');
  await page.getByRole('button', { name: /^<b>Repertorio<\/b>/ }).click();
  assert.deepEqual(await page.locator('#pl-songs .row-title').allTextContents(), [title, 'Ruta al sur']);
  assert.equal(await page.locator('#pl-songs b').count(), 0);
  await tab(page, 'library');
  await button(page, 'Respaldo').click();
  const exported = JSON.parse(await page.locator('#f-backup').inputValue());
  assert.deepEqual(Object.keys(exported).sort(), ['app', 'playlists', 'songs', 'version']);
  assert.equal(exported.version, 1);
  assert.deepEqual(exported.playlists, [{ ...list, songIds: ['__proto__', 'ruta'] }]);
  const stored = await saved(page);
  assert.deepEqual(Object.keys(stored).sort(), ['beats', 'bpm', 'playlists', 'songs', 'sound']);
});

test('el diálogo contiene el foco y el selector cabe a cinco anchos móviles y en tablet', async t => {
  const song = { ...sample[0], title: 'A'.repeat(78), artist: 'B'.repeat(78) };
  const page = await session(t, { songs: [song, ...sample.slice(1)], playlists: [{ ...rehearsal, name: 'C'.repeat(60) }] },
    { reducedMotion: 'reduce' });
  for (const width of [320, 360, 390, 430, 520, 768]) {
    await page.setViewportSize({ width, height: 844 });
    assert.equal(await page.locator('#pl-index').evaluate(el => el.scrollWidth <= el.clientWidth), true, `índice a ${width}`);
    await page.locator('.pl-card').click();
    const overflow = await page.locator('#pl-detail').evaluate(el => {
      const limit = el.getBoundingClientRect().right;
      return Array.from(el.querySelectorAll('*')).filter(child => child.getBoundingClientRect().right > limit + 1)
        .map(child => child.className || child.tagName);
    });
    assert.deepEqual(overflow, [], `detalle a ${width}`);
    await button(page, 'Editar').click();
    const targets = await page.locator('#pl-songs button, .pl-drag-handle').evaluateAll(els =>
      els.every(el => el.getBoundingClientRect().width >= 48 && el.getBoundingClientRect().height >= 48));
    assert.equal(targets, true, `controles a ${width}`);
    await button(page, 'Agregar canciones').click();
    await page.setViewportSize({ width, height: 340 });
    await page.waitForFunction(() => {
      const button = document.querySelector('#pl-picker-add').getBoundingClientRect();
      return button.top >= 0 && button.bottom <= 340;
    }, null, { timeout: 1600 });
    await page.keyboard.press('Shift+Tab');
    assert.equal(await button(page, 'Cancelar').evaluate(el => el === document.activeElement), true);
    await page.keyboard.press('Tab');
    assert.equal(await search(page).evaluate(el => el === document.activeElement), true);
    await page.keyboard.press('Escape');
    await page.setViewportSize({ width, height: 844 });
    await page.locator('[data-action="pl-back"]').click();
  }
  assert.doesNotMatch(await page.locator('meta[name="viewport"]').getAttribute('content'), /maximum-scale|user-scalable/);
});

test('el arrastre táctil desplaza la lista larga y touchCancel conserva el orden', { skip: process.env.SETLIST_ENGINE === 'webkit' }, async t => {
  const songs = Array.from({ length: 20 }, (_, i) => ({ ...sample[0], id: `song-${i}`, title: `Canción ${i}` }));
  const ids = songs.map(song => song.id);
  const page = await session(t, { songs, playlists: [{ ...rehearsal, songIds: ids }] });
  const cdp = await page.context().newCDPSession(page);
  function finger(type, x, y) {
    return cdp.send('Input.dispatchTouchEvent', { type, touchPoints: x === undefined ? [] : [{ id: 1, x, y }] });
  }
  await open(page);
  await button(page, 'Editar').click();
  const handle = await page.locator('.pl-drag-handle').first().boundingBox();
  const main = await page.locator('#main').boundingBox();
  const x = handle.x + 20, edge = main.y + main.height - 10;
  await finger('touchStart', x, handle.y + 20);
  await finger('touchMove', x, edge);
  await page.waitForFunction(() => document.querySelector('#main').scrollTop >= 240);
  assert.equal(await page.locator('.pl-drag-source .row-title').textContent(), 'Canción 0');
  assert.deepEqual(await order(page), ids);
  await finger('touchCancel');
  assert.equal(await page.locator('.pl-dragging').count(), 0);
  assert.deepEqual(await order(page), ids);
  await page.locator('#main').evaluate(el => { el.scrollTop = 0; });
  await finger('touchStart', x, handle.y + 20);
  await finger('touchMove', x, edge);
  await page.waitForFunction(() => document.querySelector('#main').scrollTop >= 240);
  await finger('touchEnd');
  const moved = await order(page);
  assert.ok(moved.indexOf(ids[0]) > 3);
  assert.deepEqual(moved.filter(id => id !== ids[0]), ids.slice(1));
  const top = await scroll(page);
  await finger('touchStart', 180, 530);
  await finger('touchMove', 180, 450);
  await finger('touchMove', 180, 340);
  await finger('touchEnd');
  await page.waitForFunction(previous => document.querySelector('#main').scrollTop > previous, top);
  assert.deepEqual(await order(page), moved);
});

test('la ruta de Touch Events reordena cuando Pointer Events no existe', async t => {
  const page = await session(t, options, {}, () => { window.PointerEvent = undefined; });
  await open(page);
  await button(page, 'Editar').click();
  await page.locator('.pl-drag-handle').first().evaluate(handle => {
    const destination = document.querySelectorAll('.pl-drag-handle')[1].getBoundingClientRect();
    const rect = handle.getBoundingClientRect();
    function emit(type, y) {
      const point = { identifier: 4, clientX: rect.left + 24, clientY: y };
      const event = new Event(type, { bubbles: true, cancelable: true });
      Object.defineProperties(event, { touches: { value: [point] }, changedTouches: { value: [point] } });
      handle.dispatchEvent(event);
    }
    emit('touchstart', rect.top + 24);
    emit('touchmove', destination.top + 36);
    emit('touchend', destination.top + 36);
  });
  assert.deepEqual(await order(page), ['ruta', 'luz', 'sombra']);
});

test('YouTube carga el tempo de catálogo sin modificar el respaldo', async t => {
  const data = { ...options, songs: sample.map(song => ({ ...song, notes: '', created: 123 })), bpm: 100, beats: 4, sound: true };
  const page = await session(t, data, {}, () => {
    const setItem = Storage.prototype.setItem;
    Storage.prototype.setItem = function (key, value) {
      if (key === 'setlisttempo.v1') window.setlistSaved = true;
      setItem.call(this, key, value);
    };
  });
  const initial = await saved(page);
  await page.route('**/api/bpm/youtube', async route => {
    assert.deepEqual(route.request().postDataJSON(), { videoId: 'dQw4w9WgXcQ' });
    await route.fulfill({
      status: 200, headers: { 'access-control-allow-origin': '*' },
      json: { title: 'Prueba', artist: 'Artista', bpm: 124, source: 'sonovault' }
    });
  });
  await tab(page, 'metro');
  await page.locator('.detect-entry').click();
  await page.getByRole('radio', { name: 'YouTube' }).check();
  await page.locator('#yt-url').fill('https://youtu.be/dQw4w9WgXcQ');
  await button(page, 'Buscar BPM').click();
  await page.locator('#yt-result').waitFor();
  await page.evaluate(() => { window.setlistSaved = false; });
  await page.locator('#yt-use').click();
  assert.equal(await page.locator('#bpm-val').textContent(), '124');
  await page.waitForFunction(() => window.setlistSaved);
  assert.deepEqual(await saved(page), initial);
});

test('el detector analiza el MP3 de prueba y permite aplicar el resultado', { skip: !process.env.SETLIST_MP3 }, async t => {
  const page = await session(t);
  await tab(page, 'metro');
  await page.locator('.detect-entry').click();
  await page.locator('#detect-file').setInputFiles(process.env.SETLIST_MP3);
  await button(page, 'Analizar audio').click();
  await page.locator('#detect-result').waitFor({ timeout: 30000 });
  const bpm = await page.locator('#detect-result .detect-bpm').textContent();
  assert.ok(Math.abs(Number(bpm) - 120) <= 3, `BPM detectado: ${bpm}`);
  await page.locator('[data-action="detect-use"]').click();
  assert.equal(await page.locator('#bpm-val').textContent(), bpm);
});
