const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const analysis = require(path.join(__dirname, '..', 'www', 'bpm', 'analysis.js'));

const vendor = path.join(__dirname, '..', 'www', 'vendor', 'essentia');
const wasmPath = path.join(vendor, 'essentia-wasm.umd.js');
const corePath = path.join(vendor, 'essentia.js-core.umd.min.js');

test('los activos empaquetados de Essentia y su licencia existen', () => {
  assert.equal(fs.existsSync(wasmPath), true);
  assert.equal(fs.existsSync(corePath), true);
  assert.equal(fs.existsSync(path.join(vendor, 'LICENSE')), true);
  assert.equal(fs.existsSync(path.join(vendor, 'AUTHORS.md')), true);
});

test('RhythmExtractor2013 detecta señales de referencia a 90, 120 y 150 BPM', () => {
  const EssentiaWASM = require(wasmPath);
  const Essentia = require(corePath);
  const essentia = new Essentia(EssentiaWASM);
  const sampleRate = 44100;
  const seconds = 12;

  function clicks(bpm) {
    const pcm = new Float32Array(sampleRate * seconds);
    const step = 60 / bpm;
    for (let t = 0; t < seconds; t += step) {
      const start = Math.round(t * sampleRate);
      for (let j = 0; j < 600 && start + j < pcm.length; j++) {
        pcm[start + j] += 0.7 * Math.sin(2 * Math.PI * 900 * j / sampleRate) * Math.exp(-j / 70);
      }
    }
    return pcm;
  }

  function detect(bpm) {
    const pcm = clicks(bpm);
    const vector = essentia.arrayToVector(pcm);
    let out;
    try {
      out = essentia.RhythmExtractor2013(vector, 250, 'multifeature', 40);
      return { bpm: out.bpm, confidence: out.confidence, ticks: out.ticks.size() };
    } finally {
      if (out) ['ticks', 'estimates', 'bpmIntervals'].forEach((key) => {
        if (out[key] && out[key].delete) out[key].delete();
      });
      vector.delete();
    }
  }

  for (const target of [90, 120, 150]) {
    const result = detect(target);
    assert.ok(Math.abs(result.bpm - target) < 1.5, `${target} BPM: ${result.bpm}`);
    assert.ok(result.confidence >= analysis.MIN_CONFIDENCE);
    assert.ok(result.ticks > 2);
  }
});

test('el silencio no produce evidencia de pulso válida', () => {
  const EssentiaWASM = require(wasmPath);
  const Essentia = require(corePath);
  const essentia = new Essentia(EssentiaWASM);
  const vector = essentia.arrayToVector(new Float32Array(44100 * 5));
  let out;
  try {
    out = essentia.RhythmExtractor2013(vector, 250, 'multifeature', 40);
    assert.equal(analysis.hasPulseEvidence(out.bpm, out.confidence, 0), false);
  } finally {
    if (out) ['ticks', 'estimates', 'bpmIntervals'].forEach((key) => {
      if (out[key] && out[key].delete) out[key].delete();
    });
    vector.delete();
  }
});
test('el fragmento con más energía conserva el pulso aunque la canción empiece en silencio', () => {
const EssentiaWASM = require(wasmPath);
const Essentia = require(corePath);
const essentia = new Essentia(EssentiaWASM);
const sampleRate = 44100;
const seconds = 30;
const lead = 12;
const step = 60 / 120;
const song = new Float32Array(sampleRate * seconds);
for (let t = lead; t < seconds; t += step) {
const start = Math.round(t * sampleRate);
for (let j = 0; j < 600 && start + j < song.length; j++) {
song[start + j] += 0.7 * Math.sin(2 * Math.PI * 900 * j / sampleRate) * Math.exp(-j / 70);
}
}

const pcm = analysis.extractAnalysisWindow([song], song.length, sampleRate);
assert.equal(pcm.length, 12 * sampleRate);
assert.equal(analysis.findAnalysisStart([song], song.length, sampleRate, 12), lead * sampleRate);

const vector = essentia.arrayToVector(pcm);
let out;
try {
out = essentia.RhythmExtractor2013(vector, 250, 'multifeature', 40);
assert.ok(Math.abs(out.bpm - 120) < 1.5, 'BPM: ' + out.bpm);
assert.ok(out.confidence >= analysis.MIN_CONFIDENCE);
} finally {
if (out) ['ticks', 'estimates', 'bpmIntervals'].forEach((key) => {
if (out[key] && out[key].delete) out[key].delete();
});
vector.delete();
}
});
