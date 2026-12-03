/* Parser puro de enlaces de YouTube. No usa DOM y solo devuelve el ID. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.YoutubeUrl = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  var VIDEO_ID_RE = /^[A-Za-z0-9_-]{11}$/;
  var MAX_URL_LENGTH = 2048;
  var ERROR_MESSAGE = 'Ese enlace no es un video de YouTube válido.';
  var YOUTUBE_HOSTS = {
    'youtube.com': true,
    'www.youtube.com': true,
    'm.youtube.com': true,
    'music.youtube.com': true,
    'youtu.be': true
  };

  function invalid() {
    return { ok: false, code: 'INVALID_YOUTUBE_URL', message: ERROR_MESSAGE };
  }

  function valid(id) {
    if (!VIDEO_ID_RE.test(id)) return invalid();
    return { ok: true, videoId: id };
  }

  function explicitScheme(text) {
    var match = /^([A-Za-z][A-Za-z0-9+.-]*):/.exec(text);
    return match ? match[1].toLowerCase() : '';
  }

  function trimSlashes(path) {
    var value = path;
    while (value.length > 1 && value.charAt(value.length - 1) === '/') {
      value = value.slice(0, -1);
    }
    return value;
  }

  function parse(input) {
    if (typeof input !== 'string') return invalid();
    var text = input.trim();
    if (!text || text.length > MAX_URL_LENGTH) return invalid();

    var scheme = explicitScheme(text);
    if (scheme) {
      if (scheme !== 'http' && scheme !== 'https') return invalid();
      if (!/^https?:\/\//i.test(text)) return invalid();
    } else {
      if (text.slice(0, 2) === '//') return invalid();
      text = 'https://' + text;
    }

    var url;
    try { url = new URL(text); } catch (e) { return invalid(); }
    if (url.protocol !== 'http:' && url.protocol !== 'https:') return invalid();
    if (url.username || url.password) return invalid();
    if (url.port !== '') return invalid();
    if (!Object.prototype.hasOwnProperty.call(YOUTUBE_HOSTS, url.hostname)) return invalid();

    var path = trimSlashes(url.pathname);
    if (!path) return invalid();

    if (url.hostname === 'youtu.be') {
      if (path.charAt(0) !== '/') return invalid();
      var shortId = path.slice(1);
      if (!shortId || shortId.indexOf('/') >= 0) return invalid();
      return valid(shortId);
    }

    if (path === '/watch') {
      var values = url.searchParams.getAll('v');
      if (values.length !== 1) return invalid();
      return valid(values[0]);
    }

    if (path.indexOf('/shorts/') === 0) {
      var shortsId = path.slice('/shorts/'.length);
      if (!shortsId || shortsId.indexOf('/') >= 0) return invalid();
      return valid(shortsId);
    }

    return invalid();
  }

  return { parse: parse, VIDEO_ID_RE: VIDEO_ID_RE, MAX_URL_LENGTH: MAX_URL_LENGTH };
});
