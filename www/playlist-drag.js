(function () {
  'use strict';

  window.createPlaylistDrag = function (list, scroller, commit) {
    var drag = null;

    function begin(target, y, id) {
      var handle = target.closest && target.closest('.pl-drag-handle');
      if (!handle || drag) return false;
      var row = handle.parentNode.parentNode;
      var rect = row.getBoundingClientRect();
      drag = {
        row: row, id: id, from: Number(row.getAttribute('data-position')),
        y: y, startY: y, offset: y - rect.top, rect: rect, frame: null
      };
      drag.to = drag.from;
      return true;
    }

    function update(y) {
      drag.y = y;
      if (!drag.preview && Math.abs(y - drag.startY) < 5) return;
      if (!drag.preview) {
        var preview = drag.row.cloneNode(true);
        preview.classList.add('pl-dragging');
        preview.setAttribute('aria-hidden', 'true');
        var controls = preview.querySelectorAll('button');
        for (var i = 0; i < controls.length; i++) controls[i].tabIndex = -1;
        preview.style.left = drag.rect.left + 'px';
        preview.style.width = drag.rect.width + 'px';
        document.body.appendChild(preview);
        drag.preview = preview;
        drag.row.classList.add('pl-drag-source');
        scroller.classList.add('pl-drag-scroll');
      }
      if (drag.frame === null) drag.frame = requestAnimationFrame(render);
    }

    function middle(row) {
      var rect = row.getBoundingClientRect();
      return rect.top + rect.height / 2;
    }

    function placePreview() {
      var center = drag.y - drag.offset + drag.rect.height / 2;
      var rows = list.children, from = drag.to, to = from;
      if (to > 0 && center < middle(rows[to - 1])) {
        while (to > 0 && center < middle(rows[to - 1])) to--;
      } else {
        while (to < rows.length - 1 && center > middle(rows[to + 1])) to++;
      }
      if (to === from) return;
      list.insertBefore(drag.row, to > from ? rows[to].nextSibling : rows[to]);
      drag.to = to;
      for (var i = Math.min(from, to); i <= Math.max(from, to); i++) {
        rows[i].querySelector('.pl-position').textContent = i + 1;
      }
      drag.preview.querySelector('.pl-position').textContent = to + 1;
    }

    function render() {
      if (!drag) return;
      drag.frame = null;
      var area = scroller.getBoundingClientRect(), edge = 56;
      var speed = 0, previousScroll = scroller.scrollTop;
      if (drag.y < area.top + edge) speed = -Math.ceil((area.top + edge - drag.y) / 5);
      else if (drag.y > area.bottom - edge) speed = Math.ceil((drag.y - area.bottom + edge) / 5);
      if (speed) scroller.scrollTop += Math.max(-20, Math.min(20, speed));
      drag.preview.style.transform = 'translate(6px, ' + (drag.y - drag.offset) + 'px)';
      placePreview();
      if (previousScroll !== scroller.scrollTop) drag.frame = requestAnimationFrame(render);
    }

    function finish(save, x, y) {
      if (!drag) return false;
      if (save && drag.preview) {
        var area = scroller.getBoundingClientRect(), bounds = list.getBoundingClientRect();
        save = x >= bounds.left - 24 && x <= bounds.right + 24 && y >= area.top && y <= area.bottom;
        if (save) { drag.y = y; placePreview(); }
      }
      var ended = drag;
      drag = null;
      if (ended.frame !== null) cancelAnimationFrame(ended.frame);
      if (list.hasPointerCapture && list.hasPointerCapture(ended.id)) {
        list.releasePointerCapture(ended.id);
      }
      if (!ended.preview) return true;
      scroller.classList.remove('pl-drag-scroll');
      ended.preview.parentNode.removeChild(ended.preview);
      ended.row.classList.remove('pl-drag-source');
      if (save && ended.from !== ended.to) commit(ended.from, ended.to);
      else if (ended.from !== ended.to) {
        var rows = list.children;
        list.insertBefore(ended.row, ended.to < ended.from ? rows[ended.from].nextSibling : rows[ended.from]);
        for (var i = Math.min(ended.from, ended.to); i <= Math.max(ended.from, ended.to); i++) {
          rows[i].querySelector('.pl-position').textContent = i + 1;
        }
      }
      return true;
    }

    function cancel() { return finish(false); }

    if (window.PointerEvent && window.CSS && window.CSS.supports && window.CSS.supports('touch-action', 'none')) {
      document.addEventListener('pointerdown', function (e) {
        if (drag && e.pointerId !== drag.id) cancel();
        if (e.button === 0 && e.isPrimary && begin(e.target, e.clientY, e.pointerId)) {
          e.preventDefault();
          if (list.setPointerCapture) list.setPointerCapture(e.pointerId);
        }
      });
      window.addEventListener('pointermove', function (e) {
        if (drag && e.pointerId === drag.id) update(e.clientY);
      });
      window.addEventListener('pointerup', function (e) {
        if (drag && e.pointerId === drag.id) finish(true, e.clientX, e.clientY);
      });
      ['pointercancel', 'lostpointercapture'].forEach(function (type) {
        window.addEventListener(type, function (e) { if (drag && e.pointerId === drag.id) cancel(); });
      });
    } else {
      document.addEventListener('touchstart', function (e) {
        if (e.touches.length > 1) { cancel(); return; }
        var point = e.changedTouches[0];
        if (begin(e.target, point.clientY, point.identifier)) e.preventDefault();
      }, { passive: false });
      window.addEventListener('touchmove', function (e) {
        if (!drag) return;
        var point = e.changedTouches[0];
        if (point.identifier !== drag.id) return;
        e.preventDefault();
        update(point.clientY);
      }, { passive: false });
      window.addEventListener('touchend', function (e) {
        var point = e.changedTouches[0];
        if (drag && point.identifier === drag.id) finish(true, point.clientX, point.clientY);
      });
      window.addEventListener('touchcancel', cancel);
      list.addEventListener('mousedown', function (e) {
        if (e.button === 0 && begin(e.target, e.clientY, 'mouse')) e.preventDefault();
      });
      window.addEventListener('mousemove', function (e) {
        if (drag && drag.id === 'mouse') update(e.clientY);
      });
      window.addEventListener('mouseup', function (e) {
        if (drag && drag.id === 'mouse') finish(true, e.clientX, e.clientY);
      });
    }

    window.addEventListener('blur', cancel);
    window.addEventListener('resize', cancel);
    document.addEventListener('visibilitychange', function () { if (document.hidden) cancel(); });
    return cancel;
  };
})();
