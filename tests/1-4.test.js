'use strict';

const assert = require('node:assert/strict');
const { createHash } = require('node:crypto');
const { existsSync, readFileSync } = require('node:fs');
const { join } = require('node:path');
const { test } = require('node:test');
const vm = require('node:vm');

const motionKeys = [
  'screens', 'indicator', 'detail', 'stagger', 'reorder', 'sheets',
  'digits', 'micro', 'visualizer', 'stage', 'logo'
];
const lightKeys = ['screens', 'detail', 'sheets', 'micro', 'stage'];
const fullDurations = {
  screens: 260, indicator: 160, detail: 300, stagger: 160, reorder: 200,
  sheets: 320, digits: 100, micro: 100, visualizer: 800, stage: 350, logo: 300
};
const lightDurations = {
  screens: 120, indicator: 0, detail: 120, stagger: 0, reorder: 0,
  sheets: 140, digits: 0, micro: 100, visualizer: 0, stage: 140, logo: 0
};
const clone = value => JSON.parse(JSON.stringify(value));

function clock() {
  let now = 0;
  let nextId = 0;
  const timers = new Map();
  const frames = new Map();
  return {
    now: () => now,
    setTimeout(fn, delay) {
      const id = ++nextId;
      timers.set(id, { fn, at: now + Math.max(0, Number(delay) || 0) });
      return id;
    },
    clearTimeout(id) { timers.delete(id); },
    requestAnimationFrame(fn) {
      const id = ++nextId;
      frames.set(id, fn);
      return id;
    },
    cancelAnimationFrame(id) { frames.delete(id); },
    flushFrames() {
      const batch = Array.from(frames.values());
      frames.clear();
      batch.forEach(fn => fn(now));
    },
    advance(ms) {
      now += ms;
      let next;
      while ((next = Array.from(timers.entries()).find(([, entry]) => entry.at <= now))) {
        timers.delete(next[0]);
        next[1].fn();
      }
    },
    pendingTimers: () => timers.size,
    pendingFrames: () => frames.size
  };
}

function fakeNode(id, rect = { left: 0, top: 0, width: 40, height: 20 }) {
  const listeners = Object.create(null);
  const classes = new Set();
  return {
    isConnected: true,
    style: {
      transform: '', transition: '',
      setProperty(name, value) { this[name] = value; },
      getPropertyValue(name) { return this[name] || ''; },
      getPropertyPriority() { return ''; },
      removeProperty(name) { delete this[name]; }
    },
    classList: {
      add(name) { classes.add(name); },
      remove(name) { classes.delete(name); },
      contains(name) { return classes.has(name); }
    },
    getAttribute(name) { return name === 'data-flip-id' ? id : null; },
    getBoundingClientRect() { return { ...rect, right: rect.left + rect.width, bottom: rect.top + rect.height }; },
    setRect(next) { rect = { ...next }; },
    addEventListener(name, fn) { (listeners[name] || (listeners[name] = [])).push(fn); },
    removeEventListener(name, fn) {
      listeners[name] = (listeners[name] || []).filter(candidate => candidate !== fn);
    },
    dispatch(name, event = {}) { (listeners[name] || []).slice().forEach(fn => fn(event)); },
    listenerCount() { return Object.keys(listeners).reduce((sum, key) => sum + listeners[key].length, 0); }
  };
}

function environment(options = {}) {
  const time = clock();
  const observers = [];
  const documentListeners = Object.create(null);
  const windowListeners = Object.create(null);
  let mediaChange;
  const document = {
    hidden: false,
    visibilityState: 'visible',
    documentElement: { contains: node => node.isConnected !== false },
    addEventListener(name, fn) { (documentListeners[name] || (documentListeners[name] = [])).push(fn); },
    removeEventListener(name, fn) {
      documentListeners[name] = (documentListeners[name] || []).filter(candidate => candidate !== fn);
    },
    dispatch(name, event = {}) { (documentListeners[name] || []).slice().forEach(fn => fn(event)); }
  };
  const window = {
    document,
    performance: { now: time.now },
    setTimeout: time.setTimeout,
    clearTimeout: time.clearTimeout,
    requestAnimationFrame: time.requestAnimationFrame,
    cancelAnimationFrame: time.cancelAnimationFrame,
    addEventListener(name, fn) { (windowListeners[name] || (windowListeners[name] = [])).push(fn); },
    removeEventListener(name, fn) {
      windowListeners[name] = (windowListeners[name] || []).filter(candidate => candidate !== fn);
    },
    dispatch(name, event = {}) { (windowListeners[name] || []).slice().forEach(fn => fn(event)); }
  };
  if (options.media !== false) {
    const query = {
      media: '(prefers-reduced-motion: reduce)',
      matches: options.reduced === true,
      addEventListener(name, fn) { if (name === 'change') mediaChange = fn; },
      removeEventListener(name, fn) { if (mediaChange === fn) mediaChange = null; },
      addListener(fn) { mediaChange = fn; },
      removeListener(fn) { if (mediaChange === fn) mediaChange = null; }
    };
    if (options.legacyMedia) {
      delete query.addEventListener;
      delete query.removeEventListener;
    }
    window.matchMedia = () => query;
    window.setSystemReduced = value => {
      query.matches = value;
      if (mediaChange) mediaChange({ matches: value, media: query.media });
    };
  }
  window.MutationObserver = options.observer === false ? undefined : function (callback) {
    const observer = { callback, disconnected: false, observe() {}, disconnect() { this.disconnected = true; } };
    observers.push(observer);
    this.observe = function () {};
    this.disconnect = function () { observer.disconnected = true; };
    this._entry = observer;
    this._callback = callback;
  };
  document.mutate = () => observers.slice().filter(observer => !observer.disconnected).forEach(observer => observer.callback());
  const navigator = { vibrate: options.vibrate || (() => false) };
  window.navigator = navigator;
  const context = { window, document, navigator, Promise, Date, Math, Object, Array, String, Number, isFinite, console };
  return {
    window, document, navigator, time,
    load(relative) {
      const filename = join(__dirname, '..', 'www', relative);
      if (existsSync(filename)) vm.runInNewContext(readFileSync(filename, 'utf8'), context, { filename });
    }
  };
}

function store(initial) {
  let current = clone(initial);
  let listener = null;
  return {
    get: () => clone(current),
    subscribe(fn) { listener = fn; return () => { listener = null; }; },
    update(next) { current = clone(next); if (listener) listener(clone(current), 1); },
    subscribed: () => listener !== null
  };
}

function prefs(profile = 'light', haptics = true, custom = null) {
  const map = custom || Object.fromEntries(motionKeys.map(key => [key, lightKeys.includes(key)]));
  return { version: 1, haptics, motion: { profile, custom: clone(map) } };
}

test('el mapa aplica los cuatro perfiles y conserva las once preferencias personalizadas', () => {
  const env = environment();
  env.load('ui/motion.js');
  const motion = env.window.SetlistMotion;
  assert.ok(motion, 'falta el coordinador central de movimiento');
  assert.deepEqual(Array.from(motion.categories), motionKeys);

  const preferenceStore = store(prefs());
  motion.refresh(preferenceStore);
  for (const key of motionKeys) {
    assert.equal(motion.enabled(key), lightKeys.includes(key), key);
    assert.equal(motion.duration(key), lightDurations[key], key + ' light duration');
  }
  assert.equal(motion.duration('screens'), 120);
  assert.equal(motion.duration('sheets', 'close'), 120);

  preferenceStore.update(prefs('full'));
  for (const key of motionKeys) {
    assert.equal(motion.enabled(key), true, key);
    assert.equal(motion.duration(key), fullDurations[key], key + ' full duration');
  }
  assert.equal(motion.duration('screens'), 260);
  assert.equal(motion.duration('sheets', 'open'), 320);
  assert.equal(motion.duration('sheets', 'close'), 240);
  assert.equal(motion.duration('micro', 'select'), 160);
  assert.equal(motion.duration('stagger'), 160);
  assert.equal(motion.delay('stagger'), 25);

  const custom = Object.fromEntries(motionKeys.map((key, index) => [key, index % 2 === 0]));
  preferenceStore.update(prefs('custom', true, custom));
  for (const key of motionKeys) {
    assert.equal(motion.enabled(key), custom[key], key);
    assert.equal(motion.duration(key), custom[key] ? fullDurations[key] : 0, key + ' custom duration');
  }
  preferenceStore.update(prefs('reduced', true, custom));
  for (const key of motionKeys) {
    assert.equal(motion.enabled(key), false, key);
    assert.equal(motion.duration(key), 0, key + ' reduced duration');
  }
  preferenceStore.update(prefs('custom', true, custom));
  for (const key of motionKeys) assert.equal(motion.enabled(key), custom[key], key);
  assert.deepEqual(preferenceStore.get().motion.custom, custom);
  motion.dispose();
  assert.equal(preferenceStore.subscribed(), false);
});

test('la reducción del sistema cancela inmediatamente y al retirarla restaura el perfil elegido', async () => {
  const env = environment();
  env.load('ui/motion.js');
  const motion = env.window.SetlistMotion;
  assert.ok(motion, 'falta el coordinador central de movimiento');
  const preferenceStore = store(prefs('full'));
  motion.refresh(preferenceStore);
  let done;
  let settled = 0;
  const job = motion.run({
    scope: 'reduce-check', key: 'screens', nodes: [fakeNode('screen')],
    commit() {}, animate(context) { done = context.done; return () => {}; },
    settle() { settled += 1; }
  });
  env.window.setSystemReduced(true);
  done();
  assert.equal(motion.enabled('screens'), false);
  assert.equal(settled, 1);
  assert.deepEqual(clone(await job.finished), { status: 'cancelled', reason: 'system-reduced' });
  env.window.setSystemReduced(false);
  assert.equal(motion.enabled('screens'), true);
  assert.equal(preferenceStore.get().motion.profile, 'full');
  motion.dispose();
});

test('matchMedia antiguo y ausente mantienen control manual y el modo reducido cancela efectos', async () => {
  const legacy = environment({ legacyMedia: true });
  legacy.load('ui/motion.js');
  const oldMotion = legacy.window.SetlistMotion;
  assert.ok(oldMotion, 'falta el coordinador central de movimiento');
  oldMotion.refresh(prefs('full'));
  legacy.window.setSystemReduced(true);
  assert.equal(oldMotion.enabled('screens'), false);
  legacy.window.setSystemReduced(false);
  assert.equal(oldMotion.enabled('screens'), true);
  oldMotion.dispose();

  const manual = environment({ media: false });
  manual.load('ui/motion.js');
  const manualMotion = manual.window.SetlistMotion;
  manualMotion.refresh(prefs('full'));
  assert.equal(manualMotion.enabled('screens'), true);
  manualMotion.refresh(prefs('full'), true);
  assert.equal(manualMotion.enabled('screens'), false);
  manualMotion.refresh(prefs('full'), false);
  assert.equal(manualMotion.enabled('screens'), true);
  manualMotion.dispose();
});

test('run confirma una vez, reemplaza por ámbito y neutraliza callbacks tardíos', async () => {
  const env = environment();
  env.load('ui/motion.js');
  const motion = env.window.SetlistMotion;
  assert.ok(motion, 'falta el coordinador central de movimiento');
  const node = fakeNode('detail');
  const settled = [];
  let firstDone;
  let firstCleanup = 0;
  let commits = 0;
  const first = motion.run({
    scope: 'detail', key: 'detail', nodes: [node],
    commit() { commits += 1; },
    animate(context) { firstDone = context.done; return () => { firstCleanup += 1; }; },
    settle(result) { settled.push(['first', result.status]); }
  });
  assert.equal(commits, 1, 'commit debe ejecutarse de inmediato');
  const second = motion.run({
    scope: 'detail', key: 'detail', nodes: [node],
    commit() { commits += 1; },
    animate(context) { context.done(); return () => {}; },
    settle(result) { settled.push(['second', result.status]); }
  });
  firstDone();
  assert.deepEqual(clone(await first.finished), { status: 'cancelled', reason: 'replaced' });
  assert.deepEqual(clone(await second.finished), { status: 'done', reason: 'complete' });
  assert.equal(commits, 2);
  assert.equal(firstCleanup, 1);
  assert.deepEqual(settled, [['first', 'cancelled'], ['second', 'done']]);

  let screenDone;
  const screen = motion.run({
    scope: 'screen-root', key: 'screens', nodes: [fakeNode('screen')], commit() {},
    animate(context) { screenDone = context.done; return () => {}; }
  });
  const detail = motion.run({
    scope: 'detail-view', key: 'detail', nodes: [fakeNode('detail-view')], commit() {},
    animate(context) { context.done(); return () => {}; }
  });
  screenDone();
  assert.deepEqual(clone(await screen.finished), { status: 'cancelled', reason: 'superseded' });
  assert.deepEqual(clone(await detail.finished), { status: 'done', reason: 'complete' });
  motion.dispose();
});

test('run degrada a commit y settle inmediatos y aborta commit fallido sin reintentarlo', async () => {
  const env = environment({ reduced: true });
  env.load('ui/motion.js');
  const motion = env.window.SetlistMotion;
  assert.ok(motion, 'falta el coordinador central de movimiento');
  let commits = 0;
  let animations = 0;
  let settles = 0;
  const skipped = motion.run({
    scope: 'reduced', key: 'screens', nodes: [fakeNode('screen')],
    commit() { commits += 1; }, animate() { animations += 1; }, settle(result) {
      settles += 1; assert.equal(result.status, 'skipped');
    }
  });
  assert.deepEqual(clone(await skipped.finished), { status: 'skipped', reason: 'disabled' });
  assert.equal(commits, 1);
  assert.equal(animations, 0);
  assert.equal(settles, 1);

  let failedCommit = 0;
  let failedAnimation = 0;
  const failed = motion.run({
    scope: 'failed', key: 'screens', nodes: [fakeNode('screen')],
    commit() { failedCommit += 1; throw new Error('commit failure'); },
    animate() { failedAnimation += 1; }, settle() { settles += 1; }
  });
  assert.deepEqual(clone(await failed.finished), { status: 'failed', reason: 'commit' });
  assert.equal(failedCommit, 1);
  assert.equal(failedAnimation, 0);
  assert.equal(settles, 1, 'commit fallido no debe confirmar un estado visual');

  motion.dispose();

  const visual = environment();
  visual.load('ui/motion.js');
  const visualMotion = visual.window.SetlistMotion;
  visualMotion.refresh(prefs('full'));
  let visualSettles = 0;
  const animationError = visualMotion.run({
    scope: 'animation-error', key: 'screens', nodes: [fakeNode('error')], commit() {},
    animate() { throw new Error('visual-only failure'); },
    settle(result) { visualSettles += 1; assert.equal(result.status, 'skipped'); }
  });
  assert.deepEqual(clone(await animationError.finished), { status: 'skipped', reason: 'animation-error' });
  assert.equal(visualSettles, 1);
  visualMotion.dispose();
});

test('ocultar, rotar o retirar nodos cancela trabajos y libera observadores', async () => {
  const env = environment();
  env.load('ui/motion.js');
  const motion = env.window.SetlistMotion;
  assert.ok(motion, 'falta el coordinador central de movimiento');
  motion.refresh(prefs('full'));
  let cleanups = 0;
  function start(scope, node) {
    return motion.run({
      scope, key: 'screens', nodes: [node || fakeNode(scope)], commit() {},
      animate() { return () => { cleanups += 1; }; }
    });
  }

  const hidden = start('hidden');
  env.document.hidden = true;
  env.document.visibilityState = 'hidden';
  env.document.dispatch('visibilitychange');
  assert.deepEqual(clone(await hidden.finished), { status: 'cancelled', reason: 'hidden' });
  env.document.hidden = false;
  env.document.visibilityState = 'visible';

  const rotated = start('rotated');
  env.window.dispatch('orientationchange');
  assert.deepEqual(clone(await rotated.finished), { status: 'cancelled', reason: 'orientation' });

  const removedNode = fakeNode('removed');
  const removed = start('removed', removedNode);
  removedNode.isConnected = false;
  env.document.mutate();
  assert.deepEqual(clone(await removed.finished), { status: 'cancelled', reason: 'detached' });
  assert.equal(cleanups, 3);
  assert.equal(env.time.pendingTimers(), 0);
  motion.dispose();
});

test('50 ciclos cancelados liberan recursos y no permiten settle doble ni llamadas obsoletas', async () => {
  const env = environment();
  env.load('ui/motion.js');
  const motion = env.window.SetlistMotion;
  assert.ok(motion, 'falta el coordinador central de movimiento');
  motion.refresh(prefs('full'));
  const settled = new Array(50).fill(0);
  const stale = [];
  let cleanups = 0;
  for (let index = 0; index < 50; index += 1) {
    const variant = index % 2 === 0 ? 'open' : 'close';
    const duration = motion.duration('sheets', variant);
    const job = motion.run({
      scope: 'sheet', key: 'sheets', variant, nodes: [fakeNode('sheet-' + index)],
      commit() {}, animate(context) {
        stale.push(context.done);
        return () => { cleanups += 1; };
      }, settle() { settled[index] += 1; }
    });
    env.time.advance(duration * ([0, 50, 99][index % 3]) / 100);
    motion.cancel('sheet', 'interrupted');
    stale[index]();
    assert.deepEqual(clone(await job.finished), { status: 'cancelled', reason: 'interrupted' });
  }
  assert.equal(cleanups, 50);
  assert.ok(settled.every(count => count === 1));
  assert.equal(env.time.pendingTimers(), 0);
  assert.equal(env.time.pendingFrames(), 0);
  motion.dispose();
});

test('FLIP mide solo apariciones declaradas y devuelve transforms y transiciones originales', async () => {
  const env = environment();
  env.load('ui/motion.js');
  const motion = env.window.SetlistMotion;
  assert.ok(motion, 'falta el coordinador central de movimiento');
  assert.equal(typeof motion.flip, 'function', 'falta la infraestructura FLIP propia');
  motion.refresh(prefs('full'));
  const first = fakeNode('appearance-a', { left: 0, top: 0, width: 40, height: 20 });
  const second = fakeNode('appearance-b', { left: 50, top: 0, width: 40, height: 20 });
  first.style.transform = 'rotate(2deg)';
  first.style.transition = 'opacity 80ms linear';
  let committed = 0;
  const flip = motion.flip({
    scope: 'flip-check', rows: [first, second],
    commit() {
      committed += 1;
      first.setRect({ left: 50, top: 0, width: 40, height: 20 });
      second.setRect({ left: 0, top: 0, width: 40, height: 20 });
    },
    resolveRows() { return [first, second]; }
  });
  assert.equal(committed, 1);
  assert.equal(first.style.transition, 'none');
  assert.match(first.style.transform, /translate\(-50px, 0px\)/);
  env.time.flushFrames();
  assert.match(first.style.transition, /transform 200ms/);
  assert.equal(first.style.transform, 'rotate(2deg)');
  env.time.flushFrames();
  env.time.advance(300);
  const result = await flip.finished;
  assert.ok(['done', 'skipped'].includes(result.status));
  assert.equal(first.style.transform, 'rotate(2deg)');
  assert.equal(first.style.transition, 'opacity 80ms linear');
  assert.equal(first.listenerCount(), 0);
  motion.dispose();
});

test('hápticos respetan preferencia, visibilidad, ventana de 80 ms y exclusión de pulsos', async () => {
  const env = environment();
  env.load('ui/feedback.js');
  const feedback = env.window.SetlistFeedback;
  assert.ok(feedback, 'falta el coordinador de hápticos');
  const preferenceStore = store(prefs('light', true));
  feedback.refresh(preferenceStore);
  const impacts = [];
  feedback.setAdapter({ impact: style => impacts.push(style) });

  assert.equal(await feedback.emit('dial', 120), true);
  assert.equal(await feedback.emit('dial', 120), false);
  env.time.advance(79);
  assert.equal(await feedback.emit('dial', 121), false);
  env.time.advance(1);
  assert.equal(await feedback.emit('dial', 121), true);
  assert.deepEqual(impacts, ['LIGHT', 'LIGHT']);
  assert.equal(await feedback.emit('beat', 1), false);

  env.document.hidden = true;
  env.document.visibilityState = 'hidden';
  assert.equal(await feedback.emit('tap'), false);
  env.document.hidden = false;
  env.document.visibilityState = 'visible';
  preferenceStore.update(prefs('light', false));
  assert.equal(await feedback.emit('tap'), false);
  assert.deepEqual(impacts, ['LIGHT', 'LIGHT']);
  feedback.dispose();
  assert.equal(preferenceStore.subscribed(), false);
});

test('hápticos suprimen llamadas pendientes, usan fallback único y absorben errores', async () => {
  const vibration = [];
  const env = environment({ vibrate: pattern => { vibration.push(pattern); return true; } });
  env.load('ui/feedback.js');
  const feedback = env.window.SetlistFeedback;
  assert.ok(feedback, 'falta el coordinador de hápticos');
  feedback.refresh(prefs('light', true));
  let release;
  let calls = 0;
  feedback.setAdapter({ impact() { calls += 1; return new Promise(resolve => { release = resolve; }); } });
  const pending = feedback.emit('tap');
  assert.equal(await feedback.emit('tap'), false);
  assert.equal(calls, 1);
  release();
  assert.equal(await pending, true);
  assert.deepEqual(vibration, [], 'no debe combinar el adaptador con navigator.vibrate');

  feedback.setAdapter(null);
  assert.equal(await feedback.emit('tap'), true);
  assert.deepEqual(vibration, [8]);
  feedback.setAdapter({ impact() { throw new Error('native unavailable'); } });
  assert.equal(await feedback.emit('selection'), false);
  assert.deepEqual(vibration, [8], 'un error nativo no debe duplicarse mediante fallback');
  feedback.dispose();
});

test('Capacitor registra Haptics solo cuando está disponible y no combina plugin con vibrate', async () => {
  const vibration = [];
  const calls = [];
  const env = environment({ vibrate: pattern => { vibration.push(pattern); return true; } });
  const plugin = {
    impact(input) { calls.push(['impact', input.style]); },
    selectionChanged() { calls.push(['selection']); },
    notification(input) { calls.push(['notification', input.type]); }
  };
  env.window.Capacitor = {
    Plugins: {},
    isPluginAvailable(name) { return name === 'Haptics'; },
    registerPlugin(name) { calls.push(['register', name]); return plugin; }
  };
  env.load('ui/feedback.js');
  const feedback = env.window.SetlistFeedback;
  feedback.refresh(prefs('light', true));
  assert.equal(await feedback.emit('tap'), true);
  assert.equal(await feedback.emit('selection'), true);
  assert.equal(await feedback.emit('success'), true);
  assert.deepEqual(calls, [['register', 'Haptics'], ['impact', 'LIGHT'], ['selection'], ['notification', 'SUCCESS']]);
  assert.deepEqual(vibration, []);
  feedback.dispose();
});

test('el controlador de un trabajo reemplazado no puede cancelar a su sucesor', async () => {
  const env = environment();
  env.load('ui/motion.js');
  const motion = env.window.SetlistMotion;
  const options = { scope: 'same', key: 'screens', nodes: [fakeNode('row')], animate() {} };
  const first = motion.run(options);
  const second = motion.run(options);
  assert.equal(first.cancel(), false);
  assert.equal(second.cancel('explicit'), true);
  assert.equal((await first.finished).reason, 'replaced');
  assert.equal((await second.finished).reason, 'explicit');
  motion.dispose();
});

test('el coordinador registra y retira una sola API de reducción de movimiento', () => {
  const env = environment();
  const calls = [];
  env.window.matchMedia = () => {
    calls.push('query');
    return {
      matches: false,
      addEventListener() { calls.push('modern add'); },
      removeEventListener() { calls.push('modern remove'); },
      addListener() { calls.push('legacy add'); },
      removeListener() { calls.push('legacy remove'); }
    };
  };
  env.load('ui/motion.js');
  const motion = env.window.SetlistMotion;
  assert.equal(motion.enabled('screens'), true);
  motion.dispose();
  assert.deepEqual(calls, ['query', 'modern add', 'query', 'modern remove']);
});

test('Anime.js local coincide con el tag oficial 3.2.2 y no forma parte del arranque', () => {
  const candidate = join(__dirname, '../www/vendor/anime/anime-3.2.2.min.js');
  const license = join(__dirname, '../www/licenses/anime-3.2.2-LICENSE.md');
  assert.ok(existsSync(candidate), 'falta el candidato local opcional');
  assert.ok(existsSync(license), 'falta la licencia del candidato');
  const source = readFileSync(candidate);
  const licenseText = readFileSync(license);
  assert.equal(createHash('sha256').update(source).digest('hex'), 'bceef94f964481f7680d95e7fbbe5a8c20d3945a926a754874898a578db7c7ab');
  assert.equal(createHash('sha256').update(licenseText).digest('hex'), 'f825f5c75974fda9ae806de442770f3d7686cf86245e78fa0c3c39913184af95');
  assert.match(source.toString('utf8'), /version="3\.2\.2"/);
  assert.doesNotMatch(readFileSync(join(__dirname, '../www/index.html'), 'utf8'), /anime/i);
});
