'use strict';

const assert = require('node:assert/strict');
const { existsSync, readFileSync } = require('node:fs');
const { resolve } = require('node:path');
const { test } = require('node:test');
const vm = require('node:vm');

const sourcePath = resolve('www/ui/sheets.js');

function fakeElement(tagName, document) {
  const attributes = Object.create(null);
  const listeners = Object.create(null);
  const classes = new Set();
  const children = [];
  let parent = null;
  let html = '';
  const node = {
    nodeType: 1,
    tagName: String(tagName || 'div').toUpperCase(),
    id: '',
    className: '',
    hidden: false,
    disabled: false,
    isConnected: true,
    style: {
      values: Object.create(null),
      setProperty(name, value) { this.values[name] = String(value); },
      getPropertyValue(name) { return this.values[name] || ''; },
      getPropertyPriority() { return ''; },
      removeProperty(name) { delete this.values[name]; }
    },
    classList: {
      add(name) { classes.add(name); },
      remove(name) { classes.delete(name); },
      contains(name) { return classes.has(name); },
      toggle(name, force) {
        const enabled = force === undefined ? !classes.has(name) : !!force;
        if (enabled) classes.add(name); else classes.delete(name);
        return enabled;
      }
    },
    getAttribute(name) {
      if (name === 'id') return this.id || null;
      if (name === 'class') return this.className || null;
      return Object.prototype.hasOwnProperty.call(attributes, name) ? attributes[name] : null;
    },
    setAttribute(name, value) {
      if (name === 'id') this.id = String(value);
      else if (name === 'class') this.className = String(value);
      else attributes[name] = String(value);
    },
    removeAttribute(name) {
      if (name === 'id') this.id = '';
      else if (name === 'class') this.className = '';
      else delete attributes[name];
    },
    hasAttribute(name) {
      if (name === 'id') return !!this.id;
      return Object.prototype.hasOwnProperty.call(attributes, name);
    },
    addEventListener(name, handler) {
      (listeners[name] || (listeners[name] = [])).push(handler);
    },
    removeEventListener(name, handler) {
      listeners[name] = (listeners[name] || []).filter(candidate => candidate !== handler);
    },
    dispatch(name, event = {}) {
      event.type = name;
      event.target = event.target || this;
      (listeners[name] || []).slice().forEach(handler => handler(event));
      return event;
    },
    appendChild(child) {
      if (child.parentNode) child.parentNode.removeChild(child);
      children.push(child);
      parent = this;
      Object.defineProperty(child, 'parentNode', { configurable: true, get: () => parent });
      return child;
    },
    removeChild(child) {
      const index = children.indexOf(child);
      if (index >= 0) children.splice(index, 1);
      Object.defineProperty(child, 'parentNode', { configurable: true, get: () => null });
      child.isConnected = false;
      return child;
    },
    contains(target) {
      return target === this || children.some(child => child.contains(target));
    },
    querySelectorAll(selector) {
      const all = [];
      function collect(parentNode) {
        parentNode.children.forEach(child => { all.push(child); collect(child); });
      }
      collect(this);
      if (selector.indexOf('button:enabled') === 0) {
        return all.filter(item => item.tagName === 'BUTTON' && !item.disabled && !item.hidden);
      }
      if (selector === '*') return all;
      if (selector.charAt(0) === '#') return all.filter(item => item.id === selector.slice(1));
      if (selector === 'button') return all.filter(item => item.tagName === 'BUTTON');
      return [];
    },
    querySelector(selector) { return this.querySelectorAll(selector)[0] || null; },
    closest() { return null; },
    focus() { document.activeElement = this; },
    getClientRects() { return this.hidden ? [] : [{ width: 40, height: 24 }]; },
    getBoundingClientRect() { return { left: 0, top: 600, right: 360, bottom: 840, width: 360, height: 240 }; },
    cloneNode() { return fakeElement(tagName, document); },
    get children() { return children.slice(); }
  };
  Object.defineProperty(node, 'innerHTML', {
    get() { return html; },
    set(value) { html = String(value); }
  });
  return node;
}

function harness({ native = true } = {}) {
  const document = {
    listeners: Object.create(null),
    activeElement: null,
    addEventListener(name, handler) { (this.listeners[name] || (this.listeners[name] = [])).push(handler); },
    removeEventListener(name, handler) {
      this.listeners[name] = (this.listeners[name] || []).filter(candidate => candidate !== handler);
    },
    dispatch(name, event = {}) {
      event.type = name;
      event.target = event.target || this.activeElement;
      (this.listeners[name] || []).slice().forEach(handler => handler(event));
      return event;
    },
    createElement(tagName) { return fakeElement(tagName, this); },
    documentElement: { contains(node) { return !!node.isConnected; } }
  };
  document.body = fakeElement('body', document);
  const modal = fakeElement('dialog', document);
  const panel = fakeElement('section', document);
  const app = fakeElement('main', document);
  const main = fakeElement('main', document);
  const trigger = fakeElement('button', document);
  trigger.id = 'open-song-form';
  main.scrollTop = 37;
  document.activeElement = trigger;
  if (native) {
    modal.openCount = 0;
    modal.closeCount = 0;
    modal.showModal = function () { this.openCount += 1; this.open = true; };
    modal.close = function () { this.closeCount += 1; this.open = false; };
  }
  const motion = {
    calls: [],
    cancelCalls: [],
    enabled() { return true; },
    duration() { return 320; },
    run(options) {
      const job = { options, cancelled: false };
      this.calls.push(job);
      if (typeof options.commit === 'function') options.commit();
      return { cancel() { job.cancelled = true; return true; } };
    },
    cancel(scope, reason) { this.cancelCalls.push({ scope, reason }); return true; }
  };
  const navigation = { changed: 0, modalChanged() { this.changed += 1; } };
  const window = {
    document,
    innerHeight: 844,
    addEventListener() {},
    removeEventListener() {},
    requestAnimationFrame(callback) { callback(); return 1; },
    cancelAnimationFrame() {},
    setTimeout,
    clearTimeout,
    getComputedStyle() { return { transform: 'none' }; }
  };
  const script = existsSync(sourcePath) ? readFileSync(sourcePath, 'utf8') : '';
  vm.runInNewContext(script, { window });
  assert.ok(window.SetlistSheets && typeof window.SetlistSheets.create === 'function',
    'www/ui/sheets.js must provide the shared SetlistSheets manager');
  const rendered = [];
  const focusRestored = [];
  const exitGhosts = [];
  const manager = window.SetlistSheets.create({
    document, modal, panel, app, scroller: main, motion,
    navigation: () => navigation,
    mountDraft(draft, descriptor) { rendered.push({ draft, descriptor }); },
    resolveTrigger(key) { return key === 'open-song-form' ? trigger : null; },
    restoreFocus(node) { focusRestored.push(node); node.focus(); },
    createExitGhost() {
      const ghost = fakeElement('section', document);
      ghost.id = 'duplicate-modal-card';
      const control = fakeElement('button', document);
      control.id = 'duplicate-save';
      control.setAttribute('data-action', 'save');
      ghost.appendChild(control);
      exitGhosts.push(ghost);
      return ghost;
    }
  });
  return { manager, modal, panel, app, main, trigger, document, motion, navigation, rendered, focusRestored, exitGhosts };
}

function draft(title, triggerKey = 'open-song-form', onCancel) {
  return {
    kind: 'form', title, triggerKey,
    renderDraft() { return '<h3>' + title + '</h3>'; },
    onCancel
  };
}

test('open monta un borrador en una sola superficie nativa y devuelve replace/dismiss', () => {
  const h = harness();
  const controller = h.manager.open(draft('Nueva canción'));
  assert.equal(h.manager.isOpen(), true);
  assert.equal(h.modal.openCount, 1);
  assert.equal(h.modal.closeCount, 0);
  assert.equal(h.rendered.length, 1);
  assert.equal(h.rendered[0].draft, '<h3>Nueva canción</h3>');
  assert.equal(typeof controller.replace, 'function');
  assert.equal(typeof controller.dismiss, 'function');
  assert.equal(h.navigation.changed, 1);
});

test('la hoja nativa conserva su semántica y retira el ajuste de los bordes de Tab', () => {
  const h = harness();
  const controller = h.manager.open(draft('Formulario'));
  assert.equal((h.document.listeners.keydown || []).length, 1);
  assert.equal(h.modal.getAttribute('role'), null);
  assert.equal(h.app.hasAttribute('inert'), false);
  controller.dismiss('cancel');
  assert.equal((h.document.listeners.keydown || []).length, 0);
});

test('replace conserva el disparador inicial sin cerrar ni reabrir el diálogo', () => {
  const h = harness();
  const controller = h.manager.open(draft('Menú de canción'));
  controller.replace(draft('Editar canción', 'another-trigger'));
  assert.equal(h.modal.openCount, 1);
  assert.equal(h.modal.closeCount, 0);
  assert.equal(h.rendered.length, 2);
  assert.equal(h.rendered[1].descriptor.title, 'Editar canción');
  assert.equal(controller.dismiss('cancel'), true);
  assert.deepEqual(h.focusRestored, [h.trigger]);
});

test('dismiss cierra semánticamente y devuelve foco sin esperar la salida visual', () => {
  const h = harness();
  const reasons = [];
  const controller = h.manager.open(draft('Editar canción', 'open-song-form', reason => reasons.push(reason)));
  h.main.scrollTop = 91;
  assert.equal(controller.dismiss('escape'), true);
  assert.equal(h.manager.isOpen(), false);
  assert.equal(h.modal.closeCount, 1);
  assert.equal(h.document.activeElement, h.trigger);
  assert.equal(h.main.scrollTop, 37);
  assert.deepEqual(reasons, ['escape']);
  assert.equal(h.navigation.changed, 2);
  assert.equal(controller.dismiss('escape'), false);
});

test('un final obsoleto de salida no puede cerrar ni cancelar una hoja recién abierta', () => {
  const h = harness();
  const oldReasons = [];
  const old = h.manager.open(draft('Borrador anterior', 'open-song-form', reason => oldReasons.push(reason)));
  old.dismiss('cancel');
  const exitJob = h.motion.calls.find(job => job.options.variant === 'close');
  assert.ok(exitJob, 'the dismissed sheet leaves through the motion authority');
  const current = h.manager.open(draft('Borrador nuevo'));
  exitJob.options.settle({ status: 'done', reason: 'complete' });
  assert.equal(h.manager.isOpen(), true);
  assert.equal(h.modal.openCount, 2);
  assert.equal(h.rendered.at(-1).descriptor.title, 'Borrador nuevo');
  assert.deepEqual(oldReasons, ['cancel']);
  assert.equal(typeof current.dismiss, 'function');
});

test('el fallback accesible activa una sola trampa de Tab y libera inert al cerrar', () => {
  const h = harness({ native: false });
  const first = fakeElement('button', h.document);
  const last = fakeElement('button', h.document);
  h.panel.appendChild(first);
  h.panel.appendChild(last);
  const controller = h.manager.open(draft('Respaldo'));
  assert.equal(h.modal.getAttribute('role'), 'dialog');
  assert.equal(h.modal.getAttribute('aria-modal'), 'true');
  assert.equal(h.app.hasAttribute('inert'), true);
  assert.equal((h.document.listeners.keydown || []).length, 1);
  h.document.activeElement = first;
  let prevented = false;
  h.document.dispatch('keydown', { key: 'Tab', shiftKey: true, preventDefault() { prevented = true; } });
  assert.equal(prevented, true);
  assert.equal(h.document.activeElement, last);
  controller.dismiss('back');
  assert.equal(h.app.hasAttribute('inert'), false);
  assert.equal((h.document.listeners.keydown || []).length, 0);
});

test('la salida copia solo decoración y retira IDs y controles', () => {
  const h = harness();
  const controller = h.manager.open(draft('Menú de canción'));
  controller.dismiss('cancel');
  const ghost = h.exitGhosts[0];
  assert.ok(ghost);
  assert.equal(ghost.id, '');
  assert.equal(ghost.getAttribute('aria-hidden'), 'true');
  assert.equal(ghost.getAttribute('role'), 'presentation');
  assert.equal(ghost.querySelectorAll('button').length, 0);
});

test('submit no guarda un borrador inválido y confirma una sola vez tras validar', () => {
  const h = harness();
  let valid = false, validations = 0, writes = 0, cancelled = 0;
  const controller = h.manager.open({
    ...draft('Nueva canción', 'open-song-form', () => { cancelled += 1; }),
    validate() { validations += 1; return valid; },
    commit() { writes += 1; return true; }
  });
  assert.equal(controller.submit(), false);
  assert.equal(h.manager.isOpen(), true);
  assert.equal(validations, 1);
  assert.equal(writes, 0);
  valid = true;
  assert.equal(controller.submit(), true);
  assert.equal(controller.submit(), false);
  assert.equal(validations, 2);
  assert.equal(writes, 1);
  assert.equal(cancelled, 0);
  assert.equal(h.manager.isOpen(), false);
});
