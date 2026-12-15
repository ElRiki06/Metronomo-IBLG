(function (root) {
  'use strict';

  (root.ST || (root.ST = {})).createMusic = function (initial) {
    var music = { bpm: initial.bpm, beats: initial.beats, sound: initial.sound,
      persistedBpm: initial.bpm, catalogBpm: false, currentId: null, list: null, taps: [], revision: 0 };

    music.setTempo = function (value, options) {
      if (typeof value !== 'number' || !isFinite(value)) return false;
      var transient = music.catalogBpm;
      if (options && options.persist === true) transient = false;
      else if (options && options.transient === true) transient = true;
      music.bpm = Math.max(30, Math.min(300, Math.round(value)));
      if (!transient) {
        music.catalogBpm = false;
        music.persistedBpm = music.bpm;
      }
      music.revision++;
      return !transient;
    };
    music.setBeats = function (value) {
      if (typeof value !== 'number' || !isFinite(value)) return;
      music.beats = Math.max(1, Math.min(12, Math.round(value)));
      music.revision++;
    };
    music.applyCatalogBpm = function (value) {
      var tempo = Math.round(value);
      if (!isFinite(tempo) || tempo < 30 || tempo > 300) return false;
      music.currentId = null;
      music.list = null;
      music.catalogBpm = true;
      music.bpm = tempo;
      music.taps.length = 0;
      music.revision++;
      return true;
    };
    music.tap = function (now) {
      var taps = music.taps;
      if (taps.length && now - taps[taps.length - 1] > 2000) taps.length = 0;
      taps.push(now);
      if (taps.length > 8) taps.shift();
      var duration = now - taps[0];
      return duration > 0 && music.setTempo(60000 * (taps.length - 1) / duration, { persist: true });
    };
    music.load = function (song, list) {
      if (!song) return false;
      music.currentId = song.id;
      music.list = list || null;
      music.beats = song.beats || 4;
      music.setTempo(song.bpm, { persist: true });
      return true;
    };
    music.step = function (delta, playlist, lookup) {
      if (!playlist || !music.list || (delta !== -1 && delta !== 1)) return false;
      var index = music.list.index + delta;
      return index >= 0 && index < playlist.songIds.length &&
        music.load(lookup(playlist.songIds[index]), { id: playlist.id, index: index });
    };
    music.restore = function (snapshot) {
      music.persistedBpm = snapshot.bpm;
      if (!music.catalogBpm) music.bpm = snapshot.bpm;
      music.beats = snapshot.beats;
      music.sound = snapshot.sound;
      music.revision++;
    };
    return music;
  };
})(window);
