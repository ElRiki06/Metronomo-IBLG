(function (root) {
  'use strict';

  (root.ST || (root.ST = {})).createWebAudio = function () {
    var context = null, active = null;

    function disconnect(source) {
      source.osc.onended = null;
      source.osc.disconnect();
      source.gain.disconnect();
    }

    function stop() {
      var run = active;
      active = null;
      if (!run) return;
      if (run.timer !== null) root.clearInterval(run.timer);
      if (run.frame !== null) root.cancelAnimationFrame(run.frame);
      if (run.output) {
        run.output.gain.value = 0;
        run.output.disconnect();
      }
      run.sources.forEach(function (source) {
        try { source.osc.stop(context.currentTime); } catch (error) {}
        disconnect(source);
      });
      run.sources.clear();
      run.beats.length = 0;
    }

    function dispose() {
      stop();
      var old = context;
      context = null;
      if (old && old.close && old.state !== 'closed') old.close().catch(function () {});
    }

    function click(run, time, accent, volume) {
      var source = { osc: context.createOscillator(), gain: context.createGain() };
      var osc = source.osc, gain = source.gain;
      osc.type = 'triangle';
      osc.frequency.value = accent ? 1500 : 1000;
      gain.gain.setValueAtTime(0.0001, time);
      gain.gain.exponentialRampToValueAtTime((accent ? 1 : 0.65) * volume / 100, time + 0.003);
      gain.gain.exponentialRampToValueAtTime(0.0001, time + 0.055);
      osc.connect(gain);
      gain.connect(run.output);
      run.sources.add(source);
      osc.onended = function () {
        if (run.sources.delete(source)) disconnect(source);
      };
      osc.start(time);
      osc.stop(time + 0.07);
    }

    function start(read, events) {
      var run = { timer: null, frame: null, output: null, sources: new Set(),
        beats: [], next: 0, index: 0, ordinal: 0 };
      active = run;
      function fail() {
        if (active !== run) return;
        stop();
        events.error();
      }
      function schedule(now) {
        while (run.beats.length && run.beats[0].time <= now - 0.12) run.beats.shift();
        if (run.next >= now + 0.12) return;
        var previous = read(false);
        if (run.next < now) {
          var previousInterval = 60 / previous.bpm;
          var missed = Math.floor((now - run.next) / previousInterval) + 1;
          run.next += missed * previousInterval;
          run.index = (run.index + missed) % previous.beats;
          run.ordinal += missed;
        }
        if (run.next >= now + 0.12) return;
        var config = read(true);
        if (active !== run) return;
        var interval = 60 / config.bpm;
        if (config.resetBeat) run.index = 0;
        run.index %= config.beats;
        while (run.next < now + 0.12) {
          if (config.sound && config.volume) click(run, run.next, config.accentMask[run.index] === '1', config.volume);
          run.beats.push({ time: run.next, index: run.index, ordinal: run.ordinal++, beats: config.beats, revision: config.revision });
          run.next += interval;
          run.index = (run.index + 1) % config.beats;
        }
      }
      function tick() {
        if (active !== run) return;
        if (context.state && context.state !== 'running') {
          stop();
          events.interrupted();
          return;
        }
        try { schedule(context.currentTime); } catch (error) { fail(); }
      }
      function draw() {
        if (active !== run) return;
        var beat, now = context.currentTime;
        while (run.beats.length && run.beats[0].time <= now) beat = run.beats.shift();
        if (beat && now - beat.time < 0.12) events.beat(beat);
        if (active === run) run.frame = root.requestAnimationFrame(draw);
      }
      function ready() {
        if (active !== run) return;
        if (context.state && context.state !== 'running') { fail(); return; }
        try {
          run.output = context.createGain();
          run.output.connect(context.destination);
          run.next = context.currentTime + 0.08;
          events.ready();
          if (active !== run) return;
          tick();
          if (active !== run) return;
          run.timer = root.setInterval(tick, 25);
          run.frame = root.requestAnimationFrame(draw);
        } catch (error) { fail(); }
      }
      try {
        var Audio = root.AudioContext || root.webkitAudioContext;
        if (!context || context.state === 'closed') context = new Audio();
        if (context.state && context.state !== 'running') Promise.resolve(context.resume()).then(ready, fail);
        else ready();
      } catch (error) { fail(); }
    }

    function nextBeatInMs() {
      if (!active || !active.output) return null;
      var now = context.currentTime;
      for (var i = 0; i < active.beats.length; i++) {
        if (active.beats[i].time >= now) return (active.beats[i].time - now) * 1000;
      }
      return Math.max(0, (active.next - now) * 1000);
    }

    return { start: start, stop: stop, dispose: dispose, nextBeatInMs: nextBeatInMs };
  };
})(window);
