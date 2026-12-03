(function () {
  'use strict';

  /* JS deliberadamente conservador (sin ?., ??, async) para WebViews antiguos de Android. */

  var STORE_KEY = 'setlisttempo.v1';
  var MIN_BPM = 30, MAX_BPM = 300, DEG_PER_BPM = 3; // 360 grados = 120 BPM

  /* ================= utilidades ================= */
  function $(id) { return document.getElementById(id); }
  function clamp(v, a, b) { return Math.min(b, Math.max(a, v)); }
  function roundBpm(v) { return Math.round(v); }
  function uid() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 7); }
  var ESC = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return ESC[c]; }); }
  function fmt(b) { return String(roundBpm(b)); }
  function tempoName(b) {
    if (b < 60) return 'Largo';
    if (b < 76) return 'Adagio';
    if (b < 108) return 'Andante';
    if (b < 120) return 'Moderato';
    if (b < 156) return 'Allegro';
    if (b < 176) return 'Vivace';
    if (b < 200) return 'Presto';
    return 'Prestissimo';
  }

  /* ================= estado persistente ================= */
  function sanitizeSong(s) {
    if (!s || typeof s.title !== 'string' || !s.title.trim()) return null;
    var bpm = parseFloat(s.bpm);
    if (!isFinite(bpm)) return null;
    return {
      id: String(s.id || uid()),
      title: s.title.trim().slice(0, 80),
      artist: String(s.artist || '').slice(0, 80),
      bpm: clamp(roundBpm(bpm), MIN_BPM, MAX_BPM),
      beats: clamp(parseInt(s.beats, 10) || 4, 1, 12),
      notes: String(s.notes || '').slice(0, 500),
      created: s.created || Date.now()
    };
  }
  function sanitizeSongs(arr) {
    var out = [];
    if (!Array.isArray(arr)) return out;
    for (var i = 0; i < arr.length; i++) { var s = sanitizeSong(arr[i]); if (s) out.push(s); }
    return out;
  }
  function sanitizePlaylists(arr) {
    var out = [];
    if (!Array.isArray(arr)) return out;
    for (var i = 0; i < arr.length; i++) {
      var p = arr[i];
      if (!p || typeof p.name !== 'string' || !p.name.trim()) continue;
      out.push({
        id: String(p.id || uid()),
        name: p.name.trim().slice(0, 60),
        songIds: Array.isArray(p.songIds) ? p.songIds.map(String) : []
      });
    }
    return out;
  }
  function normalize(d) {
    d = d || {};
    var st = {
      songs: sanitizeSongs(d.songs),
      playlists: sanitizePlaylists(d.playlists),
      bpm: clamp(roundBpm(parseFloat(d.bpm) || 100), MIN_BPM, MAX_BPM),
      beats: clamp(parseInt(d.beats, 10) || 4, 1, 12),
      sound: d.sound !== false
    };
    pruneMissing(st);
    return st;
  }
  function pruneMissing(st) {
    var ids = {};
    st.songs.forEach(function (s) { ids[s.id] = true; });
    st.playlists.forEach(function (p) {
      p.songIds = p.songIds.filter(function (id) { return ids[id]; });
    });
  }
  function load() {
    try {
      var raw = localStorage.getItem(STORE_KEY);
      if (raw) return normalize(JSON.parse(raw));
    } catch (e) {}
    return normalize({});
  }
  var state = load();
var persistedBpm = state.bpm;
  var saveTimer = null;
  function save() {
 var snapshot = { songs: state.songs, playlists: state.playlists, bpm: persistedBpm, beats: state.beats, sound: state.sound };
 try { localStorage.setItem(STORE_KEY, JSON.stringify(snapshot)); } catch (e) {}
}
  function saveSoon() { clearTimeout(saveTimer); saveTimer = setTimeout(save, 250); }

  function songById(id) { for (var i = 0; i < state.songs.length; i++) if (state.songs[i].id === id) return state.songs[i]; return null; }
  function plById(id) { for (var i = 0; i < state.playlists.length; i++) if (state.playlists[i].id === id) return state.playlists[i]; return null; }

  /* estado de ejecución (no se guarda) */
  var run = { tab: 'metro', plOpen: null, current: null, list: null, search: '', sort: 'title', catalogBpm: false };

  /* ================= toast ================= */
  var toastTimer = null;
  function toast(msg) {
    var t = $('toast');
    t.textContent = msg;
    t.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { t.classList.remove('show'); }, 2200);
  }

  /* ================= motor del metrónomo ================= */
  var audioCtx = null, playing = false, timer = null, nextNoteTime = 0, beatIdx = 0, flashQ = [];
  var wake = null;

  function ensureAudio() {
    if (!audioCtx) {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return false;
      audioCtx = new AC();
    }
    if (audioCtx.state === 'suspended' && audioCtx.resume) audioCtx.resume();
    return true;
  }
  function scheduleClick(time, accent) {
    if (!state.sound) return;
    var osc = audioCtx.createOscillator();
    var g = audioCtx.createGain();
    osc.type = 'triangle';
    osc.frequency.value = accent ? 1500 : 1000;
    g.gain.setValueAtTime(0.0001, time);
    g.gain.exponentialRampToValueAtTime(accent ? 1 : 0.65, time + 0.003);
    g.gain.exponentialRampToValueAtTime(0.0001, time + 0.055);
    osc.connect(g);
    g.connect(audioCtx.destination);
    osc.start(time);
    osc.stop(time + 0.07);
  }
  function scheduler() {
    while (nextNoteTime < audioCtx.currentTime + 0.12) {
      scheduleClick(nextNoteTime, beatIdx === 0);
      flashQ.push({ t: nextNoteTime, beat: beatIdx });
      nextNoteTime += 60 / state.bpm;
      beatIdx = (beatIdx + 1) % state.beats;
    }
  }
  function clearFlash() {
    var d = $('beats').children;
    for (var i = 0; i < d.length; i++) d[i].classList.remove('on');
  }
  function flash(beat) {
    clearFlash();
    var d = $('beats').children;
    if (d[beat]) d[beat].classList.add('on');
  }
  function drawLoop() {
    if (!playing) return;
    var t = audioCtx.currentTime;
    while (flashQ.length && flashQ[0].t <= t) flash(flashQ.shift().beat);
    requestAnimationFrame(drawLoop);
  }
  function lockScreen() {
    try {
      if (navigator.wakeLock && navigator.wakeLock.request) {
        navigator.wakeLock.request('screen').then(function (l) { wake = l; }, function () {});
      }
    } catch (e) {}
  }
  function unlockScreen() { try { if (wake) { wake.release(); wake = null; } } catch (e) {} }
  function updatePlayBtn() {
    var b = $('btn-play');
    b.innerHTML = playing ? '&#9632; Parar' : '&#9654; Iniciar';
    if (playing) b.classList.add('on'); else b.classList.remove('on');
  }
  function start() {
    if (!ensureAudio()) { toast('Este dispositivo no soporta audio web'); return; }
    playing = true;
    beatIdx = 0;
    flashQ = [];
    nextNoteTime = audioCtx.currentTime + 0.08;
    timer = setInterval(scheduler, 25);
    scheduler();
    drawLoop();
    lockScreen();
    updatePlayBtn();
  }
  function stop() {
    playing = false;
    clearInterval(timer);
    flashQ = [];
    clearFlash();
    unlockScreen();
    updatePlayBtn();
  }
  function togglePlay() { if (playing) stop(); else start(); }

  /* ================= tempo ================= */
  function setBpm(v, opts) {
var transient = run.catalogBpm;
if (opts && opts.persist === true) transient = false;
else if (opts && opts.transient === true) transient = true;
    state.bpm = clamp(roundBpm(v), MIN_BPM, MAX_BPM);
if (!transient) { run.catalogBpm = false; persistedBpm = state.bpm; }
    renderMetro();
    saveSoon();
  }
  function applyCatalogBpm(v) {
var bpm = roundBpm(v);
if (!isFinite(bpm) || bpm < MIN_BPM || bpm > MAX_BPM) return false;
run.current = null;
run.list = null;
run.catalogBpm = true;
state.bpm = bpm;
beatIdx = 0;
taps = [];
renderMetro();
saveSoon();
return true;
}

function setBeats(n) {
    state.beats = clamp(n, 1, 12);
    beatIdx = beatIdx % state.beats;
    renderBeats();
    saveSoon();
  }

  /* ---- tap tempo ---- */
  var taps = [];
  function tap() {
    var now = Date.now();
    if (taps.length && now - taps[taps.length - 1] > 2000) taps = [];
    taps.push(now);
    if (taps.length > 8) taps.shift();
    if (taps.length >= 2) {
      var total = taps[taps.length - 1] - taps[0];
      if (total > 0) setBpm(Math.round(60000 / (total / (taps.length - 1))), { persist: true });
    }
    var b = $('btn-tap');
    b.classList.add('pulse');
    setTimeout(function () { b.classList.remove('pulse'); }, 90);
    try { if (navigator.vibrate) navigator.vibrate(8); } catch (e) {}
  }

  /* ---- rueda ---- */
  function buildTicks() {
    var NS = 'http://www.w3.org/2000/svg', g = $('wheel-rot');
    for (var i = 0; i < 24; i++) {
      var major = i % 2 === 0;
      var l = document.createElementNS(NS, 'line');
      l.setAttribute('class', 'tick' + (i === 0 ? ' t0' : (major ? ' major' : '')));
      l.setAttribute('x1', '0'); l.setAttribute('y1', '-132');
      l.setAttribute('x2', '0'); l.setAttribute('y2', major ? '-110' : '-120');
      l.setAttribute('transform', 'rotate(' + (i * 15) + ')');
      g.appendChild(l);
    }
  }
  var wheel = $('wheel'), drag = null;
  function angleOf(pt) {
    var r = wheel.getBoundingClientRect();
    return Math.atan2(pt.clientY - (r.top + r.height / 2), pt.clientX - (r.left + r.width / 2)) * 180 / Math.PI;
  }
  function dragStart(pt) { drag = { last: angleOf(pt), acc: state.bpm }; }
  function dragMove(pt) {
    if (!drag) return;
    var a = angleOf(pt), d = a - drag.last;
    if (d > 180) d -= 360;
    if (d < -180) d += 360;
    drag.last = a;
    drag.acc = clamp(drag.acc + d / DEG_PER_BPM, MIN_BPM, MAX_BPM);
    var v = Math.round(drag.acc);
    if (v !== state.bpm) setBpm(v);
  }
  function dragEnd() { drag = null; }

  wheel.addEventListener('touchstart', function (e) { e.preventDefault(); if (e.touches.length) dragStart(e.touches[0]); }, { passive: false });
  wheel.addEventListener('touchmove', function (e) { e.preventDefault(); if (e.touches.length) dragMove(e.touches[0]); }, { passive: false });
  wheel.addEventListener('touchend', dragEnd);
  wheel.addEventListener('touchcancel', dragEnd);
  wheel.addEventListener('mousedown', function (e) { e.preventDefault(); dragStart(e); });
  document.addEventListener('mousemove', function (e) { if (drag) dragMove(e); });
  document.addEventListener('mouseup', dragEnd);
  wheel.addEventListener('wheel', function (e) { e.preventDefault(); setBpm(state.bpm + (e.deltaY < 0 ? 1 : -1)); }, { passive: false });

  var tapBtn = $('btn-tap');
  tapBtn.addEventListener('touchstart', function (e) { e.preventDefault(); tap(); }, { passive: false });
  tapBtn.addEventListener('mousedown', function (e) { e.preventDefault(); tap(); });
  tapBtn.addEventListener('click', function (e) { if (e.detail === 0) tap(); }); // teclado

  /* ================= carga de canciones / playlists ================= */
  function loadSong(id) {
    var s = songById(id);
    if (!s) return;
    state.bpm = s.bpm;
persistedBpm = state.bpm;
run.catalogBpm = false;
    state.beats = s.beats || 4;
    run.current = id;
    beatIdx = beatIdx % state.beats;
    renderBeats();
    renderMetro();
    save();
  }
  function syncListIndex() {
    if (!run.list) return;
    var pl = plById(run.list.id);
    if (!pl) { run.list = null; return; }
    var i = run.current ? pl.songIds.indexOf(run.current) : -1;
    if (i < 0) run.list = null; else run.list.index = i;
  }
  function playFromList(plId, index) {
    var pl = plById(plId);
    if (!pl || !pl.songIds.length) { toast('La playlist está vacía'); return; }
    index = clamp(index, 0, pl.songIds.length - 1);
    run.list = { id: plId, index: index };
    loadSong(pl.songIds[index]);
    showTab('metro');
  }
  function stepList(delta) {
    if (!run.list) return;
    var pl = plById(run.list.id);
    if (!pl) return;
    var i = run.list.index + delta;
    if (i < 0 || i >= pl.songIds.length) return;
    run.list.index = i;
    loadSong(pl.songIds[i]);
  }
  function deleteSong(id) {
    state.songs = state.songs.filter(function (s) { return s.id !== id; });
    pruneMissing(state);
    if (run.current === id) run.current = null;
    syncListIndex();
    save();
    renderAll();
  }

  /* ================= render ================= */
  function renderBeats() {
    var h = '';
    for (var i = 0; i < state.beats; i++) h += '<span class="dot' + (i === 0 ? ' first' : '') + '"></span>';
    $('beats').innerHTML = h;
  }
  function renderMetro() {
    $('bpm-val').textContent = fmt(state.bpm);
    $('tempo-name').textContent = tempoName(state.bpm);
    $('wheel-rot').setAttribute('transform', 'rotate(' + ((state.bpm * DEG_PER_BPM) % 360) + ')');
    $('sel-beats').value = String(state.beats);
    $('chk-sound').checked = !!state.sound;

    var s = run.current ? songById(run.current) : null;
    if (run.current && !s) run.current = null;
    $('now-title').textContent = s ? s.title : 'Tempo libre';
    var sub = 'Gira la rueda o toca TAP';
    if (s) {
      sub = s.artist || '';
      if (roundBpm(s.bpm) !== roundBpm(state.bpm)) sub = (sub ? sub + ' · ' : '') + 'original: ' + fmt(s.bpm) + ' BPM';
    }
    $('now-sub').textContent = sub;
if (run.catalogBpm) {
$('now-title').textContent = 'Tempo de catálogo';
$('now-sub').textContent = 'Sonovault · solo esta sesión';
}

    var lb = $('listbar');
    var pl = run.list ? plById(run.list.id) : null;
    if (run.list && !pl) run.list = null;
    if (pl) {
      lb.classList.remove('hidden');
      $('listbar-name').textContent = pl.name;
      $('listbar-pos').textContent = (run.list.index + 1) + ' de ' + pl.songIds.length;
      $('btn-prev').disabled = run.list.index <= 0;
      $('btn-next').disabled = run.list.index >= pl.songIds.length - 1;
    } else {
      lb.classList.add('hidden');
    }
  }
  function visibleSongs() {
    var q = run.search.trim().toLowerCase();
    var list = state.songs.filter(function (s) {
      if (!q) return true;
      return s.title.toLowerCase().indexOf(q) >= 0 ||
             s.artist.toLowerCase().indexOf(q) >= 0 ||
             fmt(s.bpm).indexOf(q) === 0;
    });
    list.sort(function (a, b) {
      if (run.sort === 'bpm') return a.bpm - b.bpm || a.title.localeCompare(b.title);
      if (run.sort === 'recent') return b.created - a.created;
      return a.title.toLowerCase().localeCompare(b.title.toLowerCase());
    });
    return list;
  }
  function renderLibrary() {
    var list = visibleSongs(), h = '';
    if (!state.songs.length) {
      h = '<div class="empty">Tu biblioteca está vacía.<br>Toca <b>+ Canción</b> para agregar títulos con su tempo.</div>';
    } else if (!list.length) {
      h = '<div class="empty">Sin resultados.</div>';
    } else {
      list.forEach(function (s) {
        h += '<div class="row">' +
          '<div class="row-main" data-action="load-song" data-id="' + esc(s.id) + '">' +
            '<div class="row-title">' + esc(s.title) + '</div>' +
            '<div class="row-sub">' + esc(s.artist ? s.artist + ' · ' : '') + s.beats + ' pulsos</div>' +
          '</div>' +
          '<div class="bpm-badge">' + fmt(s.bpm) + '</div>' +
          '<div class="mini"><button data-action="song-menu" data-id="' + esc(s.id) + '" aria-label="Opciones">&#8943;</button></div>' +
        '</div>';
      });
    }
    $('song-list').innerHTML = h;
  }
  function renderPlaylists() {
    var open = run.plOpen ? plById(run.plOpen) : null;
    if (!open) run.plOpen = null;
    $('pl-index').classList.toggle('hidden', !!open);
    $('pl-detail').classList.toggle('hidden', !open);
    var h = '';
    if (!open) {
      if (!state.playlists.length) {
        h = '<div class="empty">Aún no tienes playlists.<br>Crea una para armar tu repertorio o setlist.</div>';
      } else {
        state.playlists.forEach(function (p) {
          h += '<div class="row" data-action="open-playlist" data-id="' + esc(p.id) + '">' +
            '<div class="row-main"><div class="row-title">' + esc(p.name) + '</div>' +
            '<div class="row-sub">' + p.songIds.length + (p.songIds.length === 1 ? ' canción' : ' canciones') + '</div></div>' +
            '<div class="row-num">&#8250;</div></div>';
        });
      }
      $('pl-list').innerHTML = h;
      return;
    }
    $('pl-title').textContent = open.name;
    $('pl-meta').textContent = open.songIds.length + (open.songIds.length === 1 ? ' canción' : ' canciones');
    if (!open.songIds.length) {
      h = '<div class="empty">Playlist vacía.<br>Toca <b>+ Canciones</b> para agregar desde tu biblioteca.</div>';
    }
    open.songIds.forEach(function (id, i) {
      var s = songById(id);
      if (!s) return;
      var on = run.list && run.list.id === open.id && run.list.index === i;
      h += '<div class="row' + (on ? ' playing' : '') + '">' +
        '<div class="row-num">' + (i + 1) + '</div>' +
        '<div class="row-main" data-action="pl-play-from" data-index="' + i + '">' +
          '<div class="row-title">' + esc(s.title) + '</div>' +
          '<div class="row-sub">' + esc(s.artist || '') + '</div></div>' +
        '<div class="bpm-badge">' + fmt(s.bpm) + '</div>' +
        '<div class="mini">' +
          '<button data-action="pl-up" data-index="' + i + '" aria-label="Subir">&#8593;</button>' +
          '<button data-action="pl-down" data-index="' + i + '" aria-label="Bajar">&#8595;</button>' +
          '<button data-action="pl-remove" data-index="' + i + '" aria-label="Quitar">&#10005;</button>' +
        '</div></div>';
    });
    $('pl-songs').innerHTML = h;
  }
  function renderAll() { renderMetro(); renderLibrary(); renderPlaylists(); }

  function showTab(name) {
    if (run.tab === 'detect' && name !== 'detect' && window.BpmDetector) window.BpmDetector.onLeave();
    run.tab = name;
    ['metro', 'library', 'playlists', 'detect'].forEach(function (t) {
      var v = $('view-' + t);
      if (t === name) v.classList.add('active'); else v.classList.remove('active');
    });
    $('app').classList.toggle('detecting', name === 'detect');
    var btns = document.querySelectorAll('.nav-btn');
    for (var i = 0; i < btns.length; i++) {
      if (btns[i].getAttribute('data-tab') === name) btns[i].classList.add('active');
      else btns[i].classList.remove('active');
    }
    if (name === 'library') renderLibrary();
    if (name === 'playlists') renderPlaylists();
    $('main').scrollTop = 0;
  }

  /* ================= modales ================= */
  var modalApi = {};
  function openModal(html) { $('modal-card').innerHTML = html; $('modal').classList.remove('hidden'); }
  function closeModal() { $('modal').classList.add('hidden'); $('modal-card').innerHTML = ''; modalApi = {}; }
  function isModalOpen() { return !$('modal').classList.contains('hidden'); }
  function setErr(msg) { var e = $('f-err'); if (e) e.textContent = msg; }

  function confirmModal(msg, okLabel, yes) {
    openModal('<p>' + esc(msg) + '</p><div class="modal-actions">' +
      '<button class="btn" data-m="cancel">Cancelar</button>' +
      '<button class="btn danger" data-m="yes">' + esc(okLabel) + '</button></div>');
    modalApi = { cancel: closeModal, yes: function () { closeModal(); yes(); } };
  }
  function textModal(title, label, value, okLabel, cb) {
    openModal('<h3>' + esc(title) + '</h3><label>' + esc(label) +
      '<input id="f-text" type="text" maxlength="60" value="' + esc(value) + '"></label>' +
      '<div id="f-err" class="err"></div><div class="modal-actions">' +
      '<button class="btn" data-m="cancel">Cancelar</button>' +
      '<button class="btn primary" data-m="ok">' + esc(okLabel) + '</button></div>');
    modalApi = {
      cancel: closeModal,
      ok: function () {
        var v = $('f-text').value.trim();
        if (!v) { setErr('Escribe un nombre.'); return; }
        closeModal(); cb(v);
      }
    };
  }
  function bpmModal() {
    openModal('<h3>Escribir tempo</h3><label>BPM (' + MIN_BPM + '–' + MAX_BPM + ')' +
      '<input id="f-bpm" type="number" inputmode="numeric" step="1" value="' + esc(fmt(state.bpm)) + '"></label>' +
      '<div id="f-err" class="err"></div><div class="modal-actions">' +
      '<button class="btn" data-m="cancel">Cancelar</button>' +
      '<button class="btn primary" data-m="ok">Aplicar</button></div>');
    modalApi = {
      cancel: closeModal,
      ok: function () {
        var v = parseFloat(String($('f-bpm').value).replace(',', '.'));
        if (!isFinite(v) || v < MIN_BPM || v > MAX_BPM) { setErr('Usa un valor entre ' + MIN_BPM + ' y ' + MAX_BPM + '.'); return; }
        closeModal(); setBpm(v, { persist: true });
      }
    };
    setTimeout(function () { var f = $('f-bpm'); if (f) { f.focus(); f.select(); } }, 50);
  }

  function songForm(song, defaults, fromMetro) {
    var s = song || {}, d = defaults || {};
    var bpm = d.bpm !== undefined ? d.bpm : (s.bpm !== undefined ? s.bpm : state.bpm);
    var beats = d.beats !== undefined ? d.beats : (s.beats || 4);
    var opts = '';
    for (var i = 1; i <= 12; i++) opts += '<option value="' + i + '"' + (i === beats ? ' selected' : '') + '>' + i + '</option>';
    openModal('<h3>' + (song ? 'Editar canción' : 'Nueva canción') + '</h3>' +
      '<label>Título<input id="f-title" type="text" maxlength="80" value="' + esc(s.title || '') + '"></label>' +
      '<label>Artista (opcional)<input id="f-artist" type="text" maxlength="80" value="' + esc(s.artist || '') + '"></label>' +
      '<label>Tempo (BPM)<input id="f-bpm" type="number" inputmode="numeric" step="1" value="' + esc(fmt(bpm)) + '"></label>' +
      '<label>Pulsos por compás<select id="f-beats">' + opts + '</select></label>' +
      '<label>Notas (opcional)<textarea id="f-notes" rows="2" maxlength="500">' + esc(s.notes || '') + '</textarea></label>' +
      '<div id="f-err" class="err"></div><div class="modal-actions">' +
      '<button class="btn" data-m="cancel">Cancelar</button>' +
      '<button class="btn primary" data-m="ok">Guardar</button></div>');
    modalApi = {
      cancel: closeModal,
      ok: function () {
        var title = $('f-title').value.trim();
        var v = parseFloat(String($('f-bpm').value).replace(',', '.'));
        if (!title) { setErr('Falta el título.'); return; }
        if (!isFinite(v) || v < MIN_BPM || v > MAX_BPM) { setErr('El tempo debe estar entre ' + MIN_BPM + ' y ' + MAX_BPM + '.'); return; }
        var data = {
          title: title,
          artist: $('f-artist').value.trim(),
          bpm: roundBpm(v),
          beats: parseInt($('f-beats').value, 10) || 4,
          notes: $('f-notes').value.trim()
        };
        if (song) {
          Object.assign(song, data);
        } else {
          var ns = sanitizeSong(Object.assign({ id: uid(), created: Date.now() }, data));
          state.songs.push(ns);
          if (fromMetro) run.current = ns.id;
        }
        save();
        closeModal();
        renderAll();
        toast('Guardado');
      }
    };
  }

  function songMenu(id) {
    var s = songById(id);
    if (!s) return;
    openModal('<h3>' + esc(s.title) + '</h3><div class="menu">' +
      '<button class="btn" data-m="edit">Editar</button>' +
      '<button class="btn" data-m="addpl">Agregar a playlist</button>' +
      '<button class="btn danger" data-m="del">Eliminar</button></div>' +
      '<div class="modal-actions"><button class="btn" data-m="cancel">Cerrar</button></div>');
    modalApi = {
      cancel: closeModal,
      edit: function () { songForm(s); },
      addpl: function () { addToPlaylistModal(id); },
      del: function () {
        confirmModal('¿Eliminar "' + s.title + '"? También se quitará de las playlists.', 'Eliminar', function () { deleteSong(id); });
      }
    };
  }

  function newPlaylist(cb) {
    textModal('Nueva playlist', 'Nombre', '', 'Crear', function (name) {
      var p = { id: uid(), name: name, songIds: [] };
      state.playlists.push(p);
      save();
      renderPlaylists();
      if (cb) cb(p);
    });
  }
  function addToPlaylistModal(songId) {
    var h = '<h3>Agregar a playlist</h3><div class="menu">';
    state.playlists.forEach(function (p) {
      h += '<button class="btn" data-m="pick" data-id="' + esc(p.id) + '">' + esc(p.name) + '</button>';
    });
    h += '<button class="btn" data-m="newpl">+ Nueva playlist</button></div>' +
      '<div class="modal-actions"><button class="btn" data-m="cancel">Cerrar</button></div>';
    openModal(h);
    function addTo(p) {
      if (p.songIds.indexOf(songId) >= 0) { toast('Ya está en "' + p.name + '"'); return; }
      p.songIds.push(songId);
      save();
      renderPlaylists();
      toast('Agregada a "' + p.name + '"');
    }
    modalApi = {
      cancel: closeModal,
      pick: function (el) { var p = plById(el.getAttribute('data-id')); closeModal(); if (p) addTo(p); },
      newpl: function () { newPlaylist(function (p) { addTo(p); }); }
    };
  }
  function pickSongsModal(pl) {
    if (!state.songs.length) {
      openModal('<p>Primero agrega canciones a tu biblioteca.</p><div class="modal-actions"><button class="btn" data-m="cancel">Cerrar</button></div>');
      modalApi = { cancel: closeModal };
      return;
    }
    var sorted = state.songs.slice().sort(function (a, b) { return a.title.toLowerCase().localeCompare(b.title.toLowerCase()); });
    var h = '<h3>Canciones de la playlist</h3>';
    sorted.forEach(function (s) {
      h += '<label class="check"><input type="checkbox" data-id="' + esc(s.id) + '"' +
        (pl.songIds.indexOf(s.id) >= 0 ? ' checked' : '') + '><span>' + esc(s.title) + '<small>' + fmt(s.bpm) + '</small></span></label>';
    });
    h += '<div class="modal-actions"><button class="btn" data-m="cancel">Cancelar</button>' +
      '<button class="btn primary" data-m="ok">Listo</button></div>';
    openModal(h);
    modalApi = {
      cancel: closeModal,
      ok: function () {
        var boxes = $('modal-card').querySelectorAll('input[type=checkbox]'), chosen = {};
        for (var i = 0; i < boxes.length; i++) if (boxes[i].checked) chosen[boxes[i].getAttribute('data-id')] = true;
        var keep = pl.songIds.filter(function (id) { return chosen[id]; });
        sorted.forEach(function (s) { if (chosen[s.id] && keep.indexOf(s.id) < 0) keep.push(s.id); });
        pl.songIds = keep;
        syncListIndex();
        save();
        closeModal();
        renderAll();
      }
    };
  }
  function playlistMenu(pl) {
    openModal('<h3>' + esc(pl.name) + '</h3><div class="menu">' +
      '<button class="btn" data-m="rename">Renombrar</button>' +
      '<button class="btn danger" data-m="del">Eliminar playlist</button></div>' +
      '<div class="modal-actions"><button class="btn" data-m="cancel">Cerrar</button></div>');
    modalApi = {
      cancel: closeModal,
      rename: function () {
        textModal('Renombrar playlist', 'Nombre', pl.name, 'Guardar', function (name) { pl.name = name; save(); renderAll(); });
      },
      del: function () {
        confirmModal('¿Eliminar la playlist "' + pl.name + '"? Las canciones siguen en tu biblioteca.', 'Eliminar', function () {
          state.playlists = state.playlists.filter(function (p) { return p.id !== pl.id; });
          if (run.list && run.list.id === pl.id) run.list = null;
          run.plOpen = null;
          save();
          renderAll();
        });
      }
    };
  }
  function backupModal() {
    var json = JSON.stringify({ app: 'setlist-tempo', version: 1, songs: state.songs, playlists: state.playlists });
    openModal('<h3>Respaldo</h3>' +
      '<p class="hint">Copia este texto y guárdalo (notas, correo, chat). Para restaurar o pasar tus datos a otro teléfono, pégalo aquí y toca Importar: se agregan las canciones y playlists que falten.</p>' +
      '<textarea id="f-backup" rows="7">' + esc(json) + '</textarea><div id="f-err" class="err"></div>' +
      '<div class="modal-actions"><button class="btn" data-m="copy">Copiar</button>' +
      '<button class="btn primary" data-m="import">Importar</button></div>' +
      '<div class="modal-actions"><button class="btn" data-m="cancel">Cerrar</button></div>');
    function fallbackCopy() {
      try { var ta = $('f-backup'); ta.select(); document.execCommand('copy'); toast('Copiado'); }
      catch (e) { toast('Selecciona el texto y cópialo'); }
    }
    modalApi = {
      cancel: closeModal,
      copy: function () {
        var v = $('f-backup').value;
        try {
          if (navigator.clipboard && navigator.clipboard.writeText) {
            navigator.clipboard.writeText(v).then(function () { toast('Copiado'); }, fallbackCopy);
            return;
          }
        } catch (e) {}
        fallbackCopy();
      },
      'import': function () {
        var d;
        try { d = JSON.parse($('f-backup').value); } catch (e) { setErr('El texto no es un respaldo válido.'); return; }
        var songs = sanitizeSongs(d && d.songs), pls = sanitizePlaylists(d && d.playlists);
        if (!songs.length && !pls.length) { setErr('No se encontraron canciones ni playlists.'); return; }
        var addedS = 0, addedP = 0;
        songs.forEach(function (s) { if (!songById(s.id)) { state.songs.push(s); addedS++; } });
        pls.forEach(function (p) { if (!plById(p.id)) { state.playlists.push(p); addedP++; } });
        pruneMissing(state);
        save();
        closeModal();
        renderAll();
        toast('Importadas: ' + addedS + ' canciones, ' + addedP + ' playlists');
      }
    };
  }

  /* ================= eventos ================= */
  document.addEventListener('click', function (e) {
    var modal = $('modal');
    if (e.target === modal) { closeModal(); return; }
    var el = e.target.closest ? e.target.closest('[data-m],[data-tab],[data-step],[data-action]') : null;
    if (!el) return;

    var m = el.getAttribute('data-m');
    if (m) { if (modalApi[m]) modalApi[m](el); return; }

    var tab = el.getAttribute('data-tab');
    if (tab) { showTab(tab); return; }

    var step = el.getAttribute('data-step');
    if (step) { setBpm(state.bpm + parseFloat(step)); return; }

    var act = el.getAttribute('data-action');
    var id = el.getAttribute('data-id');
    var idx = parseInt(el.getAttribute('data-index'), 10);
    var open = run.plOpen ? plById(run.plOpen) : null;

    switch (act) {
      case 'toggle-play': togglePlay(); break;
      case 'open-detect': if (window.BpmDetector) window.BpmDetector.open(); break;
      case 'detect-close': if (window.BpmDetector) window.BpmDetector.close(); break;
      case 'edit-bpm': bpmModal(); break;
      case 'save-tempo':
if (run.catalogBpm) { toast('El BPM de catálogo es temporal y no se guarda en la biblioteca.'); break; }
        var cur = run.current ? songById(run.current) : null;
        songForm(cur, { bpm: state.bpm, beats: state.beats }, true);
        break;
      case 'prev-song': stepList(-1); break;
      case 'next-song': stepList(1); break;
      case 'add-song': songForm(null, { bpm: 100, beats: 4 }); break;
      case 'backup': backupModal(); break;
      case 'load-song': run.list = null; loadSong(id); showTab('metro'); break;
      case 'song-menu': songMenu(id); break;
      case 'new-playlist': newPlaylist(function (p) { run.plOpen = p.id; renderPlaylists(); }); break;
      case 'open-playlist': run.plOpen = id; renderPlaylists(); $('main').scrollTop = 0; break;
      case 'pl-back': run.plOpen = null; renderPlaylists(); break;
      case 'pl-menu': if (open) playlistMenu(open); break;
      case 'pl-play': if (open) playFromList(open.id, 0); break;
      case 'pl-add-songs': if (open) pickSongsModal(open); break;
      case 'pl-play-from': if (open) playFromList(open.id, idx); break;
      case 'pl-up':
      case 'pl-down':
        if (open) {
          var j = act === 'pl-up' ? idx - 1 : idx + 1;
          if (j >= 0 && j < open.songIds.length) {
            var t = open.songIds[idx]; open.songIds[idx] = open.songIds[j]; open.songIds[j] = t;
            syncListIndex(); save(); renderAll();
          }
        }
        break;
      case 'pl-remove':
        if (open) { open.songIds.splice(idx, 1); syncListIndex(); save(); renderAll(); }
        break;
    }
  });

  $('sel-beats').addEventListener('change', function (e) { setBeats(parseInt(e.target.value, 10) || 4); });
  $('chk-sound').addEventListener('change', function (e) { state.sound = !!e.target.checked; saveSoon(); });
  $('search').addEventListener('input', function (e) { run.search = e.target.value; renderLibrary(); });
  $('sort').addEventListener('change', function (e) { run.sort = e.target.value; renderLibrary(); });

  /* botón "atrás" de Android (si el plugin App está disponible) */
  function onBack() {
    if (isModalOpen()) { closeModal(); return; }
    if (run.tab === 'detect') { if (window.BpmDetector) window.BpmDetector.close(); return; }
    if (run.tab === 'playlists' && run.plOpen) { run.plOpen = null; renderPlaylists(); return; }
    if (run.tab !== 'metro') { showTab('metro'); return; }
    try { window.Capacitor.Plugins.App.exitApp(); } catch (e) {}
  }
  try {
    if (window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.App) {
      window.Capacitor.Plugins.App.addListener('backButton', onBack);
    }
  } catch (e) {}

  window.SetlistTempo = {
    setBpm: setBpm,
applyCatalogBpm: applyCatalogBpm,
    showTab: showTab,
    toast: toast,
    tempoName: tempoName
  };

  /* ================= arranque ================= */
  buildTicks();
  renderBeats();
  renderAll();
  updatePlayBtn();
})();