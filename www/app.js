(function () {
  'use strict';

  /* JS deliberadamente conservador (sin ?., ??, async) para WebViews antiguos de Android. */

  var data = window.SetlistData;
  var preferences = window.SetlistPreferences.create();
  var MIN_BPM = 30, MAX_BPM = 300, DEG_PER_BPM = 3; // 360 grados = 120 BPM

  /* ================= utilidades ================= */
  function $(id) { return document.getElementById(id); }
  function clamp(v, a, b) { return Math.min(b, Math.max(a, v)); }
  function roundBpm(v) { return Math.round(v); }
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
  var repository = data.createRepository();
  var opened = repository.read();
  var state = opened.value, persistedBpm = state.bpm;
  var saveTimer = null, sessionPending = false, storageConflict = false;

  function storageMessage(reason) {
    if (reason === 'quota') return 'No hay espacio para guardar. Conserva los datos y vuelve a intentar.';
    if (reason === 'conflict') return 'Otra pestaña cambió la biblioteca. Guarda una copia de lo pendiente y recarga.';
    if (reason === 'invalid') return 'No se pudo validar la biblioteca. El original se conserva en Respaldo.';
    return 'No se pudo acceder al almacenamiento. Vuelve a intentar cuando esté disponible.';
  }

  function reportStorageFailure(reason) {
    if (isModalOpen() && $('f-err')) setErr(storageMessage(reason));
    else toast(storageMessage(reason));
  }

  function commitCatalog(change) {
    var draft = data.copy(state);
    change(draft);
    return save(draft);
  }

  function save(draft) {
    clearTimeout(saveTimer);
    saveTimer = null;
    draft = draft || state;
    var result = storageConflict ? { ok: false, reason: 'conflict' } : repository.commit({
      songs: draft.songs, playlists: draft.playlists, bpm: persistedBpm,
      beats: state.beats, sound: state.sound
    });
    if (!result.ok) {
      if (result.reason === 'conflict') storageConflict = true;
      reportStorageFailure(result.reason);
      return false;
    }
    sessionPending = false;
    state.songs = result.value.songs;
    state.playlists = result.value.playlists;
    return true;
  }

  function flushSession() {
    if (sessionPending) save();
  }
  function saveSoon() {
    sessionPending = true;
    clearTimeout(saveTimer);
    saveTimer = setTimeout(flushSession, 250);
  }

  function editPlaylist(id, change) {
    return commitCatalog(function (draft) {
      var playlist = draft.playlists.find(function (item) { return item.id === id; });
      change(playlist);
    });
  }

  function songById(id) { for (var i = 0; i < state.songs.length; i++) if (state.songs[i].id === id) return state.songs[i]; return null; }
  function plById(id) { for (var i = 0; i < state.playlists.length; i++) if (state.playlists[i].id === id) return state.playlists[i]; return null; }

  /* estado de ejecución (no se guarda) */
  var run = { tab: 'metro', plOpen: null, current: null, list: null, search: '', sort: 'title', catalogBpm: false };
  var playlistView = { editing: false, indexScroll: 0, detailScroll: Object.create(null), undo: Object.create(null), fromLibrary: false };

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
    if (!transient) {
      run.catalogBpm = false;
      persistedBpm = state.bpm;
      saveSoon();
    }
    renderMetro();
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
    if (window.SetlistFeedback) window.SetlistFeedback.emit('tap');
    if (window.SetlistMotion && typeof window.SetlistMotion.run === 'function') {
      window.SetlistMotion.run({
        scope: 'tap-tempo',
        key: 'micro',
        nodes: [b],
        commit: function () { b.classList.add('pulse'); },
        animate: function (motion) {
          var timer = setTimeout(motion.done, motion.duration);
          return function () { clearTimeout(timer); };
        },
        settle: function () { b.classList.remove('pulse'); }
      });
    } else {
      b.classList.add('pulse');
      setTimeout(function () { b.classList.remove('pulse'); }, 90);
    }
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
  function feedbackDial(value) {
    if (window.SetlistFeedback && typeof window.SetlistFeedback.emit === 'function') {
      window.SetlistFeedback.emit('dial', value);
    }
  }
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
    if (v !== state.bpm) {
      setBpm(v);
      feedbackDial(v);
    }
  }
  function dragEnd() { drag = null; }

  wheel.addEventListener('touchstart', function (e) { e.preventDefault(); if (e.touches.length) dragStart(e.touches[0]); }, { passive: false });
  wheel.addEventListener('touchmove', function (e) { e.preventDefault(); if (e.touches.length) dragMove(e.touches[0]); }, { passive: false });
  wheel.addEventListener('touchend', dragEnd);
  wheel.addEventListener('touchcancel', dragEnd);
  wheel.addEventListener('mousedown', function (e) { e.preventDefault(); dragStart(e); });
  document.addEventListener('mousemove', function (e) { if (drag) dragMove(e); });
  document.addEventListener('mouseup', dragEnd);
  wheel.addEventListener('wheel', function (e) {
    e.preventDefault();
    var before = state.bpm;
    setBpm(before + (e.deltaY < 0 ? 1 : -1));
    if (state.bpm !== before) feedbackDial(state.bpm);
  }, { passive: false });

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
    playlistView.detached = null;
    beatIdx = beatIdx % state.beats;
    renderBeats();
    renderMetro();
    sessionPending = true;
    save();
  }
  function syncListIndex() {
    if (!run.list) return;
    var pl = plById(run.list.id);
    if (!pl) { run.list = null; return; }
    if (run.current && pl.songIds[run.list.index] === run.current) return;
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
    focusWithoutScroll($('now-title'));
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
    if (!commitCatalog(function (draft) {
      draft.songs = draft.songs.filter(function (s) { return s.id !== id; });
      data.pruneMissing(draft);
    })) return;
    closeModal();
    Object.keys(playlistView.undo).forEach(function (playlistId) {
      var history = playlistView.undo[playlistId];
      history.items = history.items.filter(function (entry) { return entry.id !== id; });
      if (!history.items.length) discardPlaylistUndo(playlistId);
    });
    if (playlistView.detached && playlistView.detached.entry.id === id) playlistView.detached = null;
    if (run.current === id) run.current = null;
    syncListIndex();
    renderAll();
    focusLibrarySong();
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
  function focusLibrarySong(id) {
    var buttons = $('song-list').querySelectorAll('[data-action="song-menu"]');
    for (var i = 0; i < buttons.length; i++) {
      if (buttons[i].getAttribute('data-id') === id) {
        focusWithoutScroll(buttons[i]);
        return;
      }
    }
    focusWithoutScroll($('view-library').querySelector('[data-action="add-song"]'));
  }
  var musicIcon = '<span class="pl-music-icon" aria-hidden="true">&#9835;</span>';
  var chevron = '<span class="pl-chevron" aria-hidden="true">&#8250;</span>';

  function songCount(count) { return count + (count === 1 ? ' canción' : ' canciones'); }

  function playlistMeta(songs) {
    if (!songs.length) return songCount(0);
    var low = MAX_BPM, high = MIN_BPM;
    songs.forEach(function (song) {
      low = Math.min(low, song.bpm);
      high = Math.max(high, song.bpm);
    });
    return songCount(songs.length) + ' · ' + fmt(low) + (low === high ? '' : '–' + fmt(high)) + ' BPM';
  }

  function playlistEmpty(title, description, action, label) {
    return '<div class="pl-empty">' + musicIcon + '<h3>' + title + '</h3><p>' + description +
      '</p><button class="btn primary" data-action="' + action + '">' + label + '</button></div>';
  }

  function editControl(action, index, label, icon, disabled) {
    return '<button class="btn pl-icon-button" data-action="pl-' + action + '" data-index="' + index +
      '" aria-label="' + esc(label) + '"' + (disabled ? ' disabled' : '') +
      '><span aria-hidden="true">' + icon + '</span></button>';
  }

  function playlistSong(song, index, total, loaded) {
    var content = '<span class="pl-position">' + (index + 1) + '</span>' +
      '<span class="pl-row-copy"><span class="row-title">' + esc(song.title) + '</span>' +
      (song.artist ? '<span class="row-sub">' + esc(song.artist) + '</span>' : '') +
      '<span class="row-sub">' + song.beats + (song.beats === 1 ? ' pulso' : ' pulsos') + '</span>' +
      (loaded ? '<span class="pl-loaded">Cargada en el metrónomo</span>' : '') + '</span>' +
      '<span class="bpm-badge">' + fmt(song.bpm) + ' <small>BPM</small></span>';
    if (!playlistView.editing) {
      return '<li><button class="row pl-song-row' + (loaded ? ' playing' : '') +
        '" data-action="pl-play-from" data-index="' + index + '"' + (loaded ? ' aria-current="true"' : '') +
        '>' + content + chevron + '</button></li>';
    }
    return '<li class="row pl-edit-row' + (loaded ? ' playing' : '') + '" data-position="' + index + '">' +
      '<div class="pl-song-row">' + content + '</div><div class="pl-edit-controls">' +
      '<span class="pl-drag-handle" aria-hidden="true">&#8942;&#8942;</span>' +
      editControl('up', index, 'Subir ' + song.title, '&#8593;', index === 0) +
      editControl('down', index, 'Bajar ' + song.title, '&#8595;', index === total - 1) +
      editControl('remove', index, 'Quitar ' + song.title, '&#10005;') + '</div></li>';
  }

  function renderPlaylists() {
    cancelPlaylistDrag();
    var open = plById(run.plOpen);
    $('pl-index').classList.toggle('hidden', !!open);
    $('pl-detail').classList.toggle('hidden', !open);
    renderPlaylistUndo();
    var songs = Object.create(null);
    state.songs.forEach(function (song) { songs[song.id] = song; });
    function roster(p) { return p.songIds.map(function (id) { return songs[id]; }); }
    if (!open) {
      $('pl-new').classList.toggle('hidden', !state.playlists.length);
      $('pl-list').innerHTML = state.playlists.length ? state.playlists.map(function (p) {
        return '<button class="row pl-card" data-action="open-playlist" data-id="' + esc(p.id) + '">' +
          musicIcon + '<span class="pl-row-copy"><span class="row-title">' + esc(p.name) +
          '</span><span class="row-sub">' + playlistMeta(roster(p)) + '</span></span>' + chevron + '</button>';
      }).join('') : playlistEmpty('Tu primer repertorio',
        'Organiza las canciones de tu próximo ensayo o presentación.', 'new-playlist', 'Crear playlist');
      return;
    }

    var ordered = roster(open), empty = !ordered.length;
    $('pl-title').textContent = open.name;
    $('pl-meta').textContent = playlistMeta(ordered);
    $('pl-actions').classList.toggle('hidden', empty);
    $('pl-song-head').classList.toggle('hidden', empty);
    if (empty) playlistView.editing = false;
    $('pl-edit').textContent = playlistView.editing ? 'Listo' : 'Editar';
    $('pl-edit-help').classList.toggle('hidden', !playlistView.editing);
    var hasLibrary = !!state.songs.length;
    $('pl-empty').innerHTML = empty ? playlistEmpty('Agrega tu primera canción',
      hasLibrary ? 'Elige canciones de tu biblioteca para armar el repertorio.' : 'Guarda una canción en Biblioteca y vuelve aquí para agregarla.',
      hasLibrary ? 'pl-add-songs' : 'pl-library', hasLibrary ? 'Agregar canciones' : 'Ir a Biblioteca') : '';
    var loadedIndex = run.list && run.list.id === open.id ? run.list.index : open.songIds.indexOf(run.current);
    $('pl-songs').innerHTML = ordered.map(function (song, index) {
      return playlistSong(song, index, ordered.length, index === loadedIndex);
    }).join('');
  }

  function rememberPlaylistScroll() {
    if (run.plOpen === null) playlistView.indexScroll = $('main').scrollTop;
    else playlistView.detailScroll[run.plOpen] = $('main').scrollTop;
  }

  function restorePlaylistScroll() {
    $('main').scrollTop = run.plOpen === null ? playlistView.indexScroll : (playlistView.detailScroll[run.plOpen] || 0);
  }

  function focusWithoutScroll(el) {
    if (!el) return;
    var top = $('main').scrollTop;
    el.focus({ preventScroll: true });
    $('main').scrollTop = top;
  }

  function openPlaylist(id) {
    cancelPlaylistDrag();
    var previous = run.plOpen;
    if (previous === null) rememberPlaylistScroll();
    run.plOpen = id;
    playlistView.editing = false;
    renderPlaylists();
    restorePlaylistScroll();
    if (id !== null) {
      focusWithoutScroll($('pl-title'));
      return;
    }
    var cards = $('pl-list').querySelectorAll('[data-id]');
    var focus = $('pl-index-title');
    for (var i = 0; i < cards.length; i++) {
      if (cards[i].getAttribute('data-id') === previous) { focus = cards[i]; break; }
    }
    focusWithoutScroll(focus);
  }

  function backToPlaylistIndex() {
    rememberPlaylistScroll();
    openPlaylist(null);
  }

  function refreshPlaylist(focusIndex, action) {
    var top = $('main').scrollTop;
    syncListIndex();
    renderMetro();
    renderPlaylists();
    $('main').scrollTop = top;
    if (!action) return;
    var row = $('pl-songs').children[focusIndex];
    var target = row && (row.querySelector('[data-action="' + action + '"]:enabled') ||
      row.querySelector('button:enabled'));
    focusWithoutScroll(target || $('pl-empty').querySelector('button') || $('pl-edit'));
  }

  function announcePlaylist(message) { $('pl-status').textContent = message; }

  var cancelPlaylistDrag = window.createPlaylistDrag($('pl-songs'), $('main'), function (from, to) {
    var pl = plById(run.plOpen);
    if (pl && playlistView.editing) movePlaylistSong(pl, from, to);
  });

  function movePlaylistSong(pl, from, to, action) {
    var ids = pl.songIds;
    if (from === to || !ids[from] || to < 0 || to >= ids.length) return;
    if (!editPlaylist(pl.id, function (draft) {
      draft.songIds.splice(to, 0, draft.songIds.splice(from, 1)[0]);
    })) {
      // Drag already moved the row for its preview. Restore the durable order.
      if (!action) refreshPlaylist();
      return;
    }
    if (run.list && run.list.id === pl.id) {
      var active = run.list.index;
      if (active === from) run.list.index = to;
      else if (from < active && active <= to) run.list.index--;
      else if (to <= active && active < from) run.list.index++;
    }
    refreshPlaylist(to, action);
    announcePlaylist(songById(ids[from]).title + ', posición ' + (to + 1) + ' de ' + ids.length);
  }

  function renderPlaylistUndo() {
    var history = run.plOpen === null ? null : playlistView.undo[run.plOpen];
    $('pl-undo').classList.toggle('hidden', !(run.tab === 'playlists' && history && history.items.length));
  }

  function discardPlaylistUndo(id) {
    var history = playlistView.undo[id];
    if (history) {
      clearTimeout(history.timer);
      delete playlistView.undo[id];
    }
    if (playlistView.detached && playlistView.detached.playlist === id) playlistView.detached = null;
  }

  function removePlaylistSong(pl, index) {
    var ids = pl.songIds, id = ids[index];
    if (!id) return;
    var entry = { id: id, index: index, previous: ids[index - 1], next: ids[index + 1],
      remaining: ids.filter(function (songId) { return songId === id; }).length - 1 };
    if (!editPlaylist(pl.id, function (draft) { draft.songIds.splice(index, 1); })) return;
    var history = playlistView.undo[pl.id];
    if (!history) history = playlistView.undo[pl.id] = { items: [] };
    history.items.push(entry);
    clearTimeout(history.timer);
    history.timer = setTimeout(function () {
      if (run.plOpen === pl.id && $('pl-undo').contains(document.activeElement)) {
        var current = plById(pl.id);
        focusWithoutScroll(current && current.songIds.length ? $('pl-edit') : $('pl-empty').querySelector('button'));
      }
      discardPlaylistUndo(pl.id);
      renderPlaylistUndo();
    }, 15000);
    if (run.list && run.list.id === pl.id) {
      if (run.list.index > index) run.list.index--;
      if (run.current === id && entry.remaining === 0) playlistView.detached = { playlist: pl.id, entry: entry };
    }
    refreshPlaylist(Math.min(index, ids.length - 2), 'pl-remove');
    announcePlaylist('Canción retirada: ' + songById(id).title + '. Deshacer disponible.');
  }

  function undoPlaylistRemoval(pl) {
    var history = playlistView.undo[pl.id];
    if (!history) return;
    var entry = history.items[history.items.length - 1], song = songById(entry.id), ids = pl.songIds;
    var detached = playlistView.detached;
    var canRestore = detached && detached.entry === entry && run.current === entry.id && !run.list;
    function consumeUndo() {
      history.items.pop();
      if (detached && detached.entry === entry) playlistView.detached = null;
      if (!history.items.length) discardPlaylistUndo(pl.id);
    }
    if (!song || ids.filter(function (id) { return id === entry.id; }).length > entry.remaining) {
      consumeUndo();
      renderPlaylistUndo();
      if (!history.items.length) focusWithoutScroll(pl.songIds.length ? $('pl-edit') : $('pl-empty').querySelector('button'));
      announcePlaylist(song ? 'La canción ya está en la playlist.' : 'La canción ya no está en tu biblioteca.');
      return;
    }
    var index = ids.indexOf(entry.next);
    if (index < 0 || index !== ids.lastIndexOf(entry.next)) {
      var previous = ids.indexOf(entry.previous);
      index = previous >= 0 && previous === ids.lastIndexOf(entry.previous) ? previous + 1 : Math.min(entry.index, ids.length);
    }
    if (!editPlaylist(pl.id, function (draft) { draft.songIds.splice(index, 0, entry.id); })) return;
    consumeUndo();
    if (canRestore) run.list = { id: pl.id, index: index };
    else if (run.list && run.list.id === pl.id && run.list.index >= index) run.list.index++;
    refreshPlaylist(index, history.items.length ? null : (playlistView.editing ? 'pl-remove' : 'pl-play-from'));
    announcePlaylist(song.title + ' restaurada en la posición ' + (index + 1));
  }
  function renderAll() { renderMetro(); renderLibrary(); renderPlaylists(); }

  function showTab(name) {
    if (run.tab === 'playlists' && name === 'playlists') return;
    if (run.tab === 'playlists') {
      cancelPlaylistDrag();
      rememberPlaylistScroll();
    }
    if (run.tab === 'library' && name !== 'library') playlistView.fromLibrary = false;
    if (run.tab === 'detect' && name !== 'detect' && window.BpmDetector) window.BpmDetector.onLeave();
    run.tab = name;
    ['metro', 'library', 'playlists', 'detect'].forEach(function (t) {
      var v = $('view-' + t);
      if (t === name) v.classList.add('active'); else v.classList.remove('active');
    });
    $('app').classList.toggle('detecting', name === 'detect');
    var btns = document.querySelectorAll('.nav-btn');
    for (var i = 0; i < btns.length; i++) {
      var selected = btns[i].getAttribute('data-tab') === name;
      btns[i].classList.toggle('active', selected);
      if (selected) btns[i].setAttribute('aria-current', 'page');
      else btns[i].removeAttribute('aria-current');
    }
    if (name === 'library') renderLibrary();
    if (name === 'playlists') {
      renderPlaylists();
      restorePlaylistScroll();
    } else {
      renderPlaylistUndo();
      $('main').scrollTop = 0;
    }
  }

  /* ================= modales ================= */
  var modalApi = {}, modalTrigger = null, modalScroll = 0;
  function openModal(html, options) {
    cancelPlaylistDrag();
    if (!isModalOpen()) {
      modalTrigger = options && options.trigger ? options.trigger : document.activeElement;
      modalScroll = $('main').scrollTop;
    }
    var card = $('modal-card');
    card.classList.toggle('pl-dialog', run.tab === 'playlists');
    card.classList.toggle('pl-picker', !!(options && options.picker));
    card.innerHTML = html;
    card.removeAttribute('aria-label');
    card.removeAttribute('aria-labelledby');
    card.removeAttribute('aria-describedby');
    var heading = card.querySelector('h3');
    if (heading) {
      heading.id = 'modal-title';
      heading.tabIndex = -1;
      card.setAttribute('aria-labelledby', heading.id);
    } else card.setAttribute('aria-label', 'Confirmar acción');
    if ($('modal-question')) card.setAttribute('aria-describedby', 'modal-question');
    $('modal').classList.remove('hidden');
    sizePickerForKeyboard();
    var initial = options && options.focus ? card.querySelector(options.focus) : null;
    (initial || heading || card).focus();
    $('app').setAttribute('aria-hidden', 'true');
    $('app').setAttribute('inert', '');
  }
  function closeModal() {
    if (!isModalOpen()) return;
    $('app').removeAttribute('inert');
    $('app').removeAttribute('aria-hidden');
    $('modal').classList.add('hidden');
    $('modal-card').innerHTML = '';
    modalApi = {};
    if (modalTrigger && document.contains(modalTrigger)) focusWithoutScroll(modalTrigger);
    $('main').scrollTop = modalScroll;
    modalTrigger = null;
  }
  function isModalOpen() { return !$('modal').classList.contains('hidden'); }
  function setErr(msg) { var e = $('f-err'); if (e) e.textContent = msg; }

  function sizePickerForKeyboard() {
    var modal = $('modal'), viewport = window.visualViewport;
    if (viewport && isModalOpen() && $('modal-card').classList.contains('pl-picker') && viewport.scale === 1) {
      modal.style.top = viewport.offsetTop + 'px';
      modal.style.height = viewport.height + 'px';
      modal.style.bottom = 'auto';
    } else {
      modal.style.top = modal.style.height = modal.style.bottom = '';
    }
  }
  if (window.visualViewport) {
    window.visualViewport.addEventListener('resize', sizePickerForKeyboard);
    window.visualViewport.addEventListener('scroll', sizePickerForKeyboard);
  }
  document.addEventListener('focusin', function (e) {
    if (isModalOpen() && !$('modal-card').contains(e.target)) $('modal-card').focus();
  });
  document.addEventListener('keydown', function (e) {
    if (!isModalOpen()) {
      if (e.key === 'Escape' && cancelPlaylistDrag()) e.preventDefault();
      return;
    }
    if (e.key === 'Escape') {
      e.preventDefault();
      closeModal();
    } else if (e.key === 'Enter' && e.target.id === 'f-text' && modalApi.ok) {
      e.preventDefault();
      modalApi.ok();
    } else if (e.key === 'Tab') {
      var card = $('modal-card');
      var items = card.querySelectorAll('button:enabled, input:enabled, select:enabled, textarea:enabled');
      if (!items.length) { e.preventDefault(); return; }
      var first = items[0], last = items[items.length - 1], active = document.activeElement;
      if (e.shiftKey && (active === first || active === card || active.id === 'modal-title')) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && active === last) {
        e.preventDefault();
        first.focus();
      }
    }
  });

  function confirmModal(msg, okLabel, yes) {
    openModal('<h3>Confirmar eliminación</h3><p id="modal-question">' + esc(msg) + '</p><div id="f-err" class="err" role="status"></div><div class="modal-actions">' +
      '<button class="btn" data-m="cancel">Cancelar</button>' +
      '<button class="btn danger" data-m="yes">' + esc(okLabel) + '</button></div>', { focus: '[data-m="cancel"]' });
    modalApi = { cancel: closeModal, yes: yes };
  }
  function textModal(title, label, value, okLabel, cb, options) {
    openModal('<h3>' + esc(title) + '</h3><label>' + esc(label) +
      '<input id="f-text" type="text" maxlength="60" aria-describedby="f-err" value="' + esc(value) + '"></label>' +
      '<div id="f-err" class="err" role="status"></div><div class="modal-actions">' +
      '<button class="btn" data-m="cancel">Cancelar</button>' +
      '<button class="btn primary" data-m="ok">' + esc(okLabel) + '</button></div>',
      { focus: '#f-text', trigger: options && options.trigger });
    modalApi = {
      cancel: closeModal,
      ok: function () {
        var v = $('f-text').value.trim();
        if (!v) { setErr('Escribe un nombre.'); return; }
        var afterSave = cb(v);
        if (afterSave === false) return;
        closeModal();
        if (afterSave) afterSave();
      }
    };
  }
  function bpmModal(trigger) {
    openModal('<h3>Escribir tempo</h3><label>BPM (' + MIN_BPM + '–' + MAX_BPM + ')' +
      '<input id="f-bpm" type="number" inputmode="numeric" step="1" value="' + esc(fmt(state.bpm)) + '"></label>' +
      '<div id="f-err" class="err"></div><div class="modal-actions">' +
      '<button class="btn" data-m="cancel">Cancelar</button>' +
      '<button class="btn primary" data-m="ok">Aplicar</button></div>', { trigger: trigger });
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

  function songForm(song, defaults, fromMetro, trigger) {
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
      '<button class="btn primary" data-m="ok">Guardar</button></div>', { trigger: trigger });
    modalApi = {
      cancel: closeModal,
      ok: function () {
        var title = $('f-title').value.trim();
        var v = parseFloat(String($('f-bpm').value).replace(',', '.'));
        if (!title) { setErr('Falta el título.'); return; }
        if (!isFinite(v) || v < MIN_BPM || v > MAX_BPM) { setErr('El tempo debe estar entre ' + MIN_BPM + ' y ' + MAX_BPM + '.'); return; }
        var fields = {
          title: title,
          artist: $('f-artist').value.trim(),
          bpm: roundBpm(v),
          beats: parseInt($('f-beats').value, 10) || 4,
          notes: $('f-notes').value.trim()
        };
        var id = song ? song.id : data.nextId(state.songs);
        if (!commitCatalog(function (draft) {
          if (song) {
            var savedSong = draft.songs.find(function (item) { return item.id === id; });
            Object.assign(savedSong, fields);
          } else {
            draft.songs.push(Object.assign({ id: id, created: Date.now() }, fields));
          }
        })) return;
        if (!song && fromMetro) run.current = id;
        closeModal();
        renderAll();
        if (song && !fromMetro) focusLibrarySong(song.id);
        toast('Guardado');
      }
    };
  }

  function songMenu(id, trigger) {
    var s = songById(id);
    if (!s) return;
    openModal('<h3>' + esc(s.title) + '</h3><div class="menu">' +
      '<button class="btn" data-m="edit">Editar</button>' +
      '<button class="btn" data-m="addpl">Agregar a playlist</button>' +
      '<button class="btn danger" data-m="del">Eliminar</button></div>' +
      '<div class="modal-actions"><button class="btn" data-m="cancel">Cerrar</button></div>', { trigger: trigger });
    modalApi = {
      cancel: closeModal,
      edit: function () { songForm(s); },
      addpl: function () { addToPlaylistModal(id); },
      del: function () {
        confirmModal('¿Eliminar "' + s.title + '"? También se quitará de las playlists.', 'Eliminar', function () { deleteSong(id); });
      }
    };
  }

  function createPlaylist(name, songIds, visual) {
    var pl = { id: data.nextId(state.playlists), name: name, songIds: songIds.slice() };
    var normalized = data.appearance(visual);
    if (normalized) pl.appearance = normalized;
    return commitCatalog(function (draft) { draft.playlists.push(pl); }) ? pl : null;
  }

  function newPlaylist(cb, trigger) {
    textModal('Nueva playlist', 'Nombre', '', 'Crear', function (name) {
      var pl = createPlaylist(name, []);
      return pl ? function () { cb(pl); } : false;
    }, { trigger: trigger });
  }
  function addToPlaylistModal(songId) {
    var h = '<h3>Agregar a playlist</h3><div class="menu">';
    state.playlists.forEach(function (p) {
      h += '<button class="btn" data-m="pick" data-id="' + esc(p.id) + '">' + esc(p.name) + '</button>';
    });
    h += '<button class="btn" data-m="newpl">+ Nueva playlist</button></div>' +
      '<div id="f-err" class="err" role="status"></div>' +
      '<div class="modal-actions"><button class="btn" data-m="cancel">Cerrar</button></div>';
    openModal(h);
    function addedTo(p) {
      renderPlaylists();
      toast('Agregada a "' + p.name + '"');
    }
    modalApi = {
      cancel: closeModal,
      pick: function (el) {
        var p = plById(el.getAttribute('data-id'));
        if (!p) return;
        if (p.songIds.indexOf(songId) >= 0) { closeModal(); toast('Ya está en "' + p.name + '"'); return; }
        if (!editPlaylist(p.id, function (draft) { draft.songIds.push(songId); })) return;
        closeModal();
        addedTo(p);
      },
      newpl: function () {
        textModal('Nueva playlist', 'Nombre', '', 'Crear', function (name) {
          var p = createPlaylist(name, [songId]);
          return p ? function () { addedTo(p); } : false;
        });
      }
    };
  }
  function searchable(text) {
    var value = text.trim().toLowerCase();
    return value.normalize ? value.normalize('NFD').replace(/[\u0300-\u036f]/g, '') : value;
  }

  function pickSongsModal(pl, trigger) {
    var sorted = state.songs.slice().sort(function (a, b) { return a.title.toLowerCase().localeCompare(b.title.toLowerCase()); });
    var already = Object.create(null), shown = Object.create(null);
    pl.songIds.forEach(function (id) { already[id] = true; });
    sorted = sorted.filter(function (song) {
      if (shown[song.id]) return false;
      shown[song.id] = true;
      return true;
    });
    openModal('<h3>Agregar canciones</h3><label class="pl-search-label">Buscar por título o artista' +
      '<input id="pl-picker-search" type="search" autocomplete="off" placeholder="Ej. Luz de domingo"></label>' +
      '<div id="pl-picker-list" class="pl-picker-list">' + sorted.map(function (song) {
        return '<label class="check pl-check"><input type="checkbox" data-id="' + esc(song.id) + '"' +
          (already[song.id] ? ' checked disabled' : '') + '><span class="pl-row-copy"><span class="row-title">' +
          esc(song.title) + '</span>' + (song.artist ? '<span class="row-sub">' + esc(song.artist) + '</span>' : '') +
          (already[song.id] ? '<span class="row-sub">Ya está en la playlist</span>' : '') +
          '</span><span class="bpm-badge">' + fmt(song.bpm) + ' <small>BPM</small></span></label>';
      }).join('') + '<p id="pl-picker-empty" class="empty hidden">Sin coincidencias</p></div>' +
      '<p id="pl-picker-results" class="sr-only" role="status"></p>' +
      '<div class="pl-picker-footer"><p id="pl-picker-count" role="status"></p>' +
      '<div id="f-err" class="err" role="status"></div>' +
      '<div class="modal-actions"><button class="btn" data-m="cancel">Cancelar</button>' +
      '<button id="pl-picker-add" class="btn primary" data-m="ok" disabled></button></div></div>',
      { picker: true, trigger: trigger });
    var list = $('pl-picker-list');
    var rows = list.querySelectorAll('.pl-check');
    var terms = sorted.map(function (song) { return [searchable(song.title), searchable(song.artist)]; });
    $('pl-picker-search').addEventListener('input', function () {
      var query = searchable(this.value), matches = 0;
      for (var i = 0; i < rows.length; i++) {
        var visible = terms[i][0].indexOf(query) >= 0 || terms[i][1].indexOf(query) >= 0;
        rows[i].classList.toggle('hidden', !visible);
        if (visible) matches++;
      }
      list.scrollTop = 0;
      $('pl-picker-empty').classList.toggle('hidden', matches > 0);
      $('pl-picker-results').textContent = matches ? songCount(matches) + (matches === 1 ? ' encontrada' : ' encontradas') : 'No hay coincidencias';
    });
    function updateCount() {
      var count = list.querySelectorAll('input:checked:enabled').length;
      $('pl-picker-count').textContent = songCount(count) + (count === 1 ? ' seleccionada' : ' seleccionadas');
      $('pl-picker-add').textContent = 'Agregar ' + songCount(count);
      $('pl-picker-add').disabled = count === 0;
    }
    updateCount();
    list.addEventListener('change', updateCount);
    modalApi = {
      cancel: closeModal,
      ok: function () {
        var current = plById(pl.id);
        if (!current) { closeModal(); return; }
        var boxes = list.querySelectorAll('input:checked:enabled'), ids = [];
        var wasEmpty = !current.songIds.length;
        for (var i = 0; i < boxes.length; i++) {
          var id = boxes[i].getAttribute('data-id');
          if (songById(id) && current.songIds.indexOf(id) < 0) ids.push(id);
        }
        var added = ids.length;
        if (!added || !editPlaylist(pl.id, function (draft) { draft.songIds = draft.songIds.concat(ids); })) return;
        closeModal();
        refreshPlaylist();
        if (wasEmpty) focusWithoutScroll($('pl-actions').querySelector('[data-action="pl-add-songs"]'));
        announcePlaylist(songCount(added) + (added === 1 ? ' agregada' : ' agregadas'));
      }
    };
  }

  function playlistNameAvailable(name) {
    return !state.playlists.some(function (pl) { return pl.name.toLowerCase() === name.toLowerCase(); });
  }

  function copyPlaylistName(name) {
    var count = 1, suggestion;
    do {
      var suffix = count === 1 ? ' (copia)' : ' (copia ' + count + ')';
      suggestion = name.slice(0, 60 - suffix.length).trim() + suffix;
      count++;
    } while (!playlistNameAvailable(suggestion));
    return suggestion;
  }

  function playlistMenu(pl, trigger) {
    openModal('<h3>' + esc(pl.name) + '</h3><div class="menu">' +
      '<button class="btn" data-m="rename">Renombrar</button>' +
      '<button class="btn" data-m="duplicate">Duplicar playlist</button>' +
      '<button class="btn danger" data-m="del">Eliminar playlist</button></div>' +
      '<div class="modal-actions"><button class="btn" data-m="cancel">Cerrar</button></div>', { trigger: trigger });
    modalApi = {
      cancel: closeModal,
      rename: function () {
        textModal('Renombrar playlist', 'Nombre', pl.name, 'Guardar', function (name) {
          if (!editPlaylist(pl.id, function (draft) { draft.name = name; })) return false;
          return function () {
            refreshPlaylist();
            announcePlaylist('Playlist renombrada');
          };
        });
      },
      duplicate: function () {
        textModal('Duplicar playlist', 'Nombre', copyPlaylistName(pl.name), 'Duplicar', function (name) {
          var duplicate = createPlaylist(name, pl.songIds, pl.appearance);
          if (!duplicate) return false;
          return function () {
            rememberPlaylistScroll();
            openPlaylist(duplicate.id);
            announcePlaylist('Playlist duplicada');
          };
        });
      },
      del: function () {
        confirmModal('¿Eliminar la playlist "' + pl.name + '"? Las canciones siguen en tu biblioteca.', 'Eliminar', function () {
          if (!commitCatalog(function (draft) {
            draft.playlists = draft.playlists.filter(function (p) { return p.id !== pl.id; });
          })) return;
          closeModal();
          discardPlaylistUndo(pl.id);
          delete playlistView.detailScroll[pl.id];
          syncListIndex();
          renderMetro();
          openPlaylist(null);
          announcePlaylist('Playlist eliminada');
        });
      }
    };
  }
  function backupModal(trigger) {
    var json = data.exportBackup(state);
    var recovery = opened.status === 'invalid' ? opened.raw : null;
    var recoveryField = recovery === null ? '' :
      '<p role="status">' + esc(storageMessage('invalid')) + '</p>' +
      '<label>Texto original<textarea id="f-recovery" rows="4" readonly></textarea></label>' +
      '<button class="btn" data-m="copy-original">Copiar original</button>';
    var warning = storageConflict ? storageMessage('conflict') :
      opened.status === 'unavailable' ? storageMessage('unavailable') :
      opened.pruned ? 'Se encontraron ' + opened.pruned + ' referencias ausentes al abrir la biblioteca.' : '';
    var confirmation = null;
    openModal('<h3>Respaldo</h3>' +
      '<p class="hint">Copia este texto y guárdalo (notas, correo, chat). Para restaurar o pasar tus datos a otro teléfono, pégalo aquí y toca Importar: se agregan las canciones y playlists que falten.</p>' +
      recoveryField + (warning ? '<p role="status">' + esc(warning) + '</p>' : '') +
      '<textarea id="f-backup" rows="7">' + esc(json) + '</textarea><div id="f-err" class="err" role="status"></div>' +
      '<div class="modal-actions"><button class="btn" data-m="copy">Copiar</button>' +
      '<button class="btn primary" data-m="import">Importar</button></div>' +
      '<div class="modal-actions"><button class="btn" data-m="cancel">Cerrar</button></div>', { trigger: trigger });
    if (recovery !== null) $('f-recovery').value = recovery;
    function copyText(value, field) {
      function fallback() {
        try {
          $(field).select();
          toast(document.execCommand('copy') ? 'Copiado' : 'Selecciona el texto y cópialo');
        } catch (error) { toast('Selecciona el texto y cópialo'); }
      }
      try {
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(value).then(function () { toast('Copiado'); }, fallback);
          return;
        }
      } catch (error) {}
      fallback();
    }
    var importButton = document.querySelector('[data-m="import"]');
    $('f-backup').addEventListener('input', function () {
      confirmation = null;
      importButton.textContent = 'Importar';
      setErr('');
    });
    modalApi = {
      cancel: closeModal,
      copy: function () { copyText($('f-backup').value, 'f-backup'); },
      'copy-original': function () { copyText(recovery, 'f-recovery'); },
      'import': function () {
        var raw = $('f-backup').value;
        var preview = confirmation && confirmation.raw === raw ? confirmation.preview : data.importPreview(raw, state);
        if (preview.reason) {
          var message = preview.reason === 'unsupported' ? 'El respaldo pertenece a otra aplicación o versión.' :
            preview.reason === 'empty' ? 'No se encontraron canciones ni playlists válidas.' : 'El texto no es un respaldo válido.';
          setErr(message);
          return;
        }
        if (!confirmation && (preview.conflicts || preview.invalid || preview.pruned)) {
          confirmation = { raw: raw, preview: preview };
          importButton.textContent = 'Confirmar importación';
          setErr('Omisiones · Conflictos de ID: ' + preview.conflicts + '. Registros inválidos: ' + preview.invalid +
            '. Referencias ausentes: ' + preview.pruned + '. Confirma para conservar la biblioteca local y agregar lo válido.');
          return;
        }
        if (preview.added && !save(preview.candidate)) return;
        closeModal();
        renderAll();
        toast('Importadas: ' + preview.addedSongs + ' canciones, ' + preview.addedPlaylists + ' playlists');
      }
    };
  }

  /* ================= eventos ================= */
  document.addEventListener('click', function (e) {
    var modal = $('modal');
    if (e.target === modal) { closeModal(); return; }
    var el = e.target.closest ? e.target.closest('[data-m],[data-tab],[data-step],[data-action]') : null;
    if (!el || el.disabled) return;

    var m = el.getAttribute('data-m');
    if (m) { if (modalApi[m]) modalApi[m](el); return; }
    if (isModalOpen()) return;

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
      case 'edit-bpm': bpmModal(el); break;
      case 'save-tempo':
if (run.catalogBpm) { toast('El BPM de catálogo es temporal y no se guarda en la biblioteca.'); break; }
        var cur = run.current ? songById(run.current) : null;
        songForm(cur, { bpm: state.bpm, beats: state.beats }, true, el);
        break;
      case 'prev-song': stepList(-1); break;
      case 'next-song': stepList(1); break;
      case 'add-song': songForm(null, { bpm: 100, beats: 4 }, false, el); break;
      case 'backup': backupModal(el); break;
      case 'load-song': run.list = null; loadSong(id); showTab('metro'); break;
      case 'song-menu': songMenu(id, el); break;
      case 'new-playlist': newPlaylist(function (p) { openPlaylist(p.id); }, el); break;
      case 'open-playlist': if (plById(id)) openPlaylist(id); break;
      case 'pl-back': backToPlaylistIndex(); break;
      case 'pl-menu': if (open) playlistMenu(open, el); break;
      case 'pl-play': if (open) playFromList(open.id, 0); break;
      case 'pl-library':
        playlistView.fromLibrary = true;
        showTab('library');
        focusWithoutScroll(document.querySelector('#view-library [data-action="add-song"]'));
        break;
      case 'pl-add-songs': if (open) pickSongsModal(open, el); break;
      case 'pl-play-from': if (open && !playlistView.editing) playFromList(open.id, idx); break;
      case 'pl-edit':
        if (open) {
          var top = $('main').scrollTop;
          playlistView.editing = !playlistView.editing;
          renderPlaylists();
          $('main').scrollTop = top;
          announcePlaylist(playlistView.editing ? 'Modo de edición de canciones' : 'Edición finalizada');
        }
        break;
      case 'pl-up':
      case 'pl-down':
        if (open && playlistView.editing) movePlaylistSong(open, idx, idx + (act === 'pl-up' ? -1 : 1), act);
        break;
      case 'pl-remove':
        if (open && playlistView.editing) removePlaylistSong(open, idx);
        break;
      case 'pl-undo': if (open) undoPlaylistRemoval(open); break;
    }
  });

  $('sel-beats').addEventListener('change', function (e) { setBeats(parseInt(e.target.value, 10) || 4); });
  $('chk-sound').addEventListener('change', function (e) { state.sound = !!e.target.checked; saveSoon(); });
  $('search').addEventListener('input', function (e) { run.search = e.target.value; renderLibrary(); });
  $('sort').addEventListener('change', function (e) { run.sort = e.target.value; renderLibrary(); });

  /* botón "atrás" de Android (si el plugin App está disponible) */
  function onBack() {
    if (isModalOpen()) { closeModal(); return; }
    if (cancelPlaylistDrag()) return;
    if (run.tab === 'detect') { if (window.BpmDetector) window.BpmDetector.close(); return; }
    if (run.tab === 'playlists' && run.plOpen) { backToPlaylistIndex(); return; }
    if (run.tab === 'library' && playlistView.fromLibrary) { showTab('playlists'); return; }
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
    tempoName: tempoName,
    preferences: preferences
  };

  /* ================= arranque ================= */
  window.addEventListener('pagehide', flushSession);
  document.addEventListener('visibilitychange', function () {
    if (document.hidden) flushSession();
  });
  window.addEventListener('storage', function (event) {
    if (event.key !== data.key && event.key !== null) return;
    if (sessionPending || isModalOpen() || playing || storageConflict) {
      storageConflict = true;
      reportStorageFailure('conflict');
      return;
    }
    cancelPlaylistDrag();
    opened = repository.read();
    if (opened.status !== 'ok' && opened.status !== 'empty') {
      reportStorageFailure(opened.status);
      return;
    }
    Object.keys(playlistView.undo).forEach(discardPlaylistUndo);
    var liveBpm = state.bpm;
    state = opened.value;
    persistedBpm = state.bpm;
    if (run.catalogBpm) state.bpm = liveBpm;
    if (run.current && !songById(run.current)) run.current = null;
    if (run.plOpen && !plById(run.plOpen)) run.plOpen = null;
    syncListIndex();
    renderBeats();
    renderAll();
  });

  buildTicks();
  renderBeats();
  renderAll();
  showTab(preferences.get().startTab);
  updatePlayBtn();
  if (opened.status === 'invalid' || opened.status === 'unavailable') reportStorageFailure(opened.status);
})();
