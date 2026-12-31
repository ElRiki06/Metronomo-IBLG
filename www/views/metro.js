(function (root) {
  'use strict';

  root.ST.createMetroView = function (doc, motion) {
    function byId(id) { return doc.getElementById(id); }
    function text(node, value) { if (node.textContent !== value) node.textContent = value; }
    var bpm = byId('bpm-val'), previousBpm = byId('metro-previous-bpm');
    var tempoName = byId('tempo-name'), beats = byId('beats'), selectedBeat = null, mask, arrivalTimer;
    var play = byId('btn-play'), status = byId('metro-status'), stateText = byId('metro-state');
    var pendingLabel = byId('metro-pending'), actual = byId('metro-applied');
    var title = byId('now-title'), subtitle = byId('now-sub'), sound = byId('chk-sound');
    var select = byId('sel-beats'), listbar = byId('listbar');
    var save = doc.querySelector('#view-metro [data-action="save-tempo"]');

    function cancelTempo() {
      if (motion) motion.cancel('metro-digits', 'route-change');
    }

    function renderTempo(value, visible) {
      var previous = bpm.textContent;
      if (previous === value) return;
      text(bpm, value);
      if (!motion || !visible) return;
      motion.run({
        scope: 'metro-digits', key: 'digits', nodes: [previousBpm],
        animate: function (effect) {
          if (!previousBpm.animate) { effect.done(); return; }
          text(previousBpm, previous);
          var animation = previousBpm.animate([{ opacity: 0.28 }, { opacity: 0 }], effect.duration);
          animation.onfinish = effect.done;
          return function () { animation.onfinish = null; animation.cancel(); };
        },
        settle: function () { text(previousBpm, ''); }
      });
    }

    function pulse(index) {
      var next = beats.children[index] || null;
      root.clearTimeout(arrivalTimer);
      if (selectedBeat) selectedBeat.classList.remove('arrival');
      if (selectedBeat !== next) {
        if (selectedBeat) selectedBeat.classList.remove('on');
        selectedBeat = next;
        if (next) next.classList.add('on');
      }
      if (!next || !byId('view-metro').classList.contains('active')) return;
      next.classList.add('arrival');
      arrivalTimer = root.setTimeout(function () { next.classList.remove('arrival'); }, 100);
    }

    function renderBeats(config) {
      if (mask === config.accentMask) return;
      mask = config.accentMask;
      pulse(-1);
      var fragment = doc.createDocumentFragment();
      for (var i = 0; i < mask.length; i++) {
        var segment = doc.createElement('span');
        segment.className = mask.charAt(i) === '1' ? 'dot first' : 'dot';
        fragment.appendChild(segment);
      }
      beats.textContent = '';
      beats.appendChild(fragment);
    }

    function renderTransport(snapshot, pending) {
      var playing = snapshot.status === 'playing';
      var active = playing || snapshot.status === 'starting';
      text(byId('metro-play-icon'), active ? '■' : '▶');
      text(byId('metro-play-label'), active ? 'Parar' : 'Iniciar');
      play.classList.toggle('on', active);
      var muted = !snapshot.config.sound || !snapshot.config.volume;
      text(stateText, playing ? (muted ? 'Silenciado' : 'Reproduciendo') :
        (active ? 'Iniciando' : 'Detenido'));
      pendingLabel.hidden = !pending;
      actual.hidden = !pending;
      text(actual, pending ? snapshot.config.bpm + ' BPM efectivos · ' + snapshot.config.beats + ' pulsos' : '');
      status.classList.toggle('is-muted', playing && muted);
      if (!active) pulse(-1);
    }

    function renderMusic(model) {
      renderTempo(model.bpm, model.visible);
      text(tempoName, model.tempoName);
      select.value = String(model.beats);
      sound.checked = model.sound;
      text(title, model.title);
      text(subtitle, model.subtitle);
      text(save, model.update ? 'Actualizar canción en la biblioteca' : '+ Guardar este tempo en la biblioteca');
      listbar.classList.toggle('hidden', !model.list);
      if (model.list) {
        text(byId('listbar-name'), model.list.name);
        text(byId('listbar-pos'), model.list.position + ' de ' + model.list.total);
        byId('btn-prev').disabled = model.list.position === 1;
        byId('btn-next').disabled = model.list.position === model.list.total;
      }
    }

    return { renderMusic: renderMusic, renderTransport: renderTransport, renderBeats: renderBeats,
      pulse: pulse, cancelTempo: cancelTempo };
  };
})(window);
