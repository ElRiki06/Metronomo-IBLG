(function (root) {
  'use strict';

  var ST = root.ST || (root.ST = {});
  var min = 30, max = 300, degreesPerBpm = 3;
  var steps = { ArrowUp: 1, ArrowRight: 1, ArrowDown: -1, ArrowLeft: -1, PageUp: 5, PageDown: -5 };

  function clamp(value) { return Math.max(min, Math.min(max, value)); }

  function delta(last, angle) {
    var change = ((angle - last + 540) % 360) - 180;
    return change === -180 ? 0 : change;
  }

  function keyTempo(key, bpm) {
    if (key === 'Home') return min;
    if (key === 'End') return max;
    return Object.prototype.hasOwnProperty.call(steps, key) ? clamp(bpm + steps[key]) : null;
  }

  function buildTicks(scale) {
    for (var i = 0; i < 24; i++) {
      var major = i % 2 === 0;
      var line = document.createElementNS('http://www.w3.org/2000/svg', 'line');
      line.setAttribute('class', 'tick' + (i === 0 ? ' t0' : (major ? ' major' : '')));
      line.setAttribute('x1', '0');
      line.setAttribute('y1', '-132');
      line.setAttribute('x2', '0');
      line.setAttribute('y2', major ? '-110' : '-120');
      line.setAttribute('transform', 'rotate(' + (i * 15) + ')');
      scale.appendChild(line);
    }
  }

  ST.dialDelta = delta;
  ST.dialKey = keyTempo;
  ST.createDial = function (slider, ring, hit, scale, arc, scroller, getTempo, setTempo) {
    var drag = null;
    var rendered = null;
    var arcLength = 2 * Math.PI * 148 * 0.75;
    buildTicks(scale);
    arc.style.strokeDasharray = arcLength + ' ' + (arcLength * 2);

    function render(bpm) {
      if (drag && bpm !== drag.published) {
        drag.published = bpm;
        drag.acc = bpm;
        drag.last = null;
      }
      if (bpm === rendered) return;
      rendered = bpm;
      scale.setAttribute('transform', 'rotate(' + (bpm * degreesPerBpm) + ')');
      arc.style.strokeDashoffset = arcLength * (max - bpm) / (max - min);
      slider.setAttribute('aria-valuenow', bpm);
      slider.setAttribute('aria-valuetext', bpm + ' BPM');
    }

    function publish(bpm) {
      if (bpm === getTempo()) return;
      setTempo(bpm);
      if (root.SetlistFeedback) root.SetlistFeedback.emit('dial', getTempo());
    }

    function angleOf(point) {
      var x = point.clientX - drag.x;
      var y = point.clientY - drag.y;
      return x * x + y * y <= drag.deadSquared ? null : Math.atan2(y, x) * 180 / Math.PI;
    }

    function start(point, id) {
      var bounds = ring.getBoundingClientRect();
      var dead = Math.min(bounds.width, bounds.height) / 8;
      drag = { id: id, x: bounds.left + bounds.width / 2, y: bounds.top + bounds.height / 2,
        deadSquared: dead * dead, acc: getTempo(), last: null, published: getTempo() };
      drag.last = angleOf(point);
      scroller.classList.add('tempo-gesture');
    }

    function move(point) {
      var angle = angleOf(point);
      var last = drag.last;
      drag.last = angle;
      var bpm = getTempo();
      if (bpm !== drag.published) {
        drag.published = bpm;
        drag.acc = bpm;
        return;
      }
      if (angle === null || last === null) return;
      drag.acc = clamp(drag.acc + delta(last, angle) / degreesPerBpm);
      drag.published = Math.round(drag.acc);
      publish(drag.published);
    }

    function cancel() {
      if (!drag) return false;
      var id = drag.id;
      drag = null;
      scroller.classList.remove('tempo-gesture');
      if (hit.hasPointerCapture && hit.hasPointerCapture(id)) hit.releasePointerCapture(id);
      return true;
    }

    function finish(point) {
      move(point);
      cancel();
    }

    if (root.PointerEvent) {
      root.addEventListener('pointerdown', function (event) {
        if (drag) {
          if (drag.id !== event.pointerId) cancel();
          return;
        }
        if (event.target !== hit || !event.isPrimary || event.button !== 0) return;
        event.preventDefault();
        start(event, event.pointerId);
        try { if (hit.setPointerCapture) hit.setPointerCapture(event.pointerId); } catch (error) {
          // Window listeners also track the pointer when capture is unavailable.
        }
      }, true);
      root.addEventListener('pointermove', function (event) {
        if (!drag || drag.id !== event.pointerId) return;
        if (event.pointerType === 'mouse' && !(event.buttons & 1)) { cancel(); return; }
        var samples = event.getCoalescedEvents && event.getCoalescedEvents();
        if (samples) for (var i = 0; i < samples.length; i++) move(samples[i]);
        move(event);
      });
      root.addEventListener('pointerup', function (event) {
        if (drag && drag.id === event.pointerId) finish(event);
      });
      ['pointercancel', 'lostpointercapture'].forEach(function (type) {
        root.addEventListener(type, function (event) {
          if (drag && drag.id === event.pointerId) cancel();
        });
      });
      root.addEventListener('mouseout', function (event) {
        if (!event.relatedTarget && drag && !(hit.hasPointerCapture && hit.hasPointerCapture(drag.id))) cancel();
      });
    } else {
      function trackTouch(event, handler) {
        if (!drag) return;
        for (var i = 0; i < event.changedTouches.length; i++) {
          var point = event.changedTouches[i];
          if (point.identifier !== drag.id) continue;
          if (event.cancelable) event.preventDefault();
          handler(point);
          return;
        }
      }
      root.addEventListener('touchstart', function (event) {
        if (event.touches.length > 1) cancel();
      }, true);
      hit.addEventListener('touchstart', function (event) {
        if (event.touches.length !== 1 || drag) return;
        event.preventDefault();
        var point = event.changedTouches[0];
        start(point, point.identifier);
      }, { passive: false });
      root.addEventListener('touchmove', function (event) { trackTouch(event, move); }, { passive: false });
      root.addEventListener('touchend', function (event) { trackTouch(event, finish); }, { passive: false });
      root.addEventListener('touchcancel', function (event) { trackTouch(event, cancel); });
      hit.addEventListener('mousedown', function (event) {
        if (event.button !== 0 || drag) return;
        event.preventDefault();
        start(event, 'mouse');
      });
      root.addEventListener('mousemove', function (event) {
        if (!drag || drag.id !== 'mouse') return;
        if (event.buttons === 0) cancel();
        else move(event);
      });
      root.addEventListener('mouseup', function (event) {
        if (drag && drag.id === 'mouse' && event.button === 0) finish(event);
      });
      root.addEventListener('mouseout', function (event) {
        if (!event.relatedTarget && drag && drag.id === 'mouse') cancel();
      });
    }

    slider.addEventListener('keydown', function (event) {
      if (event.altKey || event.ctrlKey || event.metaKey) return;
      var bpm = keyTempo(event.key, getTempo());
      if (bpm === null) return;
      event.preventDefault();
      cancel();
      publish(bpm);
    });
    slider.addEventListener('wheel', function (event) {
      if (event.ctrlKey || !event.deltaY) return;
      event.preventDefault();
      cancel();
      publish(clamp(getTempo() + (event.deltaY < 0 ? 1 : -1)));
    }, { passive: false });

    ['blur', 'resize', 'orientationchange', 'pagehide'].forEach(function (type) {
      root.addEventListener(type, cancel);
    });
    document.addEventListener('visibilitychange', function () { if (document.hidden) cancel(); });
    return { render: render, cancel: cancel };
  };
})(window);
