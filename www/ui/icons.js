/*
 * SVG path data is copied from the authorized local Lucide Static 0.468.0 files.
 * Keep the ISC and Feather MIT notices in www/licenses/ with these derived icons.
 */
(function (root) {
  'use strict';

  var svgNamespace = 'http://www.w3.org/2000/svg';
  var iconPaths = {
    drum: [
      ['path', { d: 'm2 2 8 8' }],
      ['path', { d: 'm22 2-8 8' }],
      ['ellipse', { cx: '12', cy: '9', rx: '10', ry: '5' }],
      ['path', { d: 'M7 13.4v7.9' }],
      ['path', { d: 'M12 14v8' }],
      ['path', { d: 'M17 13.4v7.9' }],
      ['path', { d: 'M2 9v8a10 5 0 0 0 20 0V9' }]
    ],
    'grip-vertical': [
      ['circle', { cx: '9', cy: '12', r: '1' }],
      ['circle', { cx: '9', cy: '5', r: '1' }],
      ['circle', { cx: '9', cy: '19', r: '1' }],
      ['circle', { cx: '15', cy: '12', r: '1' }],
      ['circle', { cx: '15', cy: '5', r: '1' }],
      ['circle', { cx: '15', cy: '19', r: '1' }]
    ],
    guitar: [
      ['path', { d: 'm11.9 12.1 4.514-4.514' }],
      ['path', { d: 'M20.1 2.3a1 1 0 0 0-1.4 0l-1.114 1.114A2 2 0 0 0 17 4.828v1.344a2 2 0 0 1-.586 1.414A2 2 0 0 1 17.828 7h1.344a2 2 0 0 0 1.414-.586L21.7 5.3a1 1 0 0 0 0-1.4z' }],
      ['path', { d: 'm6 16 2 2' }],
      ['path', { d: 'M8.2 9.9C8.7 8.8 9.8 8 11 8c2.8 0 5 2.2 5 5 0 1.2-.8 2.3-1.9 2.8l-.9.4A2 2 0 0 0 12 18a4 4 0 0 1-4 4c-3.3 0-6-2.7-6-6a4 4 0 0 1 4-4 2 2 0 0 0 1.8-1.2z' }],
      ['circle', { cx: '11.5', cy: '12.5', r: '.5', fill: 'currentColor' }]
    ],
    library: [
      ['path', { d: 'm16 6 4 14' }],
      ['path', { d: 'M12 6v14' }],
      ['path', { d: 'M8 8v12' }],
      ['path', { d: 'M4 4v16' }]
    ],
    'list-music': [
      ['path', { d: 'M21 15V6' }],
      ['path', { d: 'M18.5 18a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5Z' }],
      ['path', { d: 'M12 12H3' }],
      ['path', { d: 'M16 6H3' }],
      ['path', { d: 'M12 18H3' }]
    ],
    mic: [
      ['path', { d: 'M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z' }],
      ['path', { d: 'M19 10v2a7 7 0 0 1-14 0v-2' }],
      ['line', { x1: '12', x2: '12', y1: '19', y2: '22' }]
    ],
    music: [
      ['path', { d: 'M9 18V5l12-2v13' }],
      ['circle', { cx: '6', cy: '18', r: '3' }],
      ['circle', { cx: '18', cy: '16', r: '3' }]
    ],
    piano: [
      ['path', { d: 'M18.5 8c-1.4 0-2.6-.8-3.2-2A6.87 6.87 0 0 0 2 9v11a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-8.5C22 9.6 20.4 8 18.5 8' }],
      ['path', { d: 'M2 14h20' }],
      ['path', { d: 'M6 14v4' }],
      ['path', { d: 'M10 14v4' }],
      ['path', { d: 'M14 14v4' }],
      ['path', { d: 'M18 14v4' }]
    ],
    play: [
      ['polygon', { points: '6 3 20 12 6 21 6 3' }]
    ],
    radio: [
      ['path', { d: 'M4.9 19.1C1 15.2 1 8.8 4.9 4.9' }],
      ['path', { d: 'M7.8 16.2c-2.3-2.3-2.3-6.1 0-8.5' }],
      ['circle', { cx: '12', cy: '12', r: '2' }],
      ['path', { d: 'M16.2 7.8c2.3 2.3 2.3 6.1 0 8.5' }],
      ['path', { d: 'M19.1 4.9C23 8.8 23 15.1 19.1 19' }]
    ],
    settings: [
      ['path', { d: 'M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z' }],
      ['circle', { cx: '12', cy: '12', r: '3' }]
    ],
    'skip-forward': [
      ['polygon', { points: '5 4 15 12 5 20 5 4' }],
      ['line', { x1: '19', x2: '19', y1: '5', y2: '19' }]
    ],
    square: [
      ['rect', { width: '18', height: '18', x: '3', y: '3', rx: '2' }]
    ]
  };
  var names = Object.freeze(Object.keys(iconPaths));
  var sizes = [16, 20, 24, 32];

  function create(name, options) {
    if (!Object.prototype.hasOwnProperty.call(iconPaths, name) || !root.document) return null;
    var settings = options || {};
    var requestedSize = Number(settings.size);
    var size = sizes.indexOf(requestedSize) === -1 ? 24 : requestedSize;
    var svg = root.document.createElementNS(svgNamespace, 'svg');
    svg.setAttribute('class', 'lucide lucide-' + name + ' studio-icon');
    svg.setAttribute('xmlns', svgNamespace);
    svg.setAttribute('width', String(size));
    svg.setAttribute('height', String(size));
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('fill', 'none');
    svg.setAttribute('stroke', 'currentColor');
    svg.setAttribute('stroke-width', '2');
    svg.setAttribute('stroke-linecap', 'round');
    svg.setAttribute('stroke-linejoin', 'round');
    svg.setAttribute('focusable', 'false');

    if (typeof settings.label === 'string' && settings.label.trim()) {
      svg.setAttribute('role', 'img');
      svg.setAttribute('aria-label', settings.label.trim());
    } else {
      svg.setAttribute('aria-hidden', 'true');
    }

    var shapes = iconPaths[name];
    for (var index = 0; index < shapes.length; index += 1) {
      var shape = root.document.createElementNS(svgNamespace, shapes[index][0]);
      var attributes = shapes[index][1];
      for (var attribute in attributes) {
        if (Object.prototype.hasOwnProperty.call(attributes, attribute)) {
          shape.setAttribute(attribute, attributes[attribute]);
        }
      }
      svg.appendChild(shape);
    }
    return svg;
  }

  root.SetlistTempoIcons = Object.freeze({ names: names, create: create });
}(window));
