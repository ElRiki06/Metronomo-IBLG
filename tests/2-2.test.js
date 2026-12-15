'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const vm = require('node:vm');

function setup() {
  const window = {};
  vm.runInNewContext(readFileSync('www/ui/navigation.js', 'utf8'), { window });
  const model = window.SetlistNavigation.model('metro');
  return { model, current: () => JSON.stringify(model.current()) };
}

test('volver desde tempo cargado entra en la misma playlist y luego en su índice', () => {
  const { model, current } = setup();
  model.tab('playlists');
  model.detail('ensayo');
  model.secondary('metro');
  assert.match(current(), /"tab":"metro"/);
  model.back();
  assert.match(current(), /"id":"ensayo"/);
  model.back();
  assert.match(current(), /"tab":"playlists","id":null/);
  model.back();
  assert.equal(model.depth(), 0);
});

test('las raíces no se duplican y el botón Inicio limpia sus retornos', () => {
  const { model } = setup();
  model.tab('library');
  model.tab('playlists');
  model.tab('library');
  model.tab('library');
  assert.equal(model.depth(), 2);
  model.tab('metro');
  assert.equal(model.depth(), 0);
});

test('la eliminación invalida el detalle incluso si es el origen de una secundaria', () => {
  const { model } = setup();
  model.tab('playlists');
  model.detail('__proto__');
  model.secondary('library');
  model.prune(() => false);
  model.back();
  assert.equal(model.current().tab, 'playlists');
  assert.equal(model.current().id, null);
});
