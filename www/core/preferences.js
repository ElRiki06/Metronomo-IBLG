(function (root) {
  'use strict';

  var KEY = 'setlisttempo.preferences.v1';
  var data = root.SetlistData;
  var choices = {
    startTab: ['metro', 'library', 'playlists'],
    click: ['classic', 'woodblock', 'digital', 'soft'],
    songChange: ['continue', 'stop'],
    screen: ['playing', 'off']
  };
  var booleans = ['background', 'haptics', 'glass', 'stageLock'];

  function motionDefaults() {
    return {
      profile: 'light',
      custom: {
        screens: true, indicator: false, detail: true, stagger: false,
        reorder: false, sheets: true, digits: false, micro: true,
        visualizer: false, stage: true, logo: false
      }
    };
  }
  function defaults() {
    return {
      version: 1, startTab: 'metro', click: 'classic', volume: 100, accents: {},
      songChange: 'continue', background: false, haptics: true,
      motion: motionDefaults(), glass: false, stageLock: false, screen: 'playing'
    };
  }
  function own(value, key) { return value && Object.prototype.hasOwnProperty.call(value, key); }
  function field(value, key) { return own(value, key) ? value[key] : undefined; }
  function record(value) { return !!value && typeof value === 'object' && !Array.isArray(value); }

  function decode(input, previous) {
    if (!record(input) || (own(input, 'version') && input.version !== 1)) return null;
    var value = previous ? data.copy(previous) : defaults();
    Object.keys(choices).forEach(function (key) {
      var choice = field(input, key);
      if (choices[key].indexOf(choice) >= 0) value[key] = choice;
    });
    booleans.forEach(function (key) {
      var flag = field(input, key);
      if (typeof flag === 'boolean') value[key] = flag;
    });
    var volume = field(input, 'volume');
    if (typeof volume === 'number' && isFinite(volume) && volume >= 0 && volume <= 100 && Math.floor(volume) === volume) {
      value.volume = volume;
    }
    var accents = field(input, 'accents');
    if (!record(accents)) accents = null;
    for (var beat = 1; beat <= 12; beat++) {
      if (!own(accents, String(beat))) continue;
      var pattern = accents[beat];
      if (typeof pattern === 'string' && pattern.length === beat && /^[01]+$/.test(pattern)) {
        value.accents[beat] = pattern;
      } else {
        delete value.accents[beat];
      }
    }
    var motion = field(input, 'motion');
    if (!record(motion)) motion = null;
    var profile = field(motion, 'profile');
    if (['light', 'full', 'reduced', 'custom'].indexOf(profile) >= 0) value.motion.profile = profile;
    var custom = field(motion, 'custom');
    if (!record(custom)) custom = null;
    Object.keys(value.motion.custom).forEach(function (key) {
      var flag = field(custom, key);
      if (typeof flag === 'boolean') value.motion.custom[key] = flag;
    });
    return { value: value };
  }

  function create(getStorage) {
    var slot = data.createSlot(KEY, defaults, decode, getStorage);
    var value = slot.read().value;
    var revision = 0, listeners = [], pending = false;
    function publish(next) {
      if (JSON.stringify(next) === JSON.stringify(value)) return;
      value = next;
      var currentRevision = ++revision;
      listeners.slice().forEach(function (entry) { entry.notify(data.copy(next), currentRevision); });
    }
    function readable(snapshot) { return snapshot.status === 'ok' || snapshot.status === 'empty'; }
    function reconcile(snapshot) {
      if (readable(snapshot)) {
        if (pending) snapshot.value.background = false;
        publish(snapshot.value);
      }
    }
    function onStorage(event) {
      if (event.key !== KEY && event.key !== null) return;
      reconcile(slot.read());
    }
    function patch(delta) {
      if (!record(delta) || (own(delta, 'version') && delta.version !== 1)) {
        return { ok: false, reason: 'invalid' };
      }
      var snapshot = slot.read();
      var result = { ok: false, reason: snapshot.status };
      if (readable(snapshot)) {
        var proposed = decode(delta, snapshot.value).value;
        if (pending && field(delta, 'background') !== true) proposed.background = false;
        result = JSON.stringify(proposed) === JSON.stringify(snapshot.value) ?
          { ok: true, value: proposed } : slot.commit(proposed);
      }
      if (result.ok) {
        pending = false;
        publish(result.value);
      } else {
        if (field(delta, 'background') === false) pending = true;
        if (result.reason === 'conflict') snapshot = slot.read();
        reconcile(snapshot);
        if (pending && value.background) publish(Object.assign({}, value, { background: false }));
      }
      return { ok: result.ok, reason: result.reason };
    }
    return {
      get: function () { return data.copy(value); },
      getAccentPattern: function (beats) {
        if (typeof beats !== 'number' || beats !== Math.floor(beats) || beats < 1 || beats > 12) return null;
        return value.accents[beats] || '100000000000'.slice(0, beats);
      },
      patch: patch,
      subscribe: function (notify) {
        var entry = { notify: notify };
        if (!listeners.length && root.addEventListener) root.addEventListener('storage', onStorage);
        listeners.push(entry);
        return function () {
          var index = listeners.indexOf(entry);
          if (index >= 0) listeners.splice(index, 1);
          if (!listeners.length && root.removeEventListener) root.removeEventListener('storage', onStorage);
        };
      },
      restoreMotion: function () { return patch({ motion: motionDefaults() }); }
    };
  }

  root.SetlistPreferences = { create: create };
})(window);
