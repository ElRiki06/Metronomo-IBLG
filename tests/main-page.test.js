'use strict';

const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const html = fs.readFileSync(path.join(__dirname, '..', 'www', 'index.html'), 'utf8');

test('la pagina principal enlaza a la descarga de musica al final', () => {
  const metro = html.match(/<section id="view-metro"[\s\S]*?<\/section>/);
  assert.ok(metro, 'debe existir la vista principal');

  const source = metro[0];
  const anchor = source.match(/<a\b[^>]*class="[^"]*\bdownload-link\b[^"]*"[^>]*>[\s\S]*?<\/a>/);
  assert.ok(anchor, 'debe existir el enlace de descarga');

  const saveTempo = source.indexOf('data-action="save-tempo"');
  assert.ok(saveTempo >= 0, 'debe existir la accion de guardar tempo');
  assert.ok(source.indexOf(anchor[0]) > saveTempo, 'el enlace debe estar al final de la pagina');

  assert.equal(anchor[0].match(/href="([^"]+)"/)?.[1], 'https://flacdownloader.com/');
  assert.match(anchor[0], /\btarget="_blank"/);
  assert.match(anchor[0], /\brel="noopener noreferrer"/);

  const label = anchor[0]
    .replace(/<svg\b[\s\S]*?<\/svg>/g, ' ')
    .replace(/<span class="sr-only">[\s\S]*?<\/span>/g, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  assert.equal(label, 'Descargar música');
});
