'use strict';

const { test } = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync, existsSync } = require('node:fs');
const { runInNewContext } = require('node:vm');
const path = require('node:path');
const file = path.join(__dirname, '../www/ui/dial.js');
const app = {};
if (existsSync(file)) runInNewContext(readFileSync(file, 'utf8'), { window: { ST: app } });

test('3.1 el dial cruza ±180° en ambas direcciones e ignora el salto ambiguo', () => {
  assert.equal(typeof app.dialDelta, 'function', 'falta la lógica angular del dial');
  assert.equal(app.dialDelta(179, -179), 2);
  assert.equal(app.dialDelta(-179, 179), -2);
  assert.equal(app.dialDelta(0, 180), 0);
});

test('3.1 el teclado distingue pasos, páginas, límites y teclas ajenas', () => {
  assert.equal(typeof app.dialKey, 'function', 'falta el teclado del dial');
  for (const [key, expected] of Object.entries({ ArrowRight: 101, ArrowUp: 101,
    ArrowLeft: 99, ArrowDown: 99, PageUp: 105, PageDown: 95, Home: 30, End: 300, Tab: null })) {
    assert.equal(app.dialKey(key, 100), expected, key);
  }
  assert.equal(app.dialKey('PageDown', 31), 30);
  assert.equal(app.dialKey('PageUp', 299), 300);
});
