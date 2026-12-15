(function (window) {
  'use strict';

  var roots = ['metro', 'library', 'playlists'];
  function validHistory(entry) {
    if (!entry || typeof entry.studioRoute !== 'string' || !/^setlist-navigation:\d+$/.test(entry.studioRoute) ||
        !Number.isSafeInteger(entry.depth) || entry.depth < 0 || !entry.route) return false;
    var saved = entry.route;
    return Array.isArray(saved.visits) && saved.visits.length > 0 &&
      saved.visits.every(function (tab) { return roots.indexOf(tab) >= 0; }) &&
      (saved.playlist === null || typeof saved.playlist === 'string') &&
      Array.isArray(saved.secondary) && saved.secondary.every(function (item) {
        return item && item.id === null && item.secondary === true &&
          (roots.indexOf(item.tab) >= 0 || item.tab === 'detect');
      });
  }
  function model(home) {
    var visits = [home], details = Object.create(null), secondary = [];
    function rootEntry(tab) { return { tab: tab, id: details[tab] || null }; }
    function current() { return secondary[secondary.length - 1] || rootEntry(visits[visits.length - 1]); }
    return {
      current: current,
      tab: function (tab) {
        if (roots.indexOf(tab) < 0 || (!secondary.length && current().tab === tab)) return;
        secondary = [];
        if (tab === home) visits = [home];
        else visits = visits.filter(function (item) { return item !== tab; }).concat(tab);
      },
      detail: function (id) { if (current().tab === 'playlists') details.playlists = id; },
      secondary: function (tab) {
        if (current().tab !== tab) secondary.push({ tab: tab, id: null, secondary: true });
      },
      prune: function (exists) { if (details.playlists && !exists(details.playlists)) details.playlists = null; },
      back: function () {
        if (secondary.length) secondary.pop();
        else if (current().id) details[current().tab] = null;
        else if (visits.length > 1) visits.pop();
        else return false;
        return true;
      },
      depth: function () {
        return visits.length - 1 + secondary.length + Number(!!details.playlists && visits.indexOf('playlists') >= 0);
      },
      save: function () {
        return { visits: visits.slice(), playlist: details.playlists || null, secondary: secondary.slice() };
      },
      restore: function (saved) {
        visits = saved.visits.slice(); details.playlists = saved.playlist; secondary = saved.secondary.slice();
      }
    };
  }

  function create(options) {
    var route = model(options.home), history = window.history;
    var saved = !options.android && validHistory(history.state) &&
      history.state.route.visits[0] === options.home ? history.state : null;
    var marker = saved ? saved.studioRoute : 'setlist-navigation:' + Date.now();
    var scrollMode, depth = saved ? saved.depth : 0, pending = false, disposed = false, consuming = false;
    var contexts = Object.create(null), app = options.android, nativeListener;
    var scroller = options.scroller, document = window.document, gesture = false, observer;
    if (saved) {
      var restored = saved.route;
      if (restored.visits.indexOf('playlists') < 0) restored = Object.assign({}, restored, { playlist: null });
      route.restore(restored);
      route.prune(options.exists);
    }
    var current = route.current();
    function key(entry) { return JSON.stringify([entry.tab, entry.id, !!entry.secondary]); }
    function activeIn(view, node) { return node && view.contains(node) && !node.closest('[hidden],.hidden'); }
    function logical(node) {
      if (node.id) return ['id', node.id];
      return ['action', node.getAttribute('data-action'), node.getAttribute('data-id'), node.getAttribute('data-index')];
    }
    function resolve(view, identity) {
      if (!identity) return null;
      if (identity[0] === 'id') return document.getElementById(identity[1]);
      var candidates = view.querySelectorAll('[data-action]');
      for (var i = 0; i < candidates.length; i++) {
        if (JSON.stringify(logical(candidates[i])) === JSON.stringify(identity)) return candidates[i];
      }
      return null;
    }
    function capture(entry, trigger) {
      var view = options.view(entry), focus = trigger || document.activeElement, top = scroller.scrollTop;
      var rows = view.querySelectorAll('.list button[data-action][data-id], .list button[data-action][data-index]');
      var bounds = scroller.getBoundingClientRect(), anchor;
      for (var i = 0; i < rows.length; i++) {
        var box = rows[i].getBoundingClientRect();
        if (box.height && box.bottom > bounds.top && box.top < bounds.bottom) {
          anchor = { key: logical(rows[i]), offset: box.top - bounds.top };
          break;
        }
      }
      var focusBounds = activeIn(view, focus) && focus.getBoundingClientRect();
      var visibleFocus = focusBounds && focusBounds.bottom > bounds.top && focusBounds.top < bounds.bottom;
      contexts[key(entry)] = { focus: visibleFocus ? logical(focus) : null, anchor: anchor, top: top };
    }
    function focus(node, reveal) {
      if (!node) return;
      var top = scroller.scrollTop;
      node.focus({ preventScroll: true });
      scroller.scrollTop = top;
      if (reveal && scroller.contains(node)) {
        var box = node.getBoundingClientRect(), bounds = scroller.getBoundingClientRect();
        if (box.top < bounds.top) scroller.scrollTop += box.top - bounds.top;
        else if (box.bottom > bounds.bottom) scroller.scrollTop += box.bottom - bounds.bottom;
      }
    }
    function visibleControl(view) {
      var bounds = scroller.getBoundingClientRect();
      var buttons = view.querySelectorAll('.list button:not(:disabled)');
      for (var i = 0; i < buttons.length; i++) {
        var rect = buttons[i].getBoundingClientRect();
        if (rect.height && rect.top >= bounds.top && rect.bottom <= bounds.bottom) return buttons[i];
      }
      return null;
    }
    function render(target, first, trigger) {
      var next = route.current(), previous = current;
      if (!first && key(next) === key(previous)) return;
      if (!first) {
        if (options.cancelGesture()) gesture = false;
        capture(previous, trigger);
      }
      current = next;
      options.render(next, first ? null : previous);
      var view = options.view(next), context = contexts[key(next)];
      var anchor = context && context.anchor && resolve(view, context.anchor.key);
      scroller.scrollTop = context ? context.top : 0;
      if (activeIn(view, anchor)) {
        scroller.scrollTop += anchor.getBoundingClientRect().top - scroller.getBoundingClientRect().top - context.anchor.offset;
      }
      var remembered = context && resolve(view, context.focus);
      if (!first) {
        var control = activeIn(view, remembered) && !remembered.disabled ? remembered : null;
        var anchorControl = context && context.top && !target && !control ? visibleControl(view) : null;
        focus(target || control || anchorControl || options.heading(next), !anchorControl);
      }
      options.animate(next, first ? null : previous);
    }
    function record() { return { studioRoute: marker, depth: depth, route: route.save() }; }
    function updateHistory() {
      if (app || pending || disposed || consuming) return;
      var desired = route.depth() + Number(options.modalOpen()) + Number(gesture);
      if (desired < depth) {
        pending = true;
        history.go(desired - depth);
      } else if (desired > depth) {
        // Reopening a remembered detail can expose both its root and its detail.
        var entries = [], cursor = model(options.home);
        cursor.restore(route.save());
        for (var index = desired; index > depth; index--) {
          entries.unshift({ studioRoute: marker, depth: index, route: cursor.save() });
          if (index <= route.depth()) cursor.back();
        }
        entries.forEach(function (entry) { history.pushState(entry, ''); });
        depth = desired;
      } else if (!history.state || JSON.stringify(history.state.route) !== JSON.stringify(route.save())) {
        history.replaceState(record(), '');
      }
    }
    function apply(change, target, trigger) {
      change();
      route.prune(options.exists);
      render(target, false, trigger);
      updateHistory();
    }
    function consume() {
      if (options.cancelGesture()) { gesture = false; return true; }
      if (options.modalOpen()) {
        consuming = true;
        try { options.closeModal(); } finally { consuming = false; }
        return true;
      }
      if (!route.back()) return false;
      route.prune(options.exists);
      render();
      return true;
    }
    function back() {
      var consumed = consume();
      if (consumed) updateHistory();
      return consumed;
    }
    function pop(event) {
      var next = event.state;
      if (!validHistory(next) || next.studioRoute !== marker) return;
      var previousDepth = depth;
      depth = next.depth;
      if (pending) pending = false;
      else if (depth < previousDepth) {
        for (var i = depth; i < previousDepth; i++) if (!consume()) break;
      } else if (depth > previousDepth) {
        route.restore(next.route);
        route.prune(options.exists);
        render();
      }
      updateHistory();
    }
    function escape(event) {
      if (!event.defaultPrevented && !event.isComposing && event.key === 'Escape' && back()) event.preventDefault();
    }
    function deviceBack() {
      if (!back() && typeof app.minimizeApp === 'function') {
        try { Promise.resolve(app.minimizeApp()).catch(function () {}); } catch (error) {}
      }
    }
    function remove(handle) { if (handle && handle.remove) Promise.resolve(handle.remove()).catch(function () {}); }

    render(null, true);
    document.addEventListener('keydown', escape);
    if (app) {
      try {
        Promise.resolve(app.addListener('backButton', deviceBack)).then(function (handle) {
          if (disposed) remove(handle);
          else nativeListener = handle;
        }, function () {});
      } catch (error) {}
    } else {
      scrollMode = history.scrollRestoration;
      if (scrollMode) history.scrollRestoration = 'manual';
      history.replaceState(record(), '');
      window.addEventListener('popstate', pop);
      observer = new window.MutationObserver(function () {
        var dragging = scroller.classList.contains('pl-drag-scroll') || scroller.classList.contains('tempo-gesture');
        if (dragging !== gesture) { gesture = dragging; updateHistory(); }
      });
      observer.observe(scroller, { attributes: true, attributeFilter: ['class'] });
      updateHistory();
    }
    return {
      current: function () { return current; },
      tab: function (tab) { apply(function () { route.tab(tab); }); },
      detail: function (id, trigger) { apply(function () { route.detail(id); }, null, trigger); },
      secondary: function (tab, target, trigger) { apply(function () { route.secondary(tab); }, target, trigger); },
      back: back,
      prune: function () {
        apply(function () {});
        Object.keys(contexts).forEach(function (identity) {
          var id = JSON.parse(identity)[1];
          if (id && !options.exists(id)) delete contexts[identity];
        });
      },
      focus: focus,
      modalChanged: updateHistory,
      dispose: function () {
        disposed = true;
        if (observer) observer.disconnect();
        document.removeEventListener('keydown', escape);
        window.removeEventListener('popstate', pop);
        if (scrollMode) history.scrollRestoration = scrollMode;
        remove(nativeListener);
      }
    };
  }

  window.SetlistNavigation = { model: model, create: create };
})(window);
