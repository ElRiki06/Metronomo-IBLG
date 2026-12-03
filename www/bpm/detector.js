/* Pantalla de análisis de BPM: decodificación local y comunicación con el Worker. */
(function () {
  'use strict';

  var B = window.BpmAnalysis;
var Y = window.YoutubeBpm;
  var WORKER_URL = 'bpm/detector.worker.js';

  var els = {};
  var selectedFile = null;
  var state = 'idle';
  var currentBpm = 0;
  var worker = null;
  var reader = null;
  var decodeContext = null;
  var requestSeq = 0;
  var triggerEl = null;
var analysisTimer = null;
var analyzedSeconds = 0;
var analyzedWholeTrack = false;
var sourceMode = 'file';

  function byId(id) { return document.getElementById(id); }

  function init() {
    if (!B) return;
    els.section = byId('view-detect');
    if (!els.section) return;
    els.setup = byId('detect-setup');
    els.result = byId('detect-result');
    els.noPulse = byId('detect-nopulse');
els.youtube = byId('detect-youtube');
els.sourceFile = els.section.querySelector('input[name="detect-source"][value="file"]');
els.sourceYoutube = els.section.querySelector('input[name="detect-source"][value="youtube"]');
    els.title = byId('detect-title');
    els.drop = byId('detect-drop');
    els.file = byId('detect-file');
    els.fileName = byId('detect-file-name');
    els.fileHint = byId('detect-file-hint');
    els.fileMeta = byId('detect-file-meta');
    els.fileAction = byId('detect-file-action');
    els.error = byId('detect-error');
    els.status = byId('detect-status');
    els.statusTitle = byId('detect-status-title');
    els.statusDetail = byId('detect-status-detail');
    els.cancel = els.status.querySelector('.detect-cancel');
    els.wave = els.status.querySelector('.detect-wave');
    els.analyze = byId('detect-analyze');
    els.bpm = byId('detect-bpm');
    els.tempoName = byId('detect-tempo-name');
    els.half = els.section.querySelector('[data-action="detect-half"]');
    els.double = els.section.querySelector('[data-action="detect-double"]');
els.resultNote = byId('detect-result-note');

    els.file.addEventListener('change', onFileChange);
    els.section.addEventListener('click', onSectionClick);
els.section.addEventListener('change', onSourceChange);
if (Y && Y.init) Y.init();
    resetAll();
  }

  function isCurrent(req) { return req === requestSeq && state === 'analyzing'; }

  function open() {
    if (!els.section) return;
    if (document.activeElement && document.activeElement !== document.body) triggerEl = document.activeElement;
    resetAll();
    window.SetlistTempo.showTab('detect');
    document.title = 'Detector de BPM · Setlist Tempo';
    setTimeout(function () { if (els.title) els.title.focus(); }, 0);
  }

  function close() {
    if (!els.section) return;
    var previous = triggerEl;
    triggerEl = null;
    window.SetlistTempo.showTab('metro');
    document.title = 'Setlist Tempo';
    setTimeout(function () {
      if (previous && document.body.contains(previous) && typeof previous.focus === 'function') {
        previous.focus();
      } else {
        var entry = document.querySelector('[data-action="open-detect"]');
        if (entry) entry.focus();
      }
    }, 30);
  }

  function onLeave() {
    resetAll();
    document.title = 'Setlist Tempo';
  }

  function resetAll() {
if (Y && Y.reset) Y.reset();
sourceMode = 'file';
syncSource();
if (els.youtube) els.youtube.classList.add('hidden');
 clearDeadline();
    requestSeq++;
    abortReader();
    closeDecodeContext();
    disposeWorker();
    selectedFile = null;
    currentBpm = 0;
    state = 'idle';
    analyzedSeconds = 0;
 analyzedWholeTrack = false;
 if (els.file) { els.file.value = ''; els.file.disabled = false; }
    hideError();
    hideStatus();
    if (els.setup) els.setup.classList.remove('hidden');
    if (els.result) els.result.classList.add('hidden');
    if (els.noPulse) els.noPulse.classList.add('hidden');
    renderFile(null);
    updateControls();
  }

  function renderFile(file) {
    if (!els.fileName) return;
    if (!file) {
      els.fileName.textContent = 'Elegir un archivo MP3';
      els.fileHint.textContent = 'Toca para buscar en tu dispositivo';
      els.fileMeta.textContent = 'MP3 · máx. 12 MB · 5 min';
      els.fileAction.classList.add('hidden');
      els.drop.classList.remove('has-file');
      return;
    }
    els.fileName.textContent = file.name;
    els.fileHint.textContent = B.formatBytes(file.size);
    els.fileMeta.textContent = 'MP3 · máx. 12 MB · 5 min';
    els.fileAction.classList.remove('hidden');
    els.drop.classList.add('has-file');
  }

  function updateControls() {
    if (!els.analyze) return;
    var busy = state === 'analyzing';
    els.analyze.disabled = state !== 'ready' || !selectedFile;
    els.analyze.textContent = busy ? 'Analizando…' : 'Analizar audio';
    els.file.disabled = busy;
    els.drop.classList.toggle('busy', busy);
  }

  function onFileChange() {
    var file = els.file.files && els.file.files[0];
    if (!file) return;
    hideError();
    hideStatus();
    var validation = B.validateFile(file);
    if (!validation.ok) {
      selectedFile = null;
      state = 'idle';
      els.file.value = '';
      renderFile(null);
      updateControls();
      showError(validation.message);
      return;
    }
    selectedFile = file;
    state = 'ready';
    els.setup.classList.remove('hidden');
    els.result.classList.add('hidden');
    els.noPulse.classList.add('hidden');
    renderFile(file);
    updateControls();
  }

  function onSourceChange(event) {
if (!event.target || event.target.name !== 'detect-source') return;
setSource(event.target.value);
}

function syncSource() {
if (els.sourceFile) els.sourceFile.checked = sourceMode === 'file';
if (els.sourceYoutube) els.sourceYoutube.checked = sourceMode === 'youtube';
}

function setSource(source) {
var next = source === 'youtube' ? 'youtube' : 'file';
if (next === sourceMode) { syncSource(); return; }
if (next === 'youtube') {
if (state === 'analyzing') { cancelAnalysis(); hideStatus(); }
if (els.setup) els.setup.classList.add('hidden');
if (els.result) els.result.classList.add('hidden');
if (els.noPulse) els.noPulse.classList.add('hidden');
if (els.youtube) els.youtube.classList.remove('hidden');
sourceMode = 'youtube';
syncSource();
if (Y && Y.onShow) Y.onShow();
return;
}
if (Y && Y.onHide) Y.onHide();
if (els.youtube) els.youtube.classList.add('hidden');
sourceMode = 'file';
syncSource();
renderFilePanel();
}

function renderFilePanel() {
if (!els.setup) return;
var result = state === 'result';
var nopulse = state === 'nopulse';
els.setup.classList.toggle('hidden', result || nopulse);
els.result.classList.toggle('hidden', !result);
els.noPulse.classList.toggle('hidden', !nopulse);
}

function onSectionClick(event) {
    var action = findAction(event.target);
    if (!action) return;
    if (action === 'detect-analyze') { startAnalysis(); return; }
if (action === 'detect-source-file') { setSource('file'); if (els.file) setTimeout(function () { els.file.focus(); }, 0); return; }
    if (action === 'detect-cancel') { cancelAnalysis(); return; }
    if (action === 'detect-another') { startAnother(); return; }
    if (action === 'detect-half') { adjustCurrent(0.5); return; }
    if (action === 'detect-double') { adjustCurrent(2); return; }
    if (action === 'detect-use') { useResult(); }
  }

  function findAction(node) {
    while (node && node !== els.section) {
      if (node.getAttribute) {
        var action = node.getAttribute('data-action');
        if (action) return action;
      }
      node = node.parentNode;
    }
    return '';
  }

  function startAnother() {
    if (state === 'analyzing') return;
    resetAll();
    els.file.click();
  }

  function startAnalysis() {
    if (state === 'analyzing') return;
    if (!selectedFile) { showError('Selecciona un archivo MP3.'); return; }
    var validation = B.validateFile(selectedFile);
    if (!validation.ok) { showError(validation.message); return; }

    var req = ++requestSeq;
    state = 'analyzing';
    currentBpm = 0;
    hideError();
    els.setup.classList.remove('hidden');
    els.result.classList.add('hidden');
    els.noPulse.classList.add('hidden');
    updateControls();
    setStatus('Preparando análisis', 'Comprobando el archivo…', true);
 startDeadline(req);

    var file = selectedFile;
    readFile(file).then(function (buffer) {
      if (!isCurrent(req)) return;
      setStatus('Preparando análisis', 'Decodificando el audio…', true);
      return decodeAudio(buffer).then(function (audioBuffer) {
        if (!isCurrent(req)) return;
        closeDecodeContext();
        var duration = B.validateDuration(audioBuffer.duration);
        if (!duration.ok) { failAnalysis(duration.message); return; }
        if (!audioBuffer.numberOfChannels || audioBuffer.sampleRate !== 44100) {
          failAnalysis('El audio debe tener una frecuencia de 44.100 Hz.');
          return;
        }

        var channels = [];
        for (var c = 0; c < audioBuffer.numberOfChannels; c++) channels.push(audioBuffer.getChannelData(c));
        var pcm = B.extractAnalysisWindow(channels, audioBuffer.length, audioBuffer.sampleRate);
 if (!pcm) { showNoPulse(); return; }
 analyzedSeconds = pcm.length / audioBuffer.sampleRate;
 analyzedWholeTrack = pcm.length >= audioBuffer.length;
        
        setStatus('Analizando el ritmo', analyzedWholeTrack ? 'Analizando la canción completa…' : 'Analizando un fragmento de ' + Math.max(1, Math.round(analyzedSeconds)) + ' s…', true);
        runWorker(pcm, req);
      });
    }).catch(function (err) {
      if (!isCurrent(req)) return;
      closeDecodeContext();
      failAnalysis(messageForError(err));
    });
  }

  function startDeadline(req) {
 clearDeadline();
 analysisTimer = setTimeout(function () {
 analysisTimer = null;
 if (!isCurrent(req)) return;
 requestSeq++;
 failAnalysis('El análisis superó el límite de 30 segundos. Prueba con otra canción o un archivo más ligero.');
 }, Number(B.ANALYSIS_TIMEOUT_MS) || 30000);
 }

 function clearDeadline() {
 if (!analysisTimer) return;
 clearTimeout(analysisTimer);
 analysisTimer = null;
 }

 function readFile(file) {
    return new Promise(function (resolve, reject) {
      if (!window.FileReader) { reject({ code: 'unsupported' }); return; }
      abortReader();
      var r = new FileReader();
      reader = r;
      r.onload = function () { if (reader === r) reader = null; resolve(r.result); };
      r.onerror = function () { if (reader === r) reader = null; reject({ code: 'read' }); };
      r.onabort = function () { if (reader === r) reader = null; reject({ code: 'aborted' }); };
      r.readAsArrayBuffer(file);
    });
  }

  function abortReader() {
    var r = reader;
    reader = null;
    if (r && r.readyState === 1) { try { r.abort(); } catch (e) {} }
  }

  function decodeAudio(arrayBuffer) {
    return new Promise(function (resolve, reject) {
      var Ctx = window.OfflineAudioContext || window.webkitOfflineAudioContext;
      if (!Ctx) { reject({ code: 'unsupported' }); return; }
      var ctx;
      try { ctx = new Ctx(1, 1, 44100); } catch (e) { reject({ code: 'unsupported' }); return; }
      decodeContext = ctx;
      var settled = false;
      function done(buffer) { if (settled) return; settled = true; resolve(buffer); }
      function fail(error) { if (settled) return; settled = true; reject({ code: 'decode', error: error }); }
      var result;
      try {
        result = ctx.decodeAudioData(arrayBuffer, done, fail);
      } catch (e) {
        fail(e);
        return;
      }
      if (result && typeof result.then === 'function') result.then(done, fail);
    });
  }

  function closeDecodeContext() {
    var ctx = decodeContext;
    decodeContext = null;
    if (!ctx) return;
    try {
      var result = ctx.close && ctx.close();
      if (result && typeof result.catch === 'function') result.catch(function () {});
    } catch (e) {}
  }

  function runWorker(pcm, req) {
    disposeWorker();
    var w;
    try {
      w = new Worker(WORKER_URL);
    } catch (e) {
      failAnalysis('No se pudo iniciar el motor de análisis. Vuelve a intentarlo.');
      return;
    }
    worker = w;
    w.onmessage = function (event) {
      if (!isCurrent(req)) return;
      var data = event.data || {};
      if (data.type === 'result') {
        var detected = B.toWholeBpm(Number(data.bpm));
        if (!B.isValidBpm(detected)) { failAnalysis('El tempo detectado no es válido. Prueba con otra canción.'); return; }
        disposeWorker();
        showResult(detected);
      } else if (data.type === 'no-pulse') {
        disposeWorker();
        showNoPulse();
      } else if (data.type === 'error') {
        disposeWorker();
        failAnalysis(messageForWorkerError(data));
      }
    };
    w.onerror = function () {
      if (!isCurrent(req)) return;
      disposeWorker();
      failAnalysis('El análisis se interrumpió. Vuelve a intentarlo.');
    };
    try {
      w.postMessage({ type: 'analyze', sampleRate: 44100, pcm: pcm }, [pcm.buffer]);
    } catch (e) {
      failAnalysis('No se pudo enviar el audio al análisis. Vuelve a intentarlo.');
    }
  }

  function disposeWorker() {
    var w = worker;
    worker = null;
    if (!w) return;
    w.onmessage = null;
    w.onerror = null;
    try { w.terminate(); } catch (e) {}
  }

  function showResult(bpm) {
 clearDeadline();
    currentBpm = B.toWholeBpm(bpm);
    state = 'result';
    els.setup.classList.add('hidden');
    els.result.classList.remove('hidden');
    els.noPulse.classList.add('hidden');
    renderResult();
    updateControls();
    if (els.resultNote) {
 els.resultNote.textContent = 'Se analizó ' + (analyzedWholeTrack ? 'la canción completa' : 'un fragmento de ' + Math.max(1, Math.round(analyzedSeconds)) + ' s') + '; puedes ajustar el tempo después en el metrónomo.';
 }
 els.result.focus();
  }

  function renderResult() {
    els.bpm.textContent = B.formatBpm(currentBpm);
    els.tempoName.textContent = window.SetlistTempo.tempoName(currentBpm);
    els.half.disabled = B.adjustBpm(currentBpm, 0.5) === null;
    els.double.disabled = B.adjustBpm(currentBpm, 2) === null;
  }

  function adjustCurrent(factor) {
    if (state !== 'result') return;
    var next = B.adjustBpm(currentBpm, factor);
    if (next === null) return;
    currentBpm = next;
    renderResult();
  }

  function useResult() {
    if (state !== 'result' || !B.isValidBpm(currentBpm)) return;
    window.SetlistTempo.setBpm(currentBpm, { persist: true });
    window.SetlistTempo.toast('Tempo aplicado: ' + B.formatBpm(currentBpm) + ' BPM');
    close();
  }

  function cancelAnalysis() {
 clearDeadline();
    if (state !== 'analyzing') return;
    requestSeq++;
    abortReader();
    closeDecodeContext();
    disposeWorker();
    state = selectedFile ? 'ready' : 'idle';
    els.setup.classList.remove('hidden');
    els.result.classList.add('hidden');
    els.noPulse.classList.add('hidden');
    setStatus('Análisis cancelado', 'Puedes analizar el archivo de nuevo.', false);
    updateControls();
  }

  function showNoPulse() {
 clearDeadline();
    state = 'nopulse';
    els.setup.classList.add('hidden');
    els.result.classList.add('hidden');
    els.noPulse.classList.remove('hidden');
    updateControls();
    els.noPulse.focus();
  }

  function failAnalysis(message) {
 clearDeadline();
    disposeWorker();
    closeDecodeContext();
    abortReader();
    state = selectedFile ? 'ready' : 'idle';
    els.setup.classList.remove('hidden');
    els.result.classList.add('hidden');
    els.noPulse.classList.add('hidden');
    showError(message);
    updateControls();
  }

  function setStatus(title, detail, busy) {
    els.status.classList.remove('hidden');
    els.status.classList.toggle('busy', !!busy);
    els.statusTitle.textContent = title;
    els.statusDetail.textContent = detail;
    els.wave.classList.toggle('hidden', !busy);
    els.cancel.classList.toggle('hidden', !busy);
  }

  function hideStatus() {
    if (els.status) els.status.classList.add('hidden');
    if (els.status) els.status.classList.remove('busy');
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

  function messageForWorkerError(data) {
    if (data.code === 'engine') return 'No se pudo cargar el motor de análisis. Vuelve a intentarlo.';
    if (data.code === 'bad-audio') return 'No se pudo leer el audio para el análisis.';
    return 'No se pudo analizar el audio. Prueba con otra canción.';
  }

  function messageForError(err) {
    if (err && err.code === 'unsupported') return 'Este navegador no puede decodificar audio para el análisis.';
    if (err && err.code === 'read') return 'No se pudo leer el archivo.';
    if (err && err.code === 'aborted') return 'Análisis cancelado.';
    return 'No se pudo decodificar el audio. Comprueba que el MP3 no esté dañado.';
  }

  window.BpmDetector = { open: open, close: close, onLeave: onLeave };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();