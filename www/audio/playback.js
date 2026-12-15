(function (root) {
  'use strict';

  var serial = 0;
  function integer(value, minimum, maximum) {
    return Number.isSafeInteger(value) && value >= minimum && value <= maximum;
  }
  function validConfig(config) {
    return config && integer(config.bpm, 30, 300) && integer(config.beats, 1, 12) &&
      typeof config.sound === 'boolean' && integer(config.volume, 0, 100) &&
      config.click === 'classic' && config.background === false &&
      typeof config.accentMask === 'string' && config.accentMask.length === config.beats && /^[01]+$/.test(config.accentMask);
  }
  function validContext(value) {
    return value && (value.currentId === null || typeof value.currentId === 'string') &&
      typeof value.catalogBpm === 'boolean' &&
      (value.playlistId === null ? value.index === null :
        typeof value.playlistId === 'string' && integer(value.index, 0, Number.MAX_SAFE_INTEGER));
  }

  (root.ST || (root.ST = {})).createPlayback = function (web, initial) {
    var engineId = 'web-' + Date.now().toString(36) + '-' + (++serial);
    var state = { v: 1, engineId: engineId, session: 0, revision: 0, status: 'idle',
      config: initial && initial.config, context: initial && initial.context, beatIndex: 0,
      resumePending: false };
    var clients = Object.create(null), subscribers = [], pending = null;

    function snapshot() {
      return Object.assign({}, state, { config: state.config && Object.assign({}, state.config),
        context: state.context && Object.assign({}, state.context), nextBeatInMs: web.nextBeatInMs() });
    }
    function publish(fields) {
      Object.assign(state, fields);
      state.revision++;
      subscribers.slice().forEach(function (entry) { if (entry.state) entry.state(snapshot()); });
    }
    function application(request) {
      return { config: request.config, context: request.context, appliedSeq: request.seq, clientId: request.clientId };
    }
    function boundary(apply) {
      var request = apply ? pending : null;
      if (apply) pending = null;
      if (request) publish(application(request));
      return Object.assign({}, state.config, { revision: state.revision, resetBeat: !!(request && request.resetBeat) });
    }
    function reply(accepted, code) {
      return Promise.resolve({ accepted: accepted, code: code, snapshot: snapshot() });
    }
    function stop(request) {
      pending = null;
      web.stop();
      publish({ status: 'idle', reason: undefined, resumePending: false, beatIndex: 0,
        appliedSeq: request.seq, clientId: request.clientId });
    }
    function start(request) {
      var session = state.session + 1;
      publish({ status: 'starting', session: session, resumePending: true, reason: undefined,
        beatIndex: 0, appliedSeq: undefined, clientId: undefined });
      if (state.status !== 'starting' || state.session !== session) return;
      web.start(boundary, {
        ready: function () {
          publish(Object.assign(application(request), { status: 'playing', resumePending: false }));
        },
        error: function () {
          pending = null;
          publish({ status: 'error', reason: 'DEVICE', resumePending: false });
        },
        interrupted: function () {
          pending = null;
          publish({ status: 'interrupted', reason: 'DEVICE', resumePending: false });
        },
        beat: function (beat) {
          if (state.status !== 'playing' || state.session !== session || beat.revision !== state.revision) return;
          state.beatIndex = beat.index;
          var event = { engineId: engineId, session: session, revision: beat.revision,
            index: beat.index, ordinal: beat.ordinal, beats: beat.beats, untilPresentationMs: 0 };
          subscribers.slice().forEach(function (entry) {
            if (state.status === 'playing' && state.session === session && entry.beat) entry.beat(event);
          });
        }
      });
    }
    function send(command) {
      if (!command || command.v !== 1 || typeof command.clientId !== 'string' || !command.clientId ||
          !integer(command.seq, 1, Number.MAX_SAFE_INTEGER) || typeof command.expectedEngineId !== 'string' ||
          !integer(command.expectedSession, 0, Number.MAX_SAFE_INTEGER) ||
          (command.resetBeat !== undefined && typeof command.resetBeat !== 'boolean') ||
          ['start', 'configure', 'stop'].indexOf(command.kind) < 0 ||
          (command.kind !== 'stop' && (!validConfig(command.config) || !validContext(command.context)))) return reply(false, 'INVALID');
      if (command.seq <= (clients[command.clientId] || 0)) return reply(false, 'STALE');
      if (command.kind !== 'stop' && (command.expectedEngineId !== engineId || command.expectedSession !== state.session)) {
        return reply(false, 'STALE');
      }
      clients[command.clientId] = command.seq;
      var request = Object.assign({}, command, {
        config: command.config && Object.assign({}, command.config), context: command.context && Object.assign({}, command.context)
      });
      if (request.kind === 'stop') stop(request);
      else if (request.kind === 'start') {
        if (state.status !== 'starting' && state.status !== 'playing') start(request);
      } else if (state.status === 'starting' || state.status === 'playing') {
        if (pending && pending.resetBeat && request.context.catalogBpm) request.resetBeat = true;
        pending = request;
      } else publish(application(request));
      return reply(true);
    }

    return {
      snapshot: function () { return Promise.resolve(snapshot()); },
      send: send,
      subscribe: function (onState, onBeat) {
        var entry = { state: onState, beat: onBeat };
        subscribers.push(entry);
        return function () { var i = subscribers.indexOf(entry); if (i >= 0) subscribers.splice(i, 1); };
      },
      dispose: function () {
        pending = null;
        web.dispose();
        if (state.status !== 'idle') publish({ status: 'idle', resumePending: false, reason: undefined, beatIndex: 0 });
      }
    };
  };
})(window);
