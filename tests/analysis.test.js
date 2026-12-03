const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const analysis = require(path.join(__dirname, '..', 'www', 'bpm', 'analysis.js'));

test('validateFile rechaza archivos vacíos, grandes y que no son MP3', () => {
  assert.equal(analysis.validateFile({ name: 'a.mp3', type: 'audio/mpeg', size: 0 }).ok, false);
  assert.equal(analysis.validateFile({ name: 'a.mp3', type: 'audio/mpeg', size: analysis.MAX_FILE_BYTES + 1 }).ok, false);
  assert.equal(analysis.validateFile({ name: 'a.m4a', type: 'audio/mp4', size: 100 }).ok, false);
  assert.equal(analysis.validateFile({ name: 'a.MP3', type: '', size: 100 }).ok, true);
  assert.equal(analysis.validateFile({ name: 'a', type: 'audio/mpeg', size: 100 }).ok, true);
  assert.equal(analysis.validateFile(null).ok, false);
});

test('validateDuration acepta hasta 5 minutos y rechaza duraciones inválidas', () => {
  assert.equal(analysis.validateDuration(300).ok, true);
  assert.equal(analysis.validateDuration(300.01).ok, false);
  assert.equal(analysis.validateDuration(0).ok, false);
  assert.equal(analysis.validateDuration(NaN).ok, false);
  assert.equal(analysis.validateDuration(0.5).ok, false);
});

test('mixChannels convierte estéreo a mono y conserva mono', () => {
  const left = new Float32Array([1, -1, 0.5]);
  const right = new Float32Array([-1, 1, 0.5]);
  assert.deepEqual(Array.from(analysis.mixChannels([left, right], 3)), [0, 0, 0.5]);
  assert.deepEqual(Array.from(analysis.mixChannels([left], 3)), [1, -1, 0.5]);
});

test('isValidBpm y adjustBpm respetan el rango del metrónomo', () => {
  assert.equal(analysis.isValidBpm(120), true);
  assert.equal(analysis.isValidBpm(29.9), false);
  assert.equal(analysis.isValidBpm(Infinity), false);
  assert.equal(analysis.adjustBpm(120, 0.5), 60);
  assert.equal(analysis.adjustBpm(120, 2), 240);
  assert.equal(analysis.adjustBpm(40, 0.5), null);
  assert.equal(analysis.adjustBpm(160, 2), null);
  assert.equal(analysis.adjustBpm(NaN, 2), null);
});

test('el BPM mostrado y ajustado siempre es un número entero', () => {
  assert.equal(analysis.formatBpm(81.8), '82');
  assert.equal(analysis.formatBpm(81.2), '81');
  assert.equal(analysis.formatBpm(81.5), '82');
  assert.equal(analysis.formatBpm(NaN), '—');
  assert.equal(analysis.toWholeBpm(81.8), 82);
  assert.equal(analysis.toWholeBpm(81.2), 81);
  assert.equal(analysis.toWholeBpm(NaN), null);
  assert.equal(analysis.adjustBpm(81, 0.5), 41);
  assert.equal(analysis.adjustBpm(81, 2), 162);
  assert.equal(analysis.adjustBpm(59, 0.5), 30);
});

test('hasPulseEvidence rechaza resultados inválidos o sin evidencia', () => {
  assert.equal(analysis.hasPulseEvidence(120, 4, 0.2), true);
  assert.equal(analysis.hasPulseEvidence(738, 1.5, 0.2), false);
  assert.equal(analysis.hasPulseEvidence(93, 1.7, 0.2), false);
  assert.equal(analysis.hasPulseEvidence(120, 4, 0), false);
  assert.equal(analysis.hasPulseEvidence(NaN, 4, 0.2), false);
});
test('findAnalysisStart ignora una intro silenciosa y elige el tramo con más energía', () => {
const sr = 100;
const seconds = 40;
const track = new Float32Array(sr * seconds);
// Silencio hasta el segundo 20, doce segundos de música y silencio al final.
for (let i = sr * 20; i < sr * 32; i++) track[i] = 0.8;
const start = analysis.findAnalysisStart([track], track.length, sr, analysis.ANALYSIS_WINDOW_SECONDS);
assert.equal(start, sr * 20);
});

test('findAnalysisStart empieza en cero si la canción cabe entera en la ventana', () => {
const sr = 100;
const track = new Float32Array(sr * 6).fill(0.5);
assert.equal(analysis.findAnalysisStart([track], track.length, sr, analysis.ANALYSIS_WINDOW_SECONDS), 0);
});

test('findAnalysisStart descarta canciones sin señal', () => {
const sr = 100;
assert.equal(analysis.findAnalysisStart([new Float32Array(sr * 30)], sr * 30, sr, 10), -1);
assert.equal(analysis.findAnalysisStart([], 0, sr, 10), -1);
assert.equal(analysis.findAnalysisStart([new Float32Array(sr * 30)], sr * 30, 0, 10), -1);
 assert.equal(analysis.findAnalysisStart([new Float32Array(sr * 5)], sr * 5, sr, 10), -1);
});

test('mixChannels puede mezclar solo un fragmento', () => {
const left = new Float32Array([0.2, 0.4, 0.6, 0.8]);
const right = new Float32Array([0.2, 0.4, 0.6, 0.8]);
const middle = analysis.mixChannels([left, right], 2, 2);
 assert.ok(Math.abs(middle[0] - 0.6) < 1e-6);
 assert.ok(Math.abs(middle[1] - 0.8) < 1e-6);
const tail = analysis.mixChannels([left], 2, 3);
 assert.equal(tail.length, 2);
 assert.ok(Math.abs(tail[0] - 0.8) < 1e-6);
 assert.equal(tail[1], 0);
});

test('extractAnalysisWindow devuelve solo el fragmento elegido en mono', () => {
const sr = 100;
const seconds = 30;
const left = new Float32Array(sr * seconds);
const right = new Float32Array(sr * seconds);
for (let i = sr * 20; i < sr * 25; i++) { left[i] = 0.5; right[i] = -0.5; }
for (let i = sr * 25; i < sr * 30; i++) { left[i] = 0.5; right[i] = 0.5; }
const pcm = analysis.extractAnalysisWindow([left, right], left.length, sr);
assert.ok(pcm instanceof Float32Array);
assert.equal(pcm.length, sr * analysis.ANALYSIS_WINDOW_SECONDS);
assert.equal(pcm[0], 0);
assert.equal(pcm[pcm.length - 1], 0.5);
});

test('extractAnalysisWindow respeta el tope de muestras del Worker', () => {
const sr = 44100;
const seconds = 300;
const track = new Float32Array(sr * seconds).fill(0.4);
const pcm = analysis.extractAnalysisWindow([track], track.length, sr);
assert.equal(analysis.MAX_ANALYSIS_SAMPLES, sr * analysis.ANALYSIS_WINDOW_SECONDS);
assert.equal(pcm.length, analysis.MAX_ANALYSIS_SAMPLES);
});

test('extractAnalysisWindow devuelve null cuando no hay señal', () => {
const sr = 100;
assert.equal(analysis.extractAnalysisWindow([new Float32Array(sr * 30)], sr * 30, sr), null);
});

test('el análisis tiene un plazo máximo de 30 segundos', () => {
assert.equal(analysis.ANALYSIS_TIMEOUT_MS, 30000);
});
