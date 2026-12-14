(function (root) {
  'use strict';

  var KEY = 'setlisttempo.v1';
  var MIN_BPM = 30, MAX_BPM = 300;
  var DEFAULT_COLOR = '#50E3B2', DEFAULT_ICON = 'list-music';
  var icons = [DEFAULT_ICON, 'drum', 'guitar', 'mic', 'music', 'piano', 'radio'];

  function own(object, key) { return Object.prototype.hasOwnProperty.call(object, key); }
  function record(value) { return !!value && typeof value === 'object' && !Array.isArray(value); }
  function clamp(value, min, max) { return Math.min(max, Math.max(min, value)); }
  function copy(value) { return JSON.parse(JSON.stringify(value)); }
  function browserStorage() { return root.localStorage; }

  function uid() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 7); }
  function idTable(items) {
    var ids = Object.create(null);
    items.forEach(function (item) { ids[item.id] = item; });
    return ids;
  }
  function nextId(ids) {
    var base = uid(), id = base, suffix = 0;
    while (own(ids, id)) id = base + '-' + (++suffix);
    return id;
  }
  function literalId(value) {
    if (typeof value === 'string' && value.length) return value;
    return typeof value === 'number' && isFinite(value) && value !== 0 ? String(value) : null;
  }
  function text(value, limit) {
    if (typeof value === 'string') return value.slice(0, limit);
    if (typeof value === 'number' || typeof value === 'boolean') return String(value || '').slice(0, limit);
    return '';
  }
  function bpm(value, fallback) {
    var number = typeof value === 'number' || typeof value === 'string' ? parseFloat(value) : NaN;
    return isFinite(number) ? clamp(Math.round(number), MIN_BPM, MAX_BPM) : fallback;
  }
  function beats(value) {
    var number = typeof value === 'number' || typeof value === 'string' ? parseInt(value, 10) : NaN;
    return clamp(number || 4, 1, 12);
  }

  function sanitizeSong(song) {
    if (!record(song) || typeof song.title !== 'string' || !song.title.trim()) return null;
    var tempo = bpm(song.bpm, null);
    if (tempo === null) return null;
    return {
      id: literalId(song.id),
      title: song.title.trim().slice(0, 80),
      artist: text(song.artist, 80),
      bpm: tempo,
      beats: beats(song.beats),
      notes: text(song.notes, 500),
      created: typeof song.created === 'number' && isFinite(song.created) ? song.created : Date.now()
    };
  }

  function appearance(value) {
    if (!record(value)) return undefined;
    var hex = typeof value.color === 'string' ? value.color.trim().toUpperCase() : '';
    var color = /^#?[0-9A-F]{6}$/.test(hex) ? '#' + hex.replace(/^#/, '') : DEFAULT_COLOR;
    var icon = icons.indexOf(value.icon) >= 0 ? value.icon : DEFAULT_ICON;
    if (color !== DEFAULT_COLOR || icon !== DEFAULT_ICON) return { color: color, icon: icon };
  }

  function sanitizePlaylist(playlist) {
    if (!record(playlist) || typeof playlist.name !== 'string' || !playlist.name.trim()) return null;
    var result = {
      id: literalId(playlist.id),
      name: playlist.name.trim().slice(0, 60),
      songIds: Array.isArray(playlist.songIds) ? playlist.songIds.map(literalId) : []
    };
    var visual = appearance(playlist.appearance);
    if (visual) result.appearance = visual;
    return result;
  }

  function normalizeEntities(input, existing, sanitize) {
    var used = idTable(existing);
    input.forEach(function (item) {
      var id = record(item) && literalId(item.id);
      if (id !== false && id !== null) used[id] = true;
    });
    return input.map(function (item) {
      var entity = sanitize(item);
      if (entity && entity.id === null) {
        entity.id = nextId(used);
        used[entity.id] = true;
      }
      return entity;
    });
  }

  function pruneMissing(snapshot, available) {
    var ids = available || idTable(snapshot.songs), pruned = 0;
    snapshot.playlists.forEach(function (playlist) {
      playlist.songIds = playlist.songIds.filter(function (id) {
        if (id !== null && own(ids, id)) return true;
        pruned++;
        return false;
      });
    });
    return pruned;
  }

  function validLists(value) {
    return record(value) && (own(value, 'songs') || own(value, 'playlists')) &&
      (!own(value, 'songs') || Array.isArray(value.songs)) &&
      (!own(value, 'playlists') || Array.isArray(value.playlists));
  }

  function catalog(value) {
    if (!validLists(value) || own(value, 'app') || (own(value, 'version') && value.version !== 1)) return null;
    var songs = normalizeEntities(value.songs || [], [], sanitizeSong);
    var playlists = normalizeEntities(value.playlists || [], [], sanitizePlaylist);
    function unambiguous(items) {
      return items.every(Boolean) && Object.keys(idTable(items)).length === items.length;
    }
    if (!unambiguous(songs) || !unambiguous(playlists)) return null;
    var result = {
      songs: songs, playlists: playlists,
      bpm: bpm(value.bpm, 100), beats: beats(value.beats), sound: value.sound !== false
    };
    return { value: result, pruned: pruneMissing(result) };
  }

  function storageFailure(error) {
    return error && (error.name === 'QuotaExceededError' || error.name === 'NS_ERROR_DOM_QUOTA_REACHED') ?
      'quota' : 'unavailable';
  }

  // The raw baseline detects intervening edits even before a storage event arrives.
  function createSlot(key, defaults, decode, getStorage) {
    getStorage = getStorage || browserStorage;
    var baseline;
    function read() {
      var raw;
      try { raw = getStorage().getItem(key); }
      catch (error) { return { status: 'unavailable', value: defaults() }; }
      if (raw === null) {
        baseline = { status: 'empty', raw: null };
        return { status: 'empty', value: defaults() };
      }
      var parsed;
      try { parsed = decode(JSON.parse(raw)); } catch (error) { parsed = null; }
      baseline = { status: parsed ? 'ok' : 'invalid', raw: raw };
      return parsed ? { status: 'ok', value: parsed.value, pruned: parsed.pruned } :
        { status: 'invalid', value: defaults(), raw: raw };
    }
    function commit(next) {
      if (baseline && baseline.status === 'invalid') return { ok: false, reason: 'invalid' };
      var raw, validated;
      try {
        validated = decode(next);
        if (validated) raw = JSON.stringify(validated.value);
      } catch (error) { return { ok: false, reason: 'invalid' }; }
      if (raw === undefined || validated.pruned) return { ok: false, reason: 'invalid' };
      try {
        var storage = getStorage();
        // Without a known baseline, only an empty slot can accept this snapshot.
        if (storage.getItem(key) !== (baseline ? baseline.raw : null)) return { ok: false, reason: 'conflict' };
        storage.setItem(key, raw);
      } catch (error) { return { ok: false, reason: storageFailure(error) }; }
      baseline = { status: 'ok', raw: raw };
      return { ok: true, value: validated.value };
    }
    return { read: read, commit: commit };
  }

  function createRepository(getStorage) {
    return createSlot(KEY, function () {
      return { songs: [], playlists: [], bpm: 100, beats: 4, sound: true };
    }, catalog, getStorage);
  }

  function exportBackup(value) {
    return JSON.stringify({ app: 'setlist-tempo', version: 1, songs: value.songs, playlists: value.playlists });
  }

  function importPreview(raw, current) {
    var input;
    try { input = JSON.parse(raw); } catch (error) { return { reason: 'invalid' }; }
    if (!record(input)) return { reason: 'invalid' };
    if ((own(input, 'app') && input.app !== 'setlist-tempo') ||
        (own(input, 'version') && input.version !== 1)) return { reason: 'unsupported' };
    if (!validLists(input)) return { reason: 'invalid' };

    var candidate = copy(current);
    var result = { candidate: candidate, added: 0, addedSongs: 0, addedPlaylists: 0,
      skipped: 0, invalid: 0, pruned: 0, conflicts: 0 };
    function merge(target, incoming) {
      var ids = idTable(target), added = 0;
      incoming.forEach(function (item) {
        if (!item) { result.invalid++; return; }
        if (own(ids, item.id)) {
          result.skipped++;
          if (JSON.stringify(ids[item.id]) !== JSON.stringify(item)) result.conflicts++;
          return;
        }
        ids[item.id] = item;
        target.push(item);
        added++;
      });
      return added;
    }
    result.addedSongs = merge(candidate.songs, normalizeEntities(input.songs || [], candidate.songs, sanitizeSong));
    var lists = normalizeEntities(input.playlists || [], candidate.playlists, sanitizePlaylist);
    var valid = lists.filter(Boolean);
    // Compare lists as they will be stored after merging the songs.
    result.pruned = pruneMissing({ playlists: valid }, idTable(candidate.songs));
    result.addedPlaylists = merge(candidate.playlists, lists);
    result.added = result.addedSongs + result.addedPlaylists;
    if (!result.added && !result.skipped) return { reason: 'empty' };
    return result;
  }

  root.SetlistData = {
    key: KEY, createRepository: createRepository, createSlot: createSlot,
    sanitizeSong: sanitizeSong, appearance: appearance, pruneMissing: pruneMissing,
    nextId: function (items) { return nextId(idTable(items)); },
    exportBackup: exportBackup, importPreview: importPreview, copy: copy
  };
})(window);
