'use strict';
const assert = require('node:assert/strict');
const { test } = require('node:test');
const fs = require('node:fs');
const vm = require('node:vm');

function load(window = {}) {
  for (const file of ['core/music', 'audio/web', 'audio/playback']) {
    if (fs.existsSync('www/' + file + '.js')) vm.runInNewContext(fs.readFileSync('www/' + file + '.js', 'utf8'), { window });
  }
  assert.ok(window.ST, 'faltan los módulos clásicos de 2.1');
  return window.ST;
}

function bench(suspended = false) {
  const timers = new Map(), frames = new Map(), sources = [], resumes = [];
  const closedContexts = [];
  let token = 0, context;
  const put = (map, callback) => { const id = ++token; map.set(id, callback); return id; };
  function gain() {
    return { gain: { value: 1, setValueAtTime() {}, exponentialRampToValueAtTime() {} },
      connect() {}, disconnect() { this.disconnected = true; } };
  }
  const ST = load({
    AudioContext: function () {
      context = this;
      this.currentTime = 0;
      this.state = suspended ? 'suspended' : 'running';
      this.resume = () => new Promise((resolve, reject) => resumes.push({
        resolve: () => { this.state = 'running'; resolve(); }, reject
      }));
      this.close = () => {
        this.state = 'closed';
        closedContexts.push(this);
        return Promise.resolve();
      };
      this.createGain = gain;
      this.createOscillator = () => {
        const node = { frequency: {}, connect() {}, disconnect() { this.disconnected = true; },
          start(time) { this.time = time; }, stop(time) { this.stopAt = time; } };
        sources.push(node);
        return node;
      };
    },
    setInterval(fn, ms) { assert.equal(ms, 25); return put(timers, fn); },
    clearInterval(id) { timers.delete(id); },
    requestAnimationFrame(fn) { return put(frames, fn); },
    cancelAnimationFrame(id) { frames.delete(id); }
  });
  const transport = ST.createPlayback(ST.createWebAudio());
  const beats = [];
  transport.subscribe(() => {}, beat => beats.push(beat));
  const config = { bpm: 120, beats: 4, sound: true, volume: 100, click: 'classic', accentMask: '1000', background: false };
  const song = { currentId: null, playlistId: null, index: null, catalogBpm: false };
  let seq = 0;
  async function command(kind, changes = {}) {
    const state = await transport.snapshot();
    return transport.send({ v: 1, clientId: 'test', seq: ++seq, expectedEngineId: state.engineId,
      expectedSession: state.session, kind, config, context: song, ...changes });
  }
  return { transport, command, config, timers, frames, resumes, sources, beats, closedContexts,
    setAudioState(state) { context.state = state; },
    tick(time) { context.currentTime = time; for (const fn of timers.values()) fn(); },
    draw(time) { context.currentTime = time; for (const [id, fn] of [...frames]) { frames.delete(id); fn(); } } };
}

test('musical · catálogo temporal, TAP monotónico y aparición exacta', () => {
  const music = load().createMusic({ bpm: 110, beats: 4, sound: true });
  assert.equal(music.applyCatalogBpm(149.7), true);
  music.setTempo(151);
  assert.equal(music.persistedBpm, 110);
  music.tap(100);
  music.tap(600);
  assert.equal(music.bpm, 120);
  assert.equal(music.persistedBpm, 120);
  const list = { id: 'set', songIds: ['a', 'b', 'a'] };
  const lookup = id => ({ id, bpm: id === 'a' ? 90 : 160, beats: 3 });
  music.load(lookup('a'), { id: 'set', index: 2 });
  assert.equal(music.step(1, list, lookup), false);
  assert.equal(music.step(-1, list, lookup), true);
  assert.equal(music.currentId, 'b');
  assert.equal(music.list.index, 1);
});

test('stop con sesión esperada obsoleta invalida resume y el reinicio crea un solo reloj', async () => {
  const b = bench(true);
  const start = await b.command('start');
  assert.equal(start.accepted, true);
  assert.equal(start.snapshot.status, 'starting');
  assert.equal(b.sources.length, 0);
  await b.command('stop', { expectedSession: 0 });
  await b.command('start');
  b.resumes[0].resolve();
  await new Promise(setImmediate);
  assert.equal(b.sources.length, 0);
  b.resumes[1].resolve();
  await new Promise(setImmediate);
  assert.equal((await b.transport.snapshot()).status, 'playing');
  assert.equal(b.sources.length, 1);
  assert.equal(b.timers.size, 1);
  assert.equal(b.frames.size, 1);
  await b.command('stop');
  assert.equal(b.sources[0].stopAt, 0);
  assert.equal(b.sources[0].disconnected, true);
  assert.equal(b.timers.size + b.frames.size, 0);
});

test('resume rechazado genera DEVICE y deja el motor sin trabajo', async () => {
  const b = bench(true);
  await b.command('start');
  b.resumes[0].reject(new Error('injected'));
  await new Promise(setImmediate);
  const state = await b.transport.snapshot();
  assert.equal(state.status, 'error');
  assert.equal(state.reason, 'DEVICE');
  assert.equal(b.sources.length + b.timers.size + b.frames.size, 0);
});

test('frontera, mute visual, clic classic e instante vencido sin ráfaga', async () => {
  const b = bench();
  await b.command('start');
  assert.equal(b.sources[0].time, 0.08);
  assert.equal(b.sources[0].frequency.value, 1500);
  assert.equal(b.sources[0].type, 'triangle');
  const request = await b.command('configure', { config: { ...b.config, beats: 3, sound: false, bpm: 300, accentMask: '100' } });
  assert.equal(request.snapshot.config.beats, 4);
  b.tick(0.49);
  assert.equal((await b.transport.snapshot()).config.beats, 3);
  b.draw(0.58);
  assert.equal(b.beats.at(-1).index, 1);
  assert.equal(b.sources.length, 1);
  await b.command('configure', { config: { ...b.config, bpm: 30 } });
  b.tick(8.7);
  assert.ok(b.sources.slice(1).every(source => source.time >= 8.7));
  assert.ok(b.sources.length <= 2);
  await b.command('stop');
});

test('duplicar un Stop admitido no cancela un inicio posterior', async () => {
  const b = bench();
  await b.command('start');
  const stopped = await b.command('stop');
  await b.command('start');
  const duplicate = await b.transport.send({ v: 1, kind: 'stop', clientId: 'test', seq: stopped.snapshot.appliedSeq,
    expectedEngineId: stopped.snapshot.engineId, expectedSession: stopped.snapshot.session });
  assert.equal(duplicate.accepted, false);
  assert.equal((await b.transport.snapshot()).status, 'playing');
  await b.command('stop');
});

test('un retraso conserva la fase anterior hasta la primera frontera futura', async () => {
  const b = bench();
  await b.command('start');
  await b.command('configure', { config: { ...b.config, bpm: 30 } });
  b.tick(1.51);
  assert.equal(b.sources.length, 2);
  assert.ok(Math.abs(b.sources[1].time - 1.58) < 1e-8);
  assert.equal((await b.transport.snapshot()).config.bpm, 30);
  assert.ok((await b.transport.snapshot()).nextBeatInMs < 100);
  const ended = b.sources[0];
  ended.onended();
  await b.command('stop');
  assert.equal(ended.stopAt, 0.15000000000000002);
  assert.equal(ended.disconnected, true);
});

test('A1 solo aplica la última configuración admitida y conserva Stop ante un error tardío', async () => {
  const b = bench(true);
  await b.command('start');
  await b.command('stop');
  await b.command('start');
  b.resumes[0].reject(new Error('old resume'));
  await new Promise(setImmediate);
  assert.equal((await b.transport.snapshot()).status, 'starting');
  const stale = await b.command('configure', { expectedSession: 0 });
  assert.equal(stale.code, 'STALE');
  const first = await b.command('configure', { config: { ...b.config, bpm: 121 } });
  const last = await b.command('configure', { config: { ...b.config, bpm: 130 } });
  assert.equal(first.accepted, true);
  assert.equal(last.accepted, true);
  assert.equal(last.snapshot.appliedSeq, undefined);
  b.resumes[1].resolve();
  await new Promise(setImmediate);
  const applied = await b.transport.snapshot();
  assert.equal(applied.config.bpm, 130);
  assert.equal(applied.appliedSeq, 6);
  assert.equal(b.sources.length, 1);
  await b.command('stop');
});

test('Start repetido conserva la revisión, la aplicación original y el primer Beat', async () => {
  const b = bench();
  const first = await b.command('start');
  const repeated = await b.command('start', { config: { ...b.config, bpm: 180 } });
  b.draw(0.08);
  assert.equal(b.sources.length, 1);
  assert.equal(b.beats.length, 1);
  assert.equal(b.beats[0].ordinal, 0);
  assert.equal(repeated.accepted, true);
  assert.equal(repeated.snapshot.revision, first.snapshot.revision);
  assert.equal(repeated.snapshot.appliedSeq, 1);
  assert.equal(repeated.snapshot.config.bpm, 120);
  await b.command('stop');
});

test('Start repetido durante resume comparte el arranque y solo confirma la aplicación original', async () => {
  const b = bench(true);
  const first = await b.command('start');
  const repeated = await b.command('start', { config: { ...b.config, bpm: 180 } });
  assert.equal(repeated.accepted, true);
  assert.equal(repeated.snapshot.revision, first.snapshot.revision);
  assert.equal(repeated.snapshot.appliedSeq, undefined);
  assert.equal(b.resumes.length, 1);
  b.resumes[0].resolve();
  await new Promise(setImmediate);
  const applied = await b.transport.snapshot();
  assert.equal(applied.appliedSeq, 1);
  assert.equal(applied.config.bpm, 120);
  b.draw(0.08);
  assert.equal(b.beats.length, 1);
  await b.command('stop');
});

test('Start redundante no adelanta appliedSeq por encima de un Configure pendiente', async () => {
  const b = bench();
  await b.command('start');
  await b.command('configure', { config: { ...b.config, bpm: 180 } });
  const repeated = await b.command('start');
  b.tick(0.49);
  const applied = await b.transport.snapshot();
  assert.equal(repeated.snapshot.appliedSeq, 1);
  assert.equal(applied.appliedSeq, 2);
  assert.equal(applied.config.bpm, 180);
  await b.command('stop');
});

test('tras perder pulsos, el cambio de compás conserva el índice del compás anterior', async () => {
  const b = bench();
  await b.command('start');
  await b.command('configure', { config: { ...b.config, beats: 3, accentMask: '100' } });
  b.tick(3.49);
  b.draw(3.58);
  assert.equal(b.sources.length, 2);
  assert.equal(b.beats.length, 1);
  assert.equal(b.beats[0].ordinal, 7);
  assert.equal(b.beats[0].index, 0);
  assert.equal(b.sources[1].frequency.value, 1500);
  await b.command('stop');
});

test('interrupción del contexto limpia el trabajo y exige un nuevo Start explícito', async () => {
  const b = bench();
  await b.command('start');
  b.setAudioState('interrupted');
  b.tick(0.04);
  assert.equal((await b.transport.snapshot()).status, 'interrupted');
  assert.equal(b.sources[0].stopAt, 0.04);
  assert.equal(b.sources[0].disconnected, true);
  assert.equal(b.timers.size + b.frames.size, 0);
  b.setAudioState('running');
  b.tick(0.20);
  b.draw(0.20);
  assert.equal(b.beats.length, 0);
  assert.equal(b.sources.length, 1);
  await b.command('start');
  assert.equal((await b.transport.snapshot()).status, 'playing');
  assert.equal(b.sources.length, 2);
  await b.command('stop');
});

test('teardown con resume pendiente cierra su contexto e invalida una resolución tardía', async () => {
  const b = bench(true);
  await b.command('start');
  b.transport.dispose();
  b.resumes[0].resolve();
  await new Promise(setImmediate);
  assert.equal(b.closedContexts.length, 1);
  assert.equal((await b.transport.snapshot()).status, 'idle');
  assert.equal(b.sources.length + b.timers.size + b.frames.size, 0);
  await b.command('start');
  b.resumes[1].resolve();
  await new Promise(setImmediate);
  assert.equal((await b.transport.snapshot()).status, 'playing');
  assert.equal(b.sources.length, 1);
  b.transport.dispose();
  assert.equal(b.closedContexts.length, 2);
});
