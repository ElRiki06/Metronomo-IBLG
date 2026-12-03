/* Web Worker clásico: compatible con Android WebView y Safari. */
'use strict';

importScripts('analysis.js');

var WASM_URL = '../vendor/essentia/essentia-wasm.umd.js';
var CORE_URL = '../vendor/essentia/essentia.js-core.umd.min.js';
var essentia = null;

function postError(code, message) {
  self.postMessage({ type: 'error', code: code, message: message });
}

function ensureEngine() {
  if (essentia) return;
  if (typeof WebAssembly !== 'object') {
    throw new Error('WebAssembly no está disponible en este navegador.');
  }

  // Los builds UMD son los únicos de la distribución oficial que funcionan
  // dentro de un Worker y llevan el binario WebAssembly incorporado.
  self.module = { exports: {} };
  self.exports = self.module.exports;
  importScripts(WASM_URL);
  var wasm = self.exports.EssentiaWASM || self.module.exports;

  self.module = { exports: {} };
  self.exports = self.module.exports;
  importScripts(CORE_URL);
  var Core = self.module.exports;
  if (!wasm || !Core) throw new Error('No se pudo inicializar el motor de análisis.');

  essentia = new Core(wasm);
  try { delete self.module; delete self.exports; } catch (e) {}
}

function analyze(pcm) {
  ensureEngine();

  var peak = 0;
  for (var i = 0; i < pcm.length; i++) {
    var value = pcm[i] < 0 ? -pcm[i] : pcm[i];
    if (value > peak) peak = value;
  }

  var signal = essentia.arrayToVector(pcm);
  var out = null;
  try {
    out = essentia.RhythmExtractor2013(signal, 250, 'multifeature', 40);
    var bpm = self.BpmAnalysis.toWholeBpm(out.bpm);
    var confidence = out.confidence;
    if (!self.BpmAnalysis.hasPulseEvidence(bpm, confidence, peak)) {
      self.postMessage({ type: 'no-pulse' });
      return;
    }
    self.postMessage({ type: 'result', bpm: bpm });
  } finally {
    if (out) {
      ['ticks', 'estimates', 'bpmIntervals'].forEach(function (key) {
        if (out[key] && out[key].delete) out[key].delete();
      });
    }
    if (signal && signal.delete) signal.delete();
  }
}

self.onmessage = function (event) {
  var data = event.data || {};
  if (data.type !== 'analyze') return;

  if (!(data.pcm instanceof Float32Array) || !data.pcm.length) {
    postError('bad-audio', 'El audio recibido no es válido.');
    return;
  }
  if (data.pcm.length > self.BpmAnalysis.MAX_ANALYSIS_SAMPLES) {
 postError('bad-audio', 'El fragmento de audio supera el límite permitido.');
 return;
 }
 if (data.sampleRate !== 44100) {
    postError('bad-sample-rate', 'El audio debe estar a 44.100 Hz.');
    return;
  }

  try {
    analyze(data.pcm);
  } catch (err) {
    var message = String(err && err.message ? err.message : err || '');
    if (/WebAssembly|inicializar|importScripts|fetch|wasm/i.test(message)) {
      postError('engine', 'No se pudo cargar el motor de análisis.');
    } else {
      postError('analysis', 'No se pudo analizar el audio.');
    }
  }
};