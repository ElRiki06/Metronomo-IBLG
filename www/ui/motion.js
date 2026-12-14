(function (root) {
  'use strict';

  var KEYS = [
    'screens', 'indicator', 'detail', 'stagger', 'reorder', 'sheets',
    'digits', 'micro', 'visualizer', 'stage', 'logo'
  ];
  var LIGHT = ['screens', 'detail', 'sheets', 'micro', 'stage'];
  var FULL_DURATION = {
    screens: 260, indicator: 160, detail: 300, stagger: 160, reorder: 200,
    sheets: { open: 320, close: 240 }, digits: 100,
    micro: { press: 100, select: 160 }, visualizer: 800, stage: 350, logo: 300
  };
  var LIGHT_DURATION = {
    screens: 120, indicator: 0, detail: 120, stagger: 0, reorder: 0,
    sheets: { open: 140, close: 120 }, digits: 0,
    micro: { press: 100, select: 100 }, visualizer: 0, stage: 140, logo: 0
  };
  var REDUCED_DURATION = {
    screens: 0, indicator: 0, detail: 0, stagger: 0, reorder: 0,
    sheets: { open: 0, close: 0 }, digits: 0,
    micro: { press: 0, select: 0 }, visualizer: 0, stage: 0, logo: 0
  };
  var DEFAULT_CUSTOM = {
    screens: true, indicator: false, detail: true, stagger: false,
    reorder: false, sheets: true, digits: false, micro: true,
    visualizer: false, stage: true, logo: false
  };
  var jobs = Object.create(null);
  var profile = 'light';
  var custom = copy(DEFAULT_CUSTOM);
  var systemReduced = false;
  var lastPreferences = null;
  var preferenceSource = null;
  var unsubscribePreferences = null;
  var mediaQuery = null;
  var mediaListener = null;
  var disposed = false;

  function copy(value) {
    var result = {};
    Object.keys(value || {}).forEach(function (key) { result[key] = value[key]; });
    return result;
  }

  function validKey(key) { return KEYS.indexOf(key) >= 0; }

  function currentSystemPreference() {
    try {
      if (typeof root.matchMedia === 'function') {
        return !!root.matchMedia('(prefers-reduced-motion: reduce)').matches;
      }
    } catch (error) {}
    return systemReduced;
  }

  function syncSystemPreference() {
    var current = currentSystemPreference();
    if (current !== systemReduced) readPreferenceState(lastPreferences, current);
  }

  function sourceValue(source) {
    if (!source) return null;
    try {
      if (typeof source.get === 'function') return source.get();
      if (source.value && source.value.motion) return source.value;
      return source;
    } catch (error) {
      return null;
    }
  }

  function isAttached(node) {
    if (!node) return false;
    if (node.isConnected === false) return false;
    try {
      var doc = root.document;
      if (node.isConnected === true) return true;
      if (doc && doc.documentElement && typeof doc.documentElement.contains === 'function') {
        return doc.documentElement.contains(node);
      }
    } catch (error) {}
    return true;
  }

  function asNodes(input) {
    var value = input;
    try { if (typeof value === 'function') value = value(); } catch (error) { return []; }
    if (!value) return [];
    if (typeof value.length === 'number' && typeof value !== 'string' && !value.nodeType) {
      try { return Array.prototype.slice.call(value); } catch (error) { return []; }
    }
    return [value];
  }

  function durationTable() {
    if (systemReduced || profile === 'reduced') return REDUCED_DURATION;
    return profile === 'light' ? LIGHT_DURATION : FULL_DURATION;
  }

  function enabled(key) {
    syncSystemPreference();
    if (!validKey(key) || systemReduced || profile === 'reduced') return false;
    if (profile === 'full') return true;
    if (profile === 'custom') return custom[key] === true;
    return LIGHT.indexOf(key) >= 0;
  }

  function duration(key, variant) {
    if (!validKey(key) || !enabled(key)) return 0;
    var value = durationTable()[key];
    if (value && typeof value === 'object') {
      var selection = variant || (key === 'sheets' ? 'open' : 'press');
      return typeof value[selection] === 'number' ? value[selection] : 0;
    }
    return typeof value === 'number' ? value : 0;
  }

  function delay(key) {
    return key === 'stagger' && enabled(key) && profile !== 'light' ? 25 : 0;
  }

  function readPreferenceState(value, systemOverride) {
    var next = sourceValue(value);
    if (!next || typeof next !== 'object') next = lastPreferences || {};
    var motion = next.motion && typeof next.motion === 'object' ? next.motion : {};
    var nextProfile = ['full', 'light', 'reduced', 'custom'].indexOf(motion.profile) >= 0 ? motion.profile : 'light';
    var nextCustom = copy(custom);
    if (motion.custom && typeof motion.custom === 'object') {
      KEYS.forEach(function (key) {
        if (typeof motion.custom[key] === 'boolean') nextCustom[key] = motion.custom[key];
      });
    }
    var nextSystem = typeof systemOverride === 'boolean' ? systemOverride : systemReduced;
    if (typeof systemOverride !== 'boolean' && mediaQuery) nextSystem = !!mediaQuery.matches;
    var systemChanged = nextSystem !== systemReduced;
    var changed = nextProfile !== profile || systemChanged || KEYS.some(function (key) {
      return nextCustom[key] !== custom[key];
    });
    lastPreferences = next;
    profile = nextProfile;
    custom = nextCustom;
    systemReduced = nextSystem;
    if (changed) cancelAll(systemChanged ? 'system-reduced' : 'preferences-changed');
  }

  function setPreferenceSource(source) {
    if (source === preferenceSource) return;
    if (unsubscribePreferences) {
      try { unsubscribePreferences(); } catch (error) {}
      unsubscribePreferences = null;
    }
    preferenceSource = source && typeof source.get === 'function' ? source : null;
    if (preferenceSource && typeof preferenceSource.subscribe === 'function') {
      try {
        unsubscribePreferences = preferenceSource.subscribe(function (value) {
          readPreferenceState(value || preferenceSource);
        });
      } catch (error) { unsubscribePreferences = null; }
    }
  }

  function active(job) { return !!job && !job.done && jobs[job.scope] === job; }

  function safeCall(callback, value) {
    if (typeof callback !== 'function') return;
    try { callback(value); } catch (error) {}
  }

  function cleanup(job) {
    if (job.watchdog !== null) {
      try { root.clearTimeout(job.watchdog); } catch (error) {}
      job.watchdog = null;
    }
    if (job.observer) {
      try { job.observer.disconnect(); } catch (error) {}
      job.observer = null;
    }
    var cleanups = job.cleanups.slice().reverse();
    job.cleanups.length = 0;
    cleanups.forEach(function (fn) { safeCall(fn); });
  }

  function complete(job, status, reason, shouldSettle) {
    if (!active(job)) return false;
    job.done = true;
    delete jobs[job.scope];
    cleanup(job);
    var result = { status: status, reason: reason };
    if (shouldSettle) safeCall(job.settle, result);
    job.resolve(result);
    return true;
  }

  function cancel(scope, reason) {
    var job = jobs[String(scope)];
    if (!job) return false;
    return complete(job, 'cancelled', reason || 'cancelled', true);
  }

  function cancelAll(reason) {
    Object.keys(jobs).forEach(function (scope) { cancel(scope, reason || 'cancelled'); });
  }

  function overlaps(first, second) {
    return first.some(function (node) { return second.indexOf(node) >= 0; });
  }

  function watchDetach(job) {
    var doc = root.document;
    var Observer = root.MutationObserver;
    if (!doc || !doc.documentElement || typeof Observer !== 'function') return;
    try {
      job.observer = new Observer(function () {
        if (active(job) && job.nodes.some(function (node) { return !isAttached(node); })) {
          cancel(job.scope, 'detached');
        }
      });
      job.observer.observe(doc.documentElement, { childList: true, subtree: true });
    } catch (error) { job.observer = null; }
  }

  function run(options) {
    options = options || {};
    var scope = String(options.scope || options.key || 'default');
    cancel(scope, 'replaced');
    var resolveFinished;
    var finished = new Promise(function (resolve) { resolveFinished = resolve; });
    var job = {
      scope: scope,
      key: options.key,
      settle: options.settle,
      resolve: resolveFinished,
      finished: finished,
      nodes: [],
      watchdog: null,
      observer: null,
      cleanups: [],
      done: false
    };
    var controller = {
      cancel: function (reason) { return complete(job, 'cancelled', reason || 'cancelled', true); },
      finished: finished
    };
    jobs[scope] = job;

    if (job.key === 'stage' || job.key === 'detail') {
      Object.keys(jobs).forEach(function (otherScope) {
        var other = jobs[otherScope];
        if (other !== job && other.key === 'screens') cancel(otherScope, 'superseded');
      });
    }

    try {
      if (typeof options.commit === 'function') options.commit();
    } catch (error) {
      complete(job, 'failed', 'commit', false);
      return controller;
    }

    job.nodes = asNodes(options.nodes);
    if (!enabled(options.key)) {
      complete(job, 'skipped', 'disabled', true);
      return controller;
    }
    if (root.document && root.document.hidden) {
      complete(job, 'skipped', 'hidden', true);
      return controller;
    }
    if (!job.nodes.length) {
      complete(job, 'skipped', 'no-nodes', true);
      return controller;
    }
    if (job.nodes.some(function (node) { return !isAttached(node); })) {
      complete(job, 'skipped', 'detached', true);
      return controller;
    }
    var time = duration(options.key, options.variant || options.direction);
    if (!time || typeof options.animate !== 'function') {
      complete(job, 'skipped', !time ? 'zero-duration' : 'no-engine', true);
      return controller;
    }

    Object.keys(jobs).forEach(function (otherScope) {
      var other = jobs[otherScope];
      if (other !== job && overlaps(job.nodes, other.nodes)) cancel(otherScope, 'node-owned');
    });
    watchDetach(job);

    var context = {
      scope: scope,
      key: options.key,
      nodes: job.nodes.slice(),
      duration: time,
      delay: delay(options.key),
      done: function () { complete(job, 'done', 'complete', true); },
      isCurrent: function () { return active(job); },
      addCleanup: function (fn) { if (typeof fn === 'function') job.cleanups.push(fn); }
    };
    job.watchdog = root.setTimeout(function () { complete(job, 'done', 'timeout', true); }, time + 180);
    var returned;
    try {
      returned = options.animate(context);
    } catch (error) {
      if (active(job)) complete(job, 'skipped', 'animation-error', true);
      return controller;
    }
    if (typeof returned === 'function') {
      if (active(job)) job.cleanups.push(returned);
      else safeCall(returned);
    } else if (returned && typeof returned.cancel === 'function') {
      var cancelReturned = function () { returned.cancel(); };
      if (active(job)) job.cleanups.push(cancelReturned);
      else safeCall(cancelReturned);
    }
    if (returned && returned.finished && typeof returned.finished.then === 'function') {
      returned.finished.then(context.done, function () {
        if (active(job)) complete(job, 'skipped', 'animation-error', true);
      });
    }
    var nodesNow = asNodes(options.nodes);
    if (active(job) && nodesNow.some(function (node) { return !isAttached(node); })) {
      cancel(scope, 'detached');
    }
    return controller;
  }

  function styleValue(node, property) {
    try {
      if (node.style && typeof node.style.getPropertyValue === 'function') return node.style.getPropertyValue(property);
      return node.style && node.style[property] || '';
    } catch (error) { return ''; }
  }

  function stylePriority(node, property) {
    try { return node.style && node.style.getPropertyPriority ? node.style.getPropertyPriority(property) : ''; }
    catch (error) { return ''; }
  }

  function writeStyle(node, property, value) {
    try {
      if (node.style && typeof node.style.setProperty === 'function') node.style.setProperty(property, value);
      else if (node.style) node.style[property] = value;
    } catch (error) {}
  }

  function writeOwnedStyle(node, property, value) {
    writeStyle(node, property, value);
    return styleValue(node, property);
  }

  function restoreStyle(node, property, original, priority, ownedValue) {
    if (styleValue(node, property) !== ownedValue || stylePriority(node, property)) return;
    try {
      if (!node.style) return;
      if (original) {
        if (typeof node.style.setProperty === 'function') node.style.setProperty(property, original, priority || '');
        else node.style[property] = original;
      } else if (typeof node.style.removeProperty === 'function') node.style.removeProperty(property);
      else node.style[property] = '';
    } catch (error) {}
  }

  function appearanceRows(rows) {
    var output = [];
    asNodes(rows).forEach(function (node) {
      if (!node || typeof node.getAttribute !== 'function') return;
      var id = node.getAttribute('data-flip-id');
      if (!id || output.some(function (entry) { return entry.id === id; })) return;
      var rect;
      try { rect = node.getBoundingClientRect(); } catch (error) { return; }
      if (!rect) return;
      output.push({ id: String(id), node: node, rect: rect });
    });
    return output;
  }

  function flip(options) {
    options = options || {};
    var beforeById = Object.create(null);
    var frame = null;
    var timer = null;
    var changes = [];

    return run({
      scope: options.scope || 'flip',
      key: 'reorder',
      nodes: function () { return typeof options.resolveRows === 'function' ? options.resolveRows() : options.rows; },
      commit: function () {
        if (enabled('reorder') && !(root.document && root.document.hidden)) {
          appearanceRows(options.rows).forEach(function (entry) { beforeById[entry.id] = entry.rect; });
        }
        if (typeof options.commit === 'function') options.commit();
      },
      settle: options.settle,
      animate: function (context) {
        var after = appearanceRows(typeof options.resolveRows === 'function' ? options.resolveRows() : options.rows);
        after.forEach(function (entry) {
          var start = beforeById[entry.id];
          if (!start) return;
          var dx = start.left - entry.rect.left;
          var dy = start.top - entry.rect.top;
          if (!isFinite(dx) || !isFinite(dy) || (Math.abs(dx) < 0.5 && Math.abs(dy) < 0.5)) return;
          var baseTransform = styleValue(entry.node, 'transform');
          var baseTransition = styleValue(entry.node, 'transition');
          var transform = 'translate(' + dx + 'px, ' + dy + 'px)';
          if (baseTransform && baseTransform !== 'none') transform += ' ' + baseTransform;
          changes.push({
            node: entry.node,
            transform: baseTransform,
            transformPriority: stylePriority(entry.node, 'transform'),
            transition: baseTransition,
            transitionPriority: stylePriority(entry.node, 'transition'),
            inverseTransform: transform,
            activeTransition: 'transform ' + context.duration + 'ms cubic-bezier(0.4, 0, 0.6, 1)'
          });
        });
        if (!changes.length) {
          context.done();
          return function () {};
        }
        changes.forEach(function (change) {
          change.ownedTransition = writeOwnedStyle(change.node, 'transition', 'none');
          change.ownedTransform = writeOwnedStyle(change.node, 'transform', change.inverseTransform);
        });
        try { void changes[0].node.offsetWidth; } catch (error) {}
        function begin() {
          frame = null;
          if (!context.isCurrent()) return;
          changes.forEach(function (change) {
            change.ownedTransition = writeOwnedStyle(change.node, 'transition', change.activeTransition);
            change.ownedTransform = writeOwnedStyle(change.node, 'transform', change.transform);
          });
          timer = root.setTimeout(context.done, context.duration + 60);
        }
        if (typeof root.requestAnimationFrame === 'function') frame = root.requestAnimationFrame(begin);
        else frame = root.setTimeout(begin, 16);
        return function () {
          if (frame !== null) {
            if (typeof root.cancelAnimationFrame === 'function') root.cancelAnimationFrame(frame);
            else root.clearTimeout(frame);
            frame = null;
          }
          if (timer !== null) { root.clearTimeout(timer); timer = null; }
          changes.forEach(function (change) {
            restoreStyle(change.node, 'transform', change.transform, change.transformPriority, change.ownedTransform);
            restoreStyle(change.node, 'transition', change.transition, change.transitionPriority, change.ownedTransition);
          });
        };
      }
    });
  }

  function onVisibility() {
    if (root.document && (root.document.hidden || root.document.visibilityState === 'hidden')) cancelAll('hidden');
  }

  function onOrientation() { cancelAll('orientation'); }
  function onPageHide() { cancelAll('unmount'); }

  function onMediaChange(event) {
    var reduced = event && typeof event.matches === 'boolean' ? !!event.matches : currentSystemPreference();
    if (reduced === systemReduced) return;
    readPreferenceState(lastPreferences, reduced);
  }

  function bindSystemQuery() {
    if (typeof root.matchMedia !== 'function') return;
    try {
      mediaQuery = root.matchMedia('(prefers-reduced-motion: reduce)');
      systemReduced = !!mediaQuery.matches;
      mediaListener = onMediaChange;
      if (mediaQuery.addEventListener) mediaQuery.addEventListener('change', mediaListener);
      else if (mediaQuery.addListener) mediaQuery.addListener(mediaListener);
    } catch (error) { mediaQuery = null; }
  }

  function refresh(source, systemOverride) {
    if (disposed) return false;
    setPreferenceSource(source);
    readPreferenceState(source, systemOverride);
    return true;
  }

  function dispose() {
    cancelAll('disposed');
    if (unsubscribePreferences) {
      try { unsubscribePreferences(); } catch (error) {}
      unsubscribePreferences = null;
    }
    preferenceSource = null;
    if (mediaQuery && mediaListener) {
      if (mediaQuery.removeEventListener) mediaQuery.removeEventListener('change', mediaListener);
      else if (mediaQuery.removeListener) mediaQuery.removeListener(mediaListener);
    }
    if (root.document && root.document.removeEventListener) root.document.removeEventListener('visibilitychange', onVisibility);
    if (root.removeEventListener) {
      root.removeEventListener('orientationchange', onOrientation);
      root.removeEventListener('pagehide', onPageHide);
    }
    disposed = true;
  }

  bindSystemQuery();
  if (root.document && root.document.addEventListener) root.document.addEventListener('visibilitychange', onVisibility);
  if (root.addEventListener) {
    root.addEventListener('orientationchange', onOrientation);
    root.addEventListener('pagehide', onPageHide);
  }

  root.SetlistMotion = {
    categories: KEYS.slice(),
    enabled: enabled,
    duration: duration,
    delay: delay,
    run: run,
    cancel: cancel,
    cancelAll: cancelAll,
    refresh: refresh,
    flip: flip,
    dispose: dispose
  };
})(window);
