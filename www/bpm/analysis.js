/* Lógica compartida entre la interfaz y el Web Worker del detector de BPM. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.BpmAnalysis = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  var MAX_FILE_BYTES = 12 * 1024 * 1024;
  var MAX_DURATION_SECONDS = 5 * 60;
  var MIN_DURATION_SECONDS = 1;
  var MIN_BPM = 30;
  var MAX_BPM = 300;

  // La confianza de Essentia no es una probabilidad. Se usa solo como puerta
  // conservadora de evidencia; nunca se muestra como porcentaje de precisión.
  var MIN_CONFIDENCE = 2;
  var MIN_PEAK = 0.0001;

// Se analiza un solo fragmento: el tramo de 12 s con más energía sostenida.
var ANALYSIS_WINDOW_SECONDS = 12;
var ANALYSIS_TIMEOUT_MS = 30000;
var MAX_ANALYSIS_SAMPLES = 44100 * ANALYSIS_WINDOW_SECONDS;

  function isMp3File(file) {
    if (!file) return false;
    var name = String(file.name || '').toLowerCase();
    var type = String(file.type || '').toLowerCase();
    return /\.mp3$/.test(name) || type === 'audio/mpeg' || type === 'audio/mp3' ||
      type === 'audio/x-mpeg' || type === 'audio/x-mp3' || type === 'audio/mpeg3';
  }

  function validateFile(file) {
    if (!file) return { ok: false, code: 'no-file', message: 'Selecciona un archivo MP3.' };
    var size = Number(file.size);
    if (!isFinite(size) || size <= 0) return { ok: false, code: 'empty', message: 'El archivo está vacío.' };
    if (size > MAX_FILE_BYTES) return { ok: false, code: 'too-large', message: 'El archivo supera el límite de 12 MB.' };
    if (!isMp3File(file)) return { ok: false, code: 'bad-type', message: 'Selecciona un archivo MP3 válido.' };
    return { ok: true };
  }

  function validateDuration(seconds) {
    if (!isFinite(seconds) || seconds <= 0) {
      return { ok: false, code: 'bad-duration', message: 'No se pudo leer la duración del audio.' };
    }
    if (seconds < MIN_DURATION_SECONDS) {
      return { ok: false, code: 'too-short', message: 'El audio es demasiado corto para analizarlo.' };
    }
    if (seconds > MAX_DURATION_SECONDS) {
      return { ok: false, code: 'too-long', message: 'El audio supera los 5 minutos permitidos.' };
    }
    return { ok: true };
  }

  function mixChannels(channels, length, offset) {
    var n = Number(length) || 0;
    var out = new Float32Array(n);
    var from = Number(offset) || 0;
 if (!channels || !channels.length || !n || from < 0) return out;
    var count = channels.length;
    for (var c = 0; c < count; c++) {
      var data = channels[c];
      if (!data) continue;
      var len = Math.min(n, data.length - from);
      for (var i = 0; i < len; i++) out[i] += data[from + i];
    }
    if (count > 1) for (var j = 0; j < n; j++) out[j] /= count;
    return out;
  }

  /* Energía (L² + R²) por cada 'bucket' de samples, sin copiar los canales. */
function energyBins(channels, length, bucket) {
var bins = new Float64Array(Math.ceil(length / bucket));
for (var c = 0; c < channels.length; c++) {
var data = channels[c];
if (!data) continue;
var len = Math.min(length, data.length);
for (var i = 0; i < len; i++) {
var b = (i / bucket) | 0;
bins[b] += data[i] * data[i];
}
}
return bins;
}

/*
 * Devuelve la muestra donde empieza el fragmento a analizar, o -1 si la
 * canción no tiene señal suficiente. Se elige el tramo de ANALYSIS_WINDOW_SECONDS
 * con más energía para no caer en intros silenciosas ni breakdowns.
 */
function findAnalysisStart(channels, length, sampleRate, windowSeconds) {
var total = Number(length) || 0;
var rate = Number(sampleRate) || 0;
var windowSamples = Math.round((Number(windowSeconds) || 0) * rate);
if (!channels || !channels.length || total <= 0 || rate <= 0 || windowSamples <= 0) return -1;
if (total <= windowSamples) {
 for (var c = 0; c < channels.length; c++) {
 var data = channels[c];
 var len = data ? Math.min(total, data.length) : 0;
 for (var i = 0; i < len; i++) if (data[i] !== 0) return 0;
 }
 return -1;
 }

var bins = energyBins(channels, total, Math.max(1, Math.round(rate)));
var span = Math.max(1, Math.round(windowSamples / Math.max(1, Math.round(rate))));
var bestSum = -1;
var bestStart = -1;
var sum = 0;
for (var i = 0; i < bins.length; i++) {
sum += bins[i];
if (i >= span) sum -= bins[i - span];
if (i >= span - 1 && sum > bestSum) { bestSum = sum; bestStart = i - span + 1; }
}
if (!(bestSum > 0)) return -1;
return bestStart * Math.max(1, Math.round(rate));
}

/*
 * Fragmento mono (máximo MAX_ANALYSIS_SAMPLES) listo para el Worker.
 * Devuelve null si la canción no tiene señal que analizar.
 */
function extractAnalysisWindow(channels, length, sampleRate) {
var start = findAnalysisStart(channels, length, sampleRate, ANALYSIS_WINDOW_SECONDS);
if (start < 0) return null;
var length2 = Math.min(channels ? (channels[0] ? channels[0].length : 0) : 0, (Number(length) || 0) - start);
var count = Math.min(length2, MAX_ANALYSIS_SAMPLES);
if (count <= 0) return null;
return mixChannels(channels, count, start);
}

function isValidBpm(bpm) {
    return isFinite(bpm) && bpm >= MIN_BPM && bpm <= MAX_BPM;
  }

  function toWholeBpm(value) {
 if (!isFinite(value)) return null;
 return Math.round(value);
 }

 function adjustBpm(bpm, factor) {
    if (!isValidBpm(bpm) || !isFinite(factor) || factor <= 0) return null;
    var next = Math.round(bpm * factor);
    if (!isValidBpm(next)) return null;
    return next;
  }

  function hasPulseEvidence(bpm, confidence, peak) {
    return isValidBpm(bpm) && isFinite(confidence) && confidence >= MIN_CONFIDENCE &&
      isFinite(peak) && peak >= MIN_PEAK;
  }

  function formatBpm(bpm) {
    var whole = toWholeBpm(bpm);
    if (whole === null) return '—';
    return String(whole);
  }

  function formatBytes(bytes) {
    var mb = bytes / (1024 * 1024);
    if (mb < 1) return Math.max(1, Math.round(bytes / 1024)) + ' KB';
    return (Math.round(mb * 10) / 10).toString().replace('.', ',') + ' MB';
  }

  return {
    MAX_FILE_BYTES: MAX_FILE_BYTES,
    MAX_DURATION_SECONDS: MAX_DURATION_SECONDS,
    MIN_DURATION_SECONDS: MIN_DURATION_SECONDS,
    MIN_BPM: MIN_BPM,
    MAX_BPM: MAX_BPM,
    MIN_CONFIDENCE: MIN_CONFIDENCE,
 ANALYSIS_WINDOW_SECONDS: ANALYSIS_WINDOW_SECONDS,
 ANALYSIS_TIMEOUT_MS: ANALYSIS_TIMEOUT_MS,
 MAX_ANALYSIS_SAMPLES: MAX_ANALYSIS_SAMPLES,
    isMp3File: isMp3File,
    validateFile: validateFile,
    validateDuration: validateDuration,
    mixChannels: mixChannels,
 findAnalysisStart: findAnalysisStart,
 extractAnalysisWindow: extractAnalysisWindow,
    isValidBpm: isValidBpm,
 toWholeBpm: toWholeBpm,
    adjustBpm: adjustBpm,
    hasPulseEvidence: hasPulseEvidence,
    formatBpm: formatBpm,
    formatBytes: formatBytes
  };
});