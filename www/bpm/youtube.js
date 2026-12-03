/* Consulta de BPM de catálogo por enlace de YouTube. */
(function () {
'use strict';

var Url = window.YoutubeUrl;
var B = window.BpmAnalysis;
var API_URL = 'https://setlist-tempo-bpm.josericardoaguilar2005.workers.dev/api/bpm/youtube';
var TIMEOUT_MS = 15000;
var SOURCE_LABEL = 'Sonovault · tempo: Lexicon DJ';

var MESSAGES = {
  INVALID_REQUEST: 'Ese enlace no es un video de YouTube válido.',
  INVALID_YOUTUBE_URL: 'Ese enlace no es un video de YouTube válido.',
  VIDEO_NOT_FOUND: 'No encontramos ese video en el catálogo. Prueba con otro enlace.',
  SERVICE_NOT_CONFIGURED: 'El servicio de BPM todavía no está configurado.',
  RATE_LIMITED: 'Se alcanzó el límite de consultas. Inténtalo de nuevo en un minuto.',
  UPSTREAM_QUOTA: 'Se alcanzó el límite de consultas del servicio. Inténtalo más tarde.',
  UPSTREAM_TIMEOUT: 'La consulta tardó demasiado. Inténtalo de nuevo.',
  UPSTREAM_AUTH: 'El servicio de BPM no está disponible ahora.',
  UPSTREAM_UNAVAILABLE: 'El servicio de BPM no está disponible ahora.',
  UPSTREAM_INVALID_RESPONSE: 'El servicio de BPM no está disponible ahora.',
  NETWORK: 'No pudimos conectar. Revisa tu conexión e inténtalo de nuevo.',
  LOCAL_TIMEOUT: 'No pudimos conectar. Revisa tu conexión e inténtalo de nuevo.',
  OUT_OF_RANGE: 'Ese BPM está fuera del rango de la app (30–300).'
};

var els = {};
var state = 'idle';
var currentBpm = 0;
var track = null;
var requestSeq = 0;
var controller = null;
var timeoutTimer = null;
var timedOut = false;
var initialized = false;

function byId(id) { return document.getElementById(id); }

function init() {
  if (initialized) return;
  if (!Url || !B) return;
  els.panel = byId('detect-youtube');
  if (!els.panel) return;
  els.form = byId('yt-form');
  els.input = byId('yt-url');
  els.error = byId('yt-error');
  els.status = byId('yt-status');
  els.statusTitle = byId('yt-status-title');
  els.statusDetail = byId('yt-status-detail');
  els.cancel = byId('yt-cancel');
  els.wave = els.status ? els.status.querySelector('.detect-wave') : null;
  els.result = byId('yt-result');
  els.title = byId('yt-title');
  els.artist = byId('yt-artist');
  els.bpm = byId('yt-bpm');
  els.tempo = byId('yt-tempo');
  els.source = byId('yt-source');
  els.half = byId('yt-half');
  els.double = byId('yt-double');
  els.use = byId('yt-use');
  els.note = byId('yt-note');
  els.another = byId('yt-another');
  els.nobpm = byId('yt-nobpm');
  els.nobpmTitle = byId('yt-nobpm-title');
  els.nobpmArtist = byId('yt-nobpm-artist');
  els.nobpmAnother = byId('yt-nobpm-another');
  els.submit = els.form ? els.form.querySelector('button[type="submit"]') : null;

  if (!els.form || !els.input || !els.result || !els.nobpm || !els.status) return;
  els.form.addEventListener('submit', onSubmit);
  els.panel.addEventListener('click', onClick);
  window.addEventListener('beforeunload', abortRequest);
  if (els.source) els.source.textContent = SOURCE_LABEL;
  initialized = true;
  reset();
}

function isCurrent(req) {
  return req === requestSeq && state === 'loading';
}

function onShow() {
  if (!initialized) init();
  if (!els.panel) return;
  els.panel.classList.remove('hidden');
}

function onHide() {
  if (!initialized) return;
  if (state !== 'loading') return;
  requestSeq++;
  abortRequest();
  state = 'idle';
  setBusy(false);
  hideStatus();
  hideError();
  showForm();
}

function reset() {
  requestSeq++;
  abortRequest();
  state = 'idle';
  currentBpm = 0;
  track = null;
  timedOut = false;
  if (!initialized) return;
  els.form.reset();
  els.form.classList.remove('hidden');
  els.result.classList.add('hidden');
  els.nobpm.classList.add('hidden');
  hideError();
  hideStatus();
  setBusy(false);
}

function onSubmit(event) {
  if (event && event.preventDefault) event.preventDefault();
  if (state === 'loading') return;
  var parsed = Url.parse(els.input.value);
  if (!parsed.ok) { showError(parsed.message); return; }
  lookup(parsed.videoId);
}

function lookup(videoId) {
  if (state === 'loading') return;
  var req = ++requestSeq;
  state = 'loading';
  currentBpm = 0;
  track = null;
  timedOut = false;
  hideError();
  hideResultPanels();
  showForm();
  setBusy(true);
  setStatus('Buscando en Sonovault…', 'Consultando el tempo de catálogo', true);
  setTimeout(function () {
    if (state === 'loading' && els.cancel) els.cancel.focus();
  }, 0);

  timeoutTimer = setTimeout(function () {
    if (!isCurrent(req)) return;
    timedOut = true;
    abortRequest();
    failLookup('LOCAL_TIMEOUT', req);
  }, TIMEOUT_MS);

  var options = {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ videoId: videoId })
  };
  if (window.AbortController) {
    try {
      controller = new window.AbortController();
      options.signal = controller.signal;
    } catch (e) { controller = null; }
  }

  var request;
  try {
    if (typeof window.fetch !== 'function') throw new Error('fetch unavailable');
    request = window.fetch(API_URL, options);
  } catch (e) {
    failLookup('NETWORK', req);
    return;
  }
  if (!request || typeof request.then !== 'function') {
    failLookup('NETWORK', req);
    return;
  }

  request.then(function (response) {
    if (!isCurrent(req)) return;
    if (response.status === 200) {
      readSuccess(response, req);
      return;
    }
    readError(response, req);
  }, function () {
    if (!isCurrent(req)) return;
    failLookup(timedOut ? 'LOCAL_TIMEOUT' : 'NETWORK', req);
  });
}

function readSuccess(response, req) {
  var body;
  try { body = response.json(); } catch (e) { failLookup('UPSTREAM_INVALID_RESPONSE', req); return; }
  body.then(function (data) {
    if (!isCurrent(req)) return;
    if (!validTrack(data)) { failLookup('UPSTREAM_INVALID_RESPONSE', req); return; }
    clearRequest();
    setBusy(false);
    hideError();
    hideStatus();
    track = { title: data.title.trim(), artist: data.artist.trim() };
    if (data.bpm === null) {
      state = 'nobpm';
      showNoBpm();
      return;
    }
    currentBpm = B.toWholeBpm(data.bpm);
    state = 'result';
    showResult();
  }, function () {
    if (isCurrent(req)) failLookup('UPSTREAM_INVALID_RESPONSE', req);
  });
}

function readError(response, req) {
  var body;
  try { body = response.json(); } catch (e) { failLookup('UPSTREAM_INVALID_RESPONSE', req); return; }
  body.then(function (data) {
    if (!isCurrent(req)) return;
    var code = data && data.error && data.error.code;
    failLookup(typeof code === 'string' ? code : 'UPSTREAM_INVALID_RESPONSE', req);
  }, function () {
    if (isCurrent(req)) failLookup('UPSTREAM_INVALID_RESPONSE', req);
  });
}

function validTrack(data) {
  if (!data || typeof data !== 'object' || Object.prototype.toString.call(data) === '[object Array]') return false;
  if (typeof data.title !== 'string' || !data.title.trim()) return false;
  if (typeof data.artist !== 'string') return false;
  if (data.source !== 'sonovault') return false;
  if (data.bpm === null) return true;
  return typeof data.bpm === 'number' && isFinite(data.bpm) && data.bpm > 0;
}

function failLookup(code, req) {
  if (req !== requestSeq) return;
  clearRequest();
  state = 'idle';
  setBusy(false);
  showForm();
  showError(MESSAGES[code] || MESSAGES.UPSTREAM_UNAVAILABLE);
}

function showResult() {
  els.form.classList.add('hidden');
  els.nobpm.classList.add('hidden');
  els.result.classList.remove('hidden');
  els.title.textContent = track.title;
  els.artist.textContent = track.artist || 'Artista no disponible';
  els.bpm.textContent = B.formatBpm(currentBpm);
  els.source.textContent = SOURCE_LABEL;
  var valid = B.isValidBpm(currentBpm);
  els.tempo.textContent = valid ? window.SetlistTempo.tempoName(currentBpm) : 'Fuera del rango de 30 a 300 BPM';
  els.half.disabled = B.adjustBpm(currentBpm, 0.5) === null;
  els.double.disabled = B.adjustBpm(currentBpm, 2) === null;
  els.use.disabled = !valid;
  els.note.textContent = valid
    ? 'Se aplica solo a esta sesión. No se guarda en tu biblioteca.'
    : 'Este BPM está fuera del rango de la app (30–300) y no se puede aplicar.';
  setTimeout(function () { if (state === 'result') els.result.focus(); }, 0);
}

function showNoBpm() {
  els.form.classList.add('hidden');
  els.result.classList.add('hidden');
  els.nobpm.classList.remove('hidden');
  els.nobpmTitle.textContent = track.title;
  els.nobpmArtist.textContent = track.artist || 'Artista no disponible';
  setTimeout(function () { if (state === 'nobpm') els.nobpm.focus(); }, 0);
}

function showForm() {
  if (!els.form) return;
  els.form.classList.remove('hidden');
  if (els.result) els.result.classList.add('hidden');
  if (els.nobpm) els.nobpm.classList.add('hidden');
}

function hideResultPanels() {
  if (els.result) els.result.classList.add('hidden');
  if (els.nobpm) els.nobpm.classList.add('hidden');
}

function setBusy(busy) {
  if (!initialized) return;
  els.panel.setAttribute('aria-busy', busy ? 'true' : 'false');
  if (els.input) els.input.disabled = busy;
  if (els.submit) els.submit.disabled = busy;
}

function setStatus(title, detail, busy) {
  els.status.classList.remove('hidden');
  els.status.classList.toggle('busy', !!busy);
  els.statusTitle.textContent = title;
  els.statusDetail.textContent = detail;
  if (els.wave) els.wave.classList.toggle('hidden', !busy);
  if (els.cancel) els.cancel.classList.toggle('hidden', !busy);
}

function hideStatus() {
  if (!els.status) return;
  els.status.classList.add('hidden');
  els.status.classList.remove('busy');
  if (els.cancel) els.cancel.classList.add('hidden');
}

function showError(message) {
  hideStatus();
  els.error.textContent = message;
  els.error.classList.remove('hidden');
  els.error.focus();
}

function hideError() {
  if (!els.error) return;
  els.error.textContent = '';
  els.error.classList.add('hidden');
}

function clearRequest() {
  if (timeoutTimer) { clearTimeout(timeoutTimer); timeoutTimer = null; }
  controller = null;
}

function abortRequest() {
  if (timeoutTimer) { clearTimeout(timeoutTimer); timeoutTimer = null; }
  var active = controller;
  controller = null;
  if (active) { try { active.abort(); } catch (e) {} }
}

function findAction(node) {
  while (node && node !== els.panel) {
    if (node.getAttribute) {
      var action = node.getAttribute('data-action');
      if (action) return action;
    }
    node = node.parentNode;
  }
  return '';
}

function onClick(event) {
  var action = findAction(event.target);
  if (!action) return;
  if (action === 'yt-cancel') { cancelLookup(); return; }
  if (action === 'yt-use') { useResult(); return; }
  if (action === 'yt-another' || action === 'yt-nobpm-another') { reset(); els.input.focus(); return; }
  if (action === 'yt-half') { adjustResult(0.5); return; }
  if (action === 'yt-double') { adjustResult(2); }
}

function adjustResult(factor) {
  if (state !== 'result') return;
  var next = B.adjustBpm(currentBpm, factor);
  if (next === null) return;
  currentBpm = next;
  showResult();
}

function useResult() {
  if (state !== 'result' || !B.isValidBpm(currentBpm)) return;
  var applied = window.SetlistTempo.applyCatalogBpm(currentBpm);
  if (!applied) { showError(MESSAGES.OUT_OF_RANGE); return; }
  window.SetlistTempo.toast('Tempo de catálogo aplicado: ' + B.formatBpm(currentBpm) + ' BPM (solo esta sesión)');
  window.BpmDetector.close();
}

function cancelLookup() {
  if (state !== 'loading') return;
  requestSeq++;
  abortRequest();
  state = 'idle';
  setBusy(false);
  hideError();
  showForm();
  setStatus('Consulta cancelada', 'Puedes buscar otro enlace.', false);
  els.input.focus();
}

window.YoutubeBpm = {
  init: init,
  reset: reset,
  onShow: onShow,
  onHide: onHide
};

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
else init();
})();
