(function (root) {
  'use strict';

  var enabled = true;
  var pending = false;
  var lastDialAt = -Infinity;
  var lastDialValue = null;
  var injectedAdapter = null;
  var preferenceSource = null;
  var unsubscribePreferences = null;
  var registeredCapacitorPlugin = null;

  function currentPreferences(source) {
    if (!source) return null;
    try {
      if (typeof source.get === 'function') return source.get();
      if (source.value && typeof source.value === 'object') return source.value;
      return source;
    } catch (error) { return null; }
  }

  function applyPreferences(value) {
    var next = currentPreferences(value);
    if (next && typeof next.haptics === 'boolean') enabled = next.haptics;
  }

  function bindPreferences(source) {
    if (source === preferenceSource) return;
    if (unsubscribePreferences) {
      try { unsubscribePreferences(); } catch (error) {}
      unsubscribePreferences = null;
    }
    preferenceSource = source && typeof source.get === 'function' ? source : null;
    if (preferenceSource && typeof preferenceSource.subscribe === 'function') {
      try {
        unsubscribePreferences = preferenceSource.subscribe(function (value) {
          applyPreferences(value || preferenceSource);
        });
      } catch (error) { unsubscribePreferences = null; }
    }
  }

  function isVisible() {
    var doc = root.document;
    return !doc || (!doc.hidden && doc.visibilityState !== 'hidden');
  }

  function monotonicNow() {
    try {
      if (root.performance && typeof root.performance.now === 'function') return root.performance.now();
    } catch (error) {}
    return Date.now();
  }

  function nativePlugin() {
    try {
      var capacitor = root.Capacitor;
      if (!capacitor) return null;
      if (capacitor.Plugins && capacitor.Plugins.Haptics) return capacitor.Plugins.Haptics;
      if (typeof capacitor.isPluginAvailable !== 'function' || !capacitor.isPluginAvailable('Haptics')) return null;
      if (registeredCapacitorPlugin) return registeredCapacitorPlugin;
      if (typeof capacitor.registerPlugin === 'function') {
        registeredCapacitorPlugin = capacitor.registerPlugin('Haptics');
        return registeredCapacitorPlugin;
      }
      return null;
    } catch (error) { return null; }
  }

  function pluginCall(plugin, kind) {
    if (kind === 'selection' && typeof plugin.selectionChanged === 'function') {
      return plugin.selectionChanged();
    }
    if (kind === 'success' && typeof plugin.notification === 'function') {
      return plugin.notification({ type: 'SUCCESS' });
    }
    if (typeof plugin.impact === 'function') return plugin.impact({ style: 'LIGHT' });
    return null;
  }

  function adapterCall(adapter, kind, value) {
    if (kind === 'selection' && typeof adapter.selectionChanged === 'function') return adapter.selectionChanged(value);
    if (kind === 'success' && typeof adapter.notificationSuccess === 'function') return adapter.notificationSuccess(value);
    if (typeof adapter.impact === 'function') return adapter.impact('LIGHT', kind, value);
    return null;
  }

  function vibrateFallback() {
    try {
      if (root.navigator && typeof root.navigator.vibrate === 'function') {
        return root.navigator.vibrate(8) !== false;
      }
    } catch (error) {}
    return false;
  }

  function dispatch(kind, value) {
    if (injectedAdapter) return adapterCall(injectedAdapter, kind, value);
    var plugin = nativePlugin();
    if (plugin) {
      var response = pluginCall(plugin, kind);
      return response === null ? false : response;
    }
    return vibrateFallback();
  }

  function emit(kind, value) {
    if (kind === 'beat' || ['tap', 'dial', 'selection', 'success', 'reorder'].indexOf(kind) < 0) {
      return Promise.resolve(false);
    }
    if (!enabled || !isVisible() || pending) return Promise.resolve(false);
    if (kind === 'dial') {
      if (typeof value !== 'number' || !isFinite(value) || Math.floor(value) !== value) return Promise.resolve(false);
      var now = monotonicNow();
      if (now < lastDialAt) now = lastDialAt;
      if (value === lastDialValue || now - lastDialAt < 80) return Promise.resolve(false);
      lastDialAt = now;
      lastDialValue = value;
    }

    pending = true;
    var result;
    try { result = dispatch(kind, value); }
    catch (error) {
      pending = false;
      return Promise.resolve(false);
    }
    if (result && typeof result.then === 'function') {
      return Promise.resolve(result).then(function (valueResult) {
        pending = false;
        return valueResult !== false;
      }, function () {
        pending = false;
        return false;
      });
    }
    pending = false;
    return Promise.resolve(result !== false && result !== null);
  }

  function refresh(source) {
    bindPreferences(source);
    applyPreferences(source);
    return true;
  }

  function setAdapter(adapter) {
    injectedAdapter = adapter && typeof adapter === 'object' ? adapter : null;
  }

  function dispose() {
    if (unsubscribePreferences) {
      try { unsubscribePreferences(); } catch (error) {}
      unsubscribePreferences = null;
    }
    preferenceSource = null;
    injectedAdapter = null;
    registeredCapacitorPlugin = null;
    pending = false;
  }

  root.SetlistFeedback = {
    emit: emit,
    refresh: refresh,
    setAdapter: setAdapter,
    dispose: dispose
  };
})(window);
