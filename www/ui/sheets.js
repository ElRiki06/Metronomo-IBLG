(function (root) {
  'use strict';

  function create(options) {
    options = options || {};
    var document = options.document || root.document;
    var modal = options.modal || (document && document.getElementById('modal'));
    var panel = options.panel || (document && document.getElementById('modal-card'));
    var app = options.app || (document && document.getElementById('app'));
    var scroller = options.scroller || (document && document.getElementById('main'));
    var motion = options.motion || root.SetlistMotion;
    var current = null, serial = 0, savedScroll = 0, savedTrigger = null;
    var fallbackInstalled = false, nativeTabInstalled = false, resizeInstalled = false, restoreIsolation = null;
    var previousBodyOverflow = null, activeDrag = null;

    function navigation() {
      try { return typeof options.navigation === 'function' ? options.navigation() : options.navigation; }
      catch (error) { return null; }
    }

    function notifyNavigation() {
      var nav = navigation();
      if (nav && typeof nav.modalChanged === 'function') {
        try { nav.modalChanged(); } catch (error) {}
      }
    }

    function attached(node) {
      if (!node) return false;
      try {
        return document && document.documentElement && document.documentElement.contains(node);
      } catch (error) { return !!node.isConnected; }
    }

    function resolveTrigger(key, fallback) {
      var node = null;
      if (key !== undefined && key !== null && typeof options.resolveTrigger === 'function') {
        try { node = options.resolveTrigger(key); } catch (error) { node = null; }
      }
      return attached(node) ? node : (attached(fallback) ? fallback : null);
    }

    function focus(node) {
      if (!node || typeof node.focus !== 'function') return false;
      try { node.focus({ preventScroll: true }); }
      catch (error) { try { node.focus(); } catch (ignored) { return false; } }
      return true;
    }

    function candidates() {
      if (!panel || typeof panel.querySelectorAll !== 'function') return [];
      var nodes = [];
      var selectors = [
        'button:enabled:not([hidden]), input:enabled:not([hidden]), select:enabled:not([hidden]), textarea:enabled:not([hidden])',
        'a[href]:not([tabindex="-1"]), [tabindex]:not([tabindex="-1"])'
      ];
      selectors.forEach(function (selector) {
        var found = [];
        try { found = panel.querySelectorAll(selector); } catch (error) {}
        for (var i = 0; i < found.length; i++) {
          var node = found[i], hidden = false, parent = node;
          while (parent && parent !== panel) {
            if (parent.hidden || (parent.classList && parent.classList.contains('hidden')) ||
                (parent.getAttribute && parent.getAttribute('aria-hidden') === 'true')) { hidden = true; break; }
            parent = parent.parentNode;
          }
          if (hidden || node.disabled || (node.getAttribute && node.getAttribute('aria-disabled') === 'true')) continue;
          try { if (node.getClientRects && !node.getClientRects().length) continue; } catch (error) {}
          if (nodes.indexOf(node) < 0) nodes.push(node);
        }
      });
      return nodes;
    }

    function focusInitial(record) {
      var target = null;
      if (record.descriptor.focusSelector && panel && panel.querySelector) {
        try { target = panel.querySelector(record.descriptor.focusSelector); } catch (error) { target = null; }
      }
      if (!target && typeof options.initialFocus === 'function') {
        try { target = options.initialFocus(record.descriptor, panel); } catch (error) { target = null; }
      }
      if (!target && panel && panel.querySelector) {
        try { target = panel.querySelector('#modal-title'); } catch (error) { target = null; }
      }
      if (!target) target = candidates()[0];
      focus(target || panel);
    }

    function setFallbackIsolation() {
      if (!app) return;
      var hadInert = app.hasAttribute && app.hasAttribute('inert');
      var oldInert = app.getAttribute && app.getAttribute('inert');
      var oldHidden = app.getAttribute && app.getAttribute('aria-hidden');
      var body = document && document.body;
      previousBodyOverflow = body && body.style ? body.style.overflow : null;
      if (app.setAttribute) app.setAttribute('inert', '');
      if (app.setAttribute) app.setAttribute('aria-hidden', 'true');
      if (body && body.style) body.style.overflow = 'hidden';
      restoreIsolation = function () {
        if (app.removeAttribute && !hadInert) app.removeAttribute('inert');
        else if (app.setAttribute && hadInert) app.setAttribute('inert', oldInert === null ? '' : oldInert);
        if (app.removeAttribute && oldHidden === null) app.removeAttribute('aria-hidden');
        else if (app.setAttribute && oldHidden !== null) app.setAttribute('aria-hidden', oldHidden);
        if (body && body.style && previousBodyOverflow !== null) body.style.overflow = previousBodyOverflow;
        restoreIsolation = null;
      };
    }

    function releaseFallbackIsolation() {
      if (!restoreIsolation) return;
      try { restoreIsolation(); } catch (error) { restoreIsolation = null; }
    }

    function markFallbackOpen(record) {
      modal.classList.add('fallback-open');
      if (modal.setAttribute) {
        modal.setAttribute('role', 'dialog');
        modal.setAttribute('aria-modal', 'true');
        if (record.descriptor.title) modal.setAttribute('aria-labelledby', 'modal-title');
        if (record.descriptor.descriptionId) modal.setAttribute('aria-describedby', record.descriptor.descriptionId);
      }
      focusInitial(record);
      setFallbackIsolation();
      installFallbackHandlers();
    }

    function setViewport() {
      if (!current || !modal || !modal.style) return;
      var viewport = root.visualViewport;
      var innerHeight = root.innerHeight || 0;
      var viewportHeight = viewport && viewport.scale === 1 && viewport.height > 0 ? viewport.height : 0;
      var keyboardViewport = viewportHeight && innerHeight && viewportHeight < innerHeight;
      var top = keyboardViewport ? Math.max(0, viewport.offsetTop || 0) : 0;
      var height = keyboardViewport ? viewportHeight : innerHeight || viewportHeight;
      if (keyboardViewport && height > 0) {
        modal.style.top = top + 'px';
        modal.style.height = Math.max(1, height) + 'px';
        modal.style.bottom = 'auto';
      } else {
        modal.style.top = '';
        modal.style.height = '';
        modal.style.bottom = '';
      }
      var content = options.content || (document && typeof document.getElementById === 'function' && document.getElementById('modal-content'));
      var active = document && document.activeElement;
      if (content && active && content.contains && content.contains(active) && active.getBoundingClientRect) {
        var field = active.getBoundingClientRect(), bounds = content.getBoundingClientRect();
        if (field.bottom > bounds.bottom) content.scrollTop += field.bottom - bounds.bottom;
        else if (field.top < bounds.top) content.scrollTop -= bounds.top - field.top;
      }
    }

    function installResize() {
      if (resizeInstalled) return;
      resizeInstalled = true;
      root.addEventListener('resize', setViewport);
      root.addEventListener('orientationchange', onOrientationChange);
      if (root.visualViewport && root.visualViewport.addEventListener) {
        root.visualViewport.addEventListener('resize', setViewport);
        root.visualViewport.addEventListener('scroll', setViewport);
      }
    }

    function onOrientationChange() {
      cancelDrag();
      setViewport();
    }

    function removeResize() {
      if (!resizeInstalled) return;
      resizeInstalled = false;
      root.removeEventListener('resize', setViewport);
      root.removeEventListener('orientationchange', onOrientationChange);
      if (root.visualViewport && root.visualViewport.removeEventListener) {
        root.visualViewport.removeEventListener('resize', setViewport);
        root.visualViewport.removeEventListener('scroll', setViewport);
      }
      if (modal && modal.style) {
        modal.style.top = '';
        modal.style.height = '';
        modal.style.bottom = '';
      }
    }

    function currentRecord() { return current; }

    function syncLevelControl() {
      if (!panel || !panel.querySelector) return;
      var control = panel.querySelector('[data-sheet-toggle]');
      if (!control) return;
      var expanded = panel.getAttribute('data-sheet-level') === 'expanded';
      control.setAttribute('aria-pressed', expanded ? 'true' : 'false');
      control.setAttribute('aria-label', expanded ? 'Contraer hoja' : 'Expandir hoja');
      control.textContent = expanded ? 'Contraer' : 'Expandir';
    }

    function setSheetLevel(level, fromDrag) {
      if (!current || !panel) return;
      var record = current, expanded = level === 'expanded';
      if ((panel.getAttribute('data-sheet-level') === 'expanded') === expanded) {
        snapBack(fromDrag);
        return;
      }
      var startTop = panel.getBoundingClientRect().top;
      function settle() {
        if (current !== record) return;
        panel.style.transition = '';
        panel.style.transform = '';
        syncLevelControl();
      }
      var descriptor = {
        key: 'sheets', scope: 'sheet', variant: expanded ? 'open' : 'close', nodes: [panel],
        commit: function () {
          if (current !== record) return;
          panel.style.transform = '';
          panel.setAttribute('data-sheet-level', expanded ? 'expanded' : 'compact');
          syncLevelControl();
        },
        animate: function (context) {
          var frame = null, finished = false;
          var offset = startTop - panel.getBoundingClientRect().top;
          if (!offset) { context.done(); return; }
          panel.style.transition = 'none';
          panel.style.transform = 'translateY(' + offset + 'px)';
          function cleanup() {
            if (frame !== null) (root.cancelAnimationFrame || root.clearTimeout)(frame);
            panel.removeEventListener('transitionend', onEnd);
            panel.style.transition = '';
            panel.style.transform = '';
          }
          function onEnd(event) {
            if (event.target !== panel || event.propertyName !== 'transform' || finished) return;
            finished = true;
            context.done();
          }
          frame = (root.requestAnimationFrame || function (callback) { return root.setTimeout(callback, 0); })(function () {
            if (current !== record) return;
            panel.style.transition = 'transform ' + context.duration + 'ms cubic-bezier(.2,.75,.2,1)';
            panel.style.transform = 'translateY(0)';
          });
          panel.addEventListener('transitionend', onEnd);
          return cleanup;
        },
        settle: settle
      };
      if (motion && typeof motion.run === 'function') motion.run(descriptor);
      else { descriptor.commit(); settle(); }
    }

    function snapBack(animate) {
      if (!animate || !current || !panel || !panel.style.transform || !motion || typeof motion.run !== 'function') {
        if (panel) { panel.style.transition = ''; panel.style.transform = ''; }
        return;
      }
      var record = current;
      motion.run({
        key: 'sheets', scope: 'sheet', variant: 'close', nodes: [panel], commit: function () {},
        animate: function (context) {
          var frame = null, finished = false;
          function onEnd(event) {
            if (event.target !== panel || event.propertyName !== 'transform' || finished) return;
            finished = true;
            context.done();
          }
          panel.addEventListener('transitionend', onEnd);
          frame = (root.requestAnimationFrame || function (callback) { return root.setTimeout(callback, 0); })(function () {
            if (current !== record) return;
            panel.style.transition = 'transform ' + context.duration + 'ms cubic-bezier(.2,.75,.2,1)';
            panel.style.transform = 'translateY(0)';
          });
          return function () {
            if (frame !== null) (root.cancelAnimationFrame || root.clearTimeout)(frame);
            panel.removeEventListener('transitionend', onEnd);
            panel.style.transition = '';
            panel.style.transform = '';
          };
        },
        settle: function () {
          if (current === record) { panel.style.transition = ''; panel.style.transform = ''; }
        }
      });
    }

    function onLevelControl(event) {
      var node = event && event.target;
      while (node && node !== panel && !(node.hasAttribute && node.hasAttribute('data-sheet-toggle'))) node = node.parentNode;
      if (!current || !node || node === panel || current.descriptor.kind === 'menu' || current.descriptor.kind === 'confirm') return;
      var expanded = panel.getAttribute('data-sheet-level') !== 'expanded';
      setSheetLevel(expanded ? 'expanded' : 'compact', false);
    }

    function onFallbackKeydown(event) {
      if (!current || !event) return;
      if (event.key === 'Escape' && !event.defaultPrevented && !event.isComposing) {
        var nav = navigation();
        if (nav && typeof nav.back === 'function' && nav.back()) event.preventDefault();
        else if (current) { event.preventDefault(); current.controller.dismiss('escape'); }
        return;
      }
      if (event.key !== 'Tab') return;
      var items = candidates();
      if (!items.length) { event.preventDefault(); focus(panel); return; }
      var first = items[0], last = items[items.length - 1], active = document.activeElement;
      if (event.shiftKey && (active === first || active === panel)) {
        event.preventDefault(); focus(last);
      } else if (!event.shiftKey && active === last) {
        event.preventDefault(); focus(first);
      }
    }

    function onNativeTab(event) {
      if (!current || !current.native || !event || event.key !== 'Tab') return;
      var items = candidates();
      if (!items.length) { event.preventDefault(); focus(panel); return; }
      var first = items[0], last = items[items.length - 1], active = document.activeElement;
      if (event.shiftKey && (active === first || active === panel || (active && active.id === 'modal-title'))) {
        event.preventDefault(); focus(last);
      } else if (!event.shiftKey && active === last) {
        event.preventDefault(); focus(first);
      }
    }

    function installNativeTab() {
      if (nativeTabInstalled) return;
      nativeTabInstalled = true;
      document.addEventListener('keydown', onNativeTab);
    }

    function removeNativeTab() {
      if (!nativeTabInstalled) return;
      nativeTabInstalled = false;
      document.removeEventListener('keydown', onNativeTab);
    }

    function onFallbackFocus(event) {
      if (!current || !event || !panel || panel.contains(event.target)) return;
      var items = candidates();
      focus(items[0] || panel);
    }

    function installFallbackHandlers() {
      if (fallbackInstalled) return;
      fallbackInstalled = true;
      document.addEventListener('keydown', onFallbackKeydown);
      document.addEventListener('focusin', onFallbackFocus);
    }

    function removeFallbackHandlers() {
      if (!fallbackInstalled) return;
      fallbackInstalled = false;
      document.removeEventListener('keydown', onFallbackKeydown);
      document.removeEventListener('focusin', onFallbackFocus);
    }

    function safeMount(record, html) {
      if (typeof options.mountDraft === 'function') options.mountDraft(html, record.descriptor);
      else if (panel) panel.innerHTML = html == null ? '' : String(html);
    }

    function render(record) {
      var draft = '';
      try { draft = typeof record.descriptor.renderDraft === 'function' ? record.descriptor.renderDraft() : ''; }
      catch (error) { record.renderError = error; }
      safeMount(record, draft);
      if (modal && modal.classList) modal.classList.remove('hidden');
      if (panel && panel.classList) {
        panel.style.height = '';
        panel.style.transition = '';
        panel.style.transform = '';
        panel.classList.remove('sheet-exiting');
        panel.classList.add('sheet-open');
        panel.setAttribute('data-sheet-kind', record.descriptor.kind || 'form');
        panel.setAttribute('data-sheet-level', 'compact');
      }
      syncLevelControl();
      var native = modal && typeof modal.showModal === 'function' && typeof modal.close === 'function';
      record.native = native;
      if (native) {
        try { modal.showModal(); }
        catch (error) {
          record.native = false;
          modal.classList.add('fallback-open');
          if (modal.setAttribute) {
            modal.setAttribute('role', 'dialog');
            modal.setAttribute('aria-modal', 'true');
            modal.setAttribute('aria-labelledby', 'modal-title');
          }
          focusInitial(record);
          setFallbackIsolation();
          installFallbackHandlers();
        }
        if (record.native) {
          focusInitial(record);
          installNativeTab();
        }
      } else {
        markFallbackOpen(record);
      }
      installResize();
      setViewport();
      animateOpen(record);
    }

    function animateOpen(record) {
      var card = panel;
      function settle() {
        if (current !== record || !card) return;
        card.style.transition = '';
        card.style.transform = '';
        card.classList.add('sheet-open');
      }
      if (!motion || typeof motion.run !== 'function' || !card) { settle(); return; }
      motion.run({
        key: 'sheets', scope: 'sheet', variant: 'open', nodes: [card],
        commit: function () { if (current === record) card.classList.add('sheet-open'); },
        animate: function (context) {
          if (current !== record) return;
          var frame = null, done = false;
          card.style.transition = 'none';
          card.style.transform = 'translateY(100%)';
          frame = (root.requestAnimationFrame || function (callback) { return root.setTimeout(callback, 0); })(function () {
            if (current !== record) return;
            card.style.transition = 'transform ' + context.duration + 'ms cubic-bezier(.2,.75,.2,1)';
            card.style.transform = 'translateY(0)';
          });
          var onEnd = function (event) {
            if (event.target !== card || done) return;
            done = true;
            card.removeEventListener('transitionend', onEnd);
            context.done();
          };
          card.addEventListener('transitionend', onEnd);
          context.addCleanup(function () {
            if (frame !== null) (root.cancelAnimationFrame || root.clearTimeout)(frame);
            card.removeEventListener('transitionend', onEnd);
            card.style.transition = '';
            card.style.transform = '';
          });
          return function () {
            if (done) return;
            done = true;
            card.removeEventListener('transitionend', onEnd);
          };
        },
        settle: settle
      });
    }

    function makeGhost(record) {
      var ghost = null;
      if (typeof options.createExitGhost === 'function') {
        try { ghost = options.createExitGhost(record.descriptor, panel); } catch (error) { ghost = null; }
      }
      if (!ghost && panel && panel.cloneNode) {
        try { ghost = panel.cloneNode(true); } catch (error) { ghost = null; }
      }
      if (!ghost) return null;
      try {
        if (ghost.removeAttribute) ghost.removeAttribute('id');
        if (ghost.setAttribute) {
          ghost.setAttribute('aria-hidden', 'true');
          ghost.setAttribute('role', 'presentation');
          ghost.setAttribute('inert', '');
        }
        if (ghost.classList) {
          ghost.classList.add('sheet-exit-ghost');
          ghost.classList.remove('sheet-open');
          ghost.classList.remove('sheet-exiting');
        }
        var descendants = ghost.querySelectorAll ? ghost.querySelectorAll('*') : [];
        for (var i = descendants.length - 1; i >= 0; i--) {
          var child = descendants[i];
          if (child.removeAttribute) {
            child.removeAttribute('id');
            child.removeAttribute('for');
            child.removeAttribute('name');
            child.removeAttribute('tabindex');
            child.removeAttribute('data-action');
            child.removeAttribute('data-m');
            child.removeAttribute('aria-labelledby');
            child.removeAttribute('aria-describedby');
          }
          if (/^(BUTTON|INPUT|SELECT|TEXTAREA|A)$/.test(child.tagName || '') && child.parentNode) {
            child.parentNode.removeChild(child);
          }
        }
        if (document.body && document.body.appendChild && !attached(ghost)) document.body.appendChild(ghost);
      } catch (error) { return null; }
      return ghost;
    }

    function removeGhost(ghost) {
      if (!ghost || !ghost.parentNode || !ghost.parentNode.removeChild) return;
      try { ghost.parentNode.removeChild(ghost); } catch (error) {}
    }

    function animateClose(record, reason, ghost) {
      if (!ghost) return;
      var settled = false;
      function settle() {
        if (settled) return;
        settled = true;
        removeGhost(ghost);
      }
      if (!motion || typeof motion.run !== 'function') { settle(); return; }
      motion.run({
        key: 'sheets', scope: 'sheet', variant: 'close', nodes: [ghost],
        commit: function () {},
        animate: function (context) {
          var frame = null, done = false;
          ghost.style.transition = 'none';
          ghost.style.transform = 'translateY(0)';
          frame = (root.requestAnimationFrame || function (callback) { return root.setTimeout(callback, 0); })(function () {
            ghost.style.transition = 'transform ' + context.duration + 'ms cubic-bezier(.4,0,1,1)';
            ghost.style.transform = 'translateY(105%)';
          });
          var onEnd = function (event) {
            if (event.target !== ghost || done) return;
            done = true;
            ghost.removeEventListener('transitionend', onEnd);
            context.done();
          };
          ghost.addEventListener('transitionend', onEnd);
          context.addCleanup(function () {
            if (frame !== null) (root.cancelAnimationFrame || root.clearTimeout)(frame);
            ghost.removeEventListener('transitionend', onEnd);
            ghost.style.transition = '';
            ghost.style.transform = '';
          });
          return function () {
            if (done) return;
            done = true;
            ghost.removeEventListener('transitionend', onEnd);
          };
        },
        settle: settle
      });
    }

    function shouldCancel(reason) {
      return reason !== 'commit' && reason !== 'success' && reason !== 'dispose' && reason !== 'replace';
    }

    function dismissRecord(record, reason) {
      if (!record || current !== record || !record.active) return false;
      reason = reason || 'close';
      if ((reason === 'backdrop' || reason === 'gesture') &&
          (record.descriptor.kind === 'confirm' || record.descriptor.dismissible === false)) return false;
      var ghost = makeGhost(record);
      record.active = false;
      current = null;
      cancelDrag();
      removeFallbackHandlers();
      removeNativeTab();
      removeResize();
      if (record.native) {
        try { if (modal.open) modal.close(); } catch (error) {}
      } else {
        releaseFallbackIsolation();
      }
      if (modal && modal.classList) {
        modal.classList.remove('fallback-open');
        modal.classList.add('hidden');
      }
      if (!record.native && modal.removeAttribute) {
        modal.removeAttribute('role');
        modal.removeAttribute('aria-modal');
        modal.removeAttribute('aria-labelledby');
        modal.removeAttribute('aria-describedby');
      }
      if (panel && panel.classList) {
        panel.style.height = '';
        panel.style.transition = '';
        panel.style.transform = '';
        panel.classList.remove('sheet-open');
        panel.classList.remove('sheet-dragging');
      }
      if (typeof options.clearDraft === 'function') {
        try { options.clearDraft(record.descriptor); } catch (error) {}
      } else if (panel) panel.innerHTML = '';
      if (scroller) scroller.scrollTop = savedScroll;
      var trigger = resolveTrigger(record.triggerKey, savedTrigger);
      if (typeof options.restoreFocus === 'function') {
        try { options.restoreFocus(trigger, record.triggerKey); } catch (error) { focus(trigger); }
      } else if (trigger) focus(trigger);
      savedTrigger = null;
      notifyNavigation();
      if (!record.cancelCalled && shouldCancel(reason) && typeof record.descriptor.onCancel === 'function') {
        record.cancelCalled = true;
        try { record.descriptor.onCancel(reason); } catch (error) {}
      }
      animateClose(record, reason, ghost);
      return true;
    }

    function controllerFor(record) {
      return {
        replace: function (descriptor) {
          if (current !== record || !record.active) return false;
          descriptor = descriptor || {};
          cancelDrag();
          if (motion && typeof motion.cancel === 'function') motion.cancel('sheet', 'replaced');
          if (panel && panel.style) { panel.style.height = ''; panel.style.transition = ''; panel.style.transform = ''; }
          var triggerKey = record.triggerKey;
          record.descriptor = descriptor;
          record.descriptor.triggerKey = triggerKey;
          record.descriptor.title = record.descriptor.title || '';
          safeMount(record, typeof descriptor.renderDraft === 'function' ? descriptor.renderDraft() : '');
          if (panel && panel.setAttribute) {
            panel.setAttribute('data-sheet-kind', descriptor.kind || 'form');
            panel.setAttribute('data-sheet-level', 'compact');
          }
          syncLevelControl();
          focusInitial(record);
          return true;
        },
        dismiss: function (reason) { return dismissRecord(record, reason); },
        submit: function () {
          if (current !== record || !record.active || record.submitting) return false;
          record.submitting = true;
          var valid = true;
          try { if (typeof record.descriptor.validate === 'function') valid = record.descriptor.validate() !== false; }
          catch (error) { valid = false; }
          if (!valid) { record.submitting = false; return false; }
          try {
            if (typeof record.descriptor.commit === 'function' && record.descriptor.commit() === false) {
              record.submitting = false;
              return false;
            }
          } catch (error) { record.submitting = false; return false; }
          dismissRecord(record, 'commit');
          return true;
        },
        isOpen: function () { return current === record && record.active; }
      };
    }

    function open(descriptor) {
      descriptor = descriptor || {};
      if (current) {
        current.controller.replace(descriptor);
        return current.controller;
      }
      var key = descriptor.triggerKey;
      var trigger = resolveTrigger(key, descriptor.trigger || (document && document.activeElement));
      savedTrigger = trigger;
      savedScroll = scroller ? scroller.scrollTop : 0;
      var record = {
        id: ++serial, active: true, descriptor: descriptor, triggerKey: key,
        submitting: false, cancelCalled: false, native: false
      };
      record.controller = controllerFor(record);
      current = record;
      render(record);
      notifyNavigation();
      return record.controller;
    }

    function isOpen() { return !!(current && current.active); }

    function onCancel(event) {
      if (!current) return;
      if (event && event.preventDefault) event.preventDefault();
      var nav = navigation();
      if (nav && typeof nav.back === 'function' && nav.back()) return;
      if (current) current.controller.dismiss('escape');
    }

    function onBackdrop(event) {
      if (current && event && event.target === modal && current.descriptor.kind !== 'confirm' &&
          current.descriptor.dismissible !== false) current.controller.dismiss('backdrop');
    }

    function onNativeClose() {
      if (current && current.native && !modal.open) current.controller.dismiss('close');
    }

    if (modal && modal.addEventListener) {
      modal.addEventListener('cancel', onCancel);
      modal.addEventListener('click', onBackdrop);
      modal.addEventListener('close', onNativeClose);
    }
    if (panel && panel.addEventListener) panel.addEventListener('click', onLevelControl);

    function handleTarget(event) {
      var node = event && event.target;
      while (node && node !== panel) {
        if (node === options.handle || (node.getAttribute && node.hasAttribute && node.hasAttribute('data-sheet-handle'))) return node;
        node = node.parentNode;
      }
      return null;
    }

    function dragStart(event) {
      if (!current || !panel || !handleTarget(event)) return;
      if (event.touches && event.touches.length !== 1) { cancelDrag(); return; }
      var point = event.touches ? event.touches[0] : event;
      activeDrag = { y: point.clientY, x: point.clientX, moved: false, startLevel: panel.getAttribute('data-sheet-level') || 'compact' };
      if (motion && typeof motion.cancel === 'function') motion.cancel('sheet', 'gesture');
      panel.classList.add('sheet-dragging');
    }

    function dragMove(event) {
      if (!activeDrag || !current || (event.touches && event.touches.length !== 1)) { if (activeDrag) cancelDrag(); return; }
      var point = event.touches ? event.touches[0] : event;
      var dy = point.clientY - activeDrag.y, dx = point.clientX - activeDrag.x;
      if (!activeDrag.moved && (Math.abs(dy) < 8 || Math.abs(dy) <= Math.abs(dx))) return;
      activeDrag.moved = true;
      if (event.preventDefault) event.preventDefault();
      if (dy > 0 && activeDrag.startLevel === 'compact') dy = Math.min(dy, 160);
      if (dy < 0 && activeDrag.startLevel === 'expanded') dy = Math.max(dy, -120);
      panel.style.transform = 'translateY(' + dy + 'px)';
    }

    function dragEnd(event) {
      if (!activeDrag || !current) return cancelDrag();
      var point = event && event.changedTouches && event.changedTouches[0] ? event.changedTouches[0] : event;
      var dy = point && typeof point.clientY === 'number' ? point.clientY - activeDrag.y : 0;
      var startLevel = activeDrag.startLevel, record = current;
      activeDrag = null;
      panel.classList.remove('sheet-dragging');
      if (Math.abs(dy) < 8) { snapBack(true); return; }
      var viewport = root.visualViewport && root.visualViewport.height > 0 ? root.visualViewport.height : root.innerHeight;
      var step = Math.max(32, viewport * 0.24 * 0.25);
      if (dy < -step && startLevel === 'compact' && record.descriptor.kind !== 'menu') {
        setSheetLevel('expanded', true);
      } else if (dy > step && startLevel === 'expanded') {
        setSheetLevel('compact', true);
      } else if (dy > Math.max(72, (panel.getBoundingClientRect ? panel.getBoundingClientRect().height : viewport) * 0.25) &&
          startLevel === 'compact' && record.descriptor.kind !== 'confirm' && record.descriptor.dismissible !== false) {
        record.controller.dismiss('gesture');
      } else snapBack(true);
    }

    function cancelDrag() {
      if (!activeDrag) return;
      activeDrag = null;
      if (panel && panel.classList) panel.classList.remove('sheet-dragging');
      if (panel && panel.style) panel.style.transform = '';
    }

    var handle = options.handle || (document && document.querySelector && document.querySelector('[data-sheet-handle]'));
    if (handle && handle.addEventListener) {
      handle.addEventListener('touchstart', dragStart, { passive: true });
      handle.addEventListener('touchmove', dragMove, { passive: false });
      handle.addEventListener('touchend', dragEnd, { passive: true });
      handle.addEventListener('touchcancel', cancelDrag);
      handle.addEventListener('mousedown', dragStart);
      root.addEventListener('mousemove', dragMove);
      root.addEventListener('mouseup', dragEnd);
    }

    return {
      open: open,
      isOpen: isOpen,
      dismiss: function (reason) { return current ? current.controller.dismiss(reason) : false; },
      dispose: function () {
        if (current) current.controller.dismiss('dispose');
        removeFallbackHandlers();
        removeNativeTab();
        removeResize();
        cancelDrag();
        if (modal && modal.removeEventListener) {
          modal.removeEventListener('cancel', onCancel);
          modal.removeEventListener('click', onBackdrop);
          modal.removeEventListener('close', onNativeClose);
        }
        if (panel && panel.removeEventListener) panel.removeEventListener('click', onLevelControl);
        if (handle && handle.removeEventListener) {
          handle.removeEventListener('touchstart', dragStart);
          handle.removeEventListener('touchmove', dragMove);
          handle.removeEventListener('touchend', dragEnd);
          handle.removeEventListener('touchcancel', cancelDrag);
          handle.removeEventListener('mousedown', dragStart);
          root.removeEventListener('mousemove', dragMove);
          root.removeEventListener('mouseup', dragEnd);
        }
      }
    };
  }

  root.SetlistSheets = { create: create };
})(window);
