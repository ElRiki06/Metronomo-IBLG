(function (window) {
  'use strict';

  var titles = { metro: 'Metrónomo', library: 'Biblioteca', playlists: 'Playlists', detect: 'Detector de BPM' };
  var statuses = { starting: 'Iniciando', playing: 'En reproducción', interrupted: 'Interrumpido', stopping: 'Deteniendo' };

  function create(document, motion) {
    function byId(id) { return document.getElementById(id); }
    var nav = byId('nav'), compact = byId('compact-transport'), indicator = byId('nav-indicator');
    var tabs = nav.querySelectorAll('[data-tab]');
    Array.prototype.forEach.call(document.querySelectorAll('[data-shell-icon]'), function (node) {
      if (!window.SetlistTempoIcons) return;
      node.appendChild(window.SetlistTempoIcons.create(node.getAttribute('data-shell-icon'), { size: 20 }));
    });

    function animate(scope, category, node, frames) {
      motion.run({
        scope: scope, key: category, nodes: [node],
        animate: function (job) {
          if (!node.animate) { job.done(); return; }
          var effect = node.animate(frames, { duration: job.duration, easing: 'ease-out' });
          effect.onfinish = job.done;
          job.addCleanup(function () { effect.onfinish = null; effect.cancel(); });
        }
      });
    }
    function renderRoute(next, previous) {
      motion.cancel('route', 'navigation');
      motion.cancel('nav', 'navigation');
      Object.keys(titles).forEach(function (tab) {
        var view = byId('view-' + tab), selected = next.tab === tab;
        view.hidden = !selected;
        view.classList.toggle('active', selected);
      });
      nav.hidden = next.tab === 'detect';
      document.title = titles[next.tab] + ' · Setlist Tempo';
      var index = -1, previousIndex = -1;
      Array.prototype.forEach.call(tabs, function (button, i) {
        var tab = button.getAttribute('data-tab');
        if (previous && tab === previous.tab) previousIndex = i;
        if (tab === next.tab) {
          index = i;
          button.setAttribute('aria-current', 'page');
        } else button.removeAttribute('aria-current');
        button.classList.toggle('active', tab === next.tab);
      });
      if (index >= 0) indicator.style.left = ((index + 0.5) * 100 / tabs.length) + '%';
      if (previousIndex >= 0 && index >= 0 && previousIndex !== index) {
        animate('nav', 'indicator', indicator, [
          { transform: 'translateX(calc(-50% + ' + ((previousIndex - index) * nav.clientWidth / tabs.length) + 'px))' },
          { transform: 'translateX(-50%)' }
        ]);
      }
    }
    function routeMotion(next, previous) {
      if (!previous) return;
      var category = next.id || previous.id ? 'detail' : 'screens';
      var distance = motion.duration(category) === 120 ? 0 : (category === 'detail' ? 12 : 8);
      if (previous.id && !next.id) distance = -distance;
      animate('route', category, byId('view-' + next.tab), [
        { opacity: 0.55, transform: 'translateX(' + distance + 'px)' },
        { opacity: 1, transform: 'translateX(0px)' }
      ]);
    }
    function renderTransport(tab, snapshot, title, fallbackBpm) {
      var status = snapshot && statuses[snapshot.status];
      var focused = document.activeElement;
      compact.hidden = !status || tab === 'metro';
      byId('studio-dock').classList.toggle('has-compact', !compact.hidden);
      if (status) {
        byId('compact-title').textContent = title;
        byId('compact-bpm').textContent = (snapshot.config ? snapshot.config.bpm : fallbackBpm) + ' BPM';
        if (byId('compact-status').textContent !== status) byId('compact-status').textContent = status;
      }
      var modalStop = byId('modal-stop');
      var lostFocus = (compact.hidden && compact.contains(focused)) ||
        (!status && modalStop === focused);
      if (modalStop) modalStop.hidden = !status;
      return lostFocus;
    }
    return { renderRoute: renderRoute, animate: routeMotion, renderTransport: renderTransport };
  }

  window.SetlistShell = { create: create };
})(window);
