const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');

const parser = require(path.join(__dirname, '..', 'www', 'bpm', 'youtube-url.js'));

const ID = 'dQw4w9WgXcQ';

function accepted(input) {
  const result = parser.parse(input);
  assert.equal(result.ok, true, input + ' -> ' + JSON.stringify(result));
  assert.deepEqual(Object.keys(result).sort(), ['ok', 'videoId']);
  assert.equal(result.videoId, ID);
}

function rejected(input) {
  const result = parser.parse(input);
  assert.equal(result.ok, false, input + ' -> ' + JSON.stringify(result));
  assert.deepEqual(Object.keys(result).sort(), ['code', 'message', 'ok']);
  assert.equal(result.code, 'INVALID_YOUTUBE_URL');
  assert.equal(result.message, 'Ese enlace no es un video de YouTube válido.');
}

test('acepta los formatos documentados y normaliza al ID de 11 caracteres', () => {
  [
    'https://www.youtube.com/watch?v=' + ID,
    'https://youtube.com/watch?v=' + ID,
    'http://youtube.com/watch?v=' + ID,
    'https://m.youtube.com/watch?v=' + ID,
    'https://music.youtube.com/watch?v=' + ID,
    'youtube.com/watch?v=' + ID,
    'www.youtube.com/watch?v=' + ID,
    'https://youtu.be/' + ID,
    'youtu.be/' + ID,
    'https://youtube.com/shorts/' + ID,
    'youtube.com/shorts/' + ID,
    'https://WWW.YOUTUBE.COM/watch?v=' + ID,
    '  https://youtu.be/' + ID + '  '
  ].forEach(accepted);
});

test('ignora parámetros extra y fragmentos', () => {
  accepted('https://www.youtube.com/watch?list=PL123&v=' + ID + '&si=abc&t=42');
  accepted('https://youtu.be/' + ID + '?si=abc&t=42');
  accepted('https://youtube.com/shorts/' + ID + '?feature=share#comentario');
  accepted('https://music.youtube.com/watch?v=' + ID + '#frag');
});

test('acepta IDs con guion y guion bajo', () => {
  const other = 'AbCdEf-_123';
  const result = parser.parse('https://youtu.be/' + other);
  assert.equal(result.ok, true);
  assert.equal(result.videoId, other);
});

test('rechaza entradas vacías y esquemas peligrosos', () => {
  [null, undefined, '', '   ', 'javascript:alert(1)', 'data:text/html,x',
   'file:///tmp/a.mp4', 'ftp://youtube.com/watch?v=' + ID,
   '//youtube.com/watch?v=' + ID].forEach(rejected);
});

test('rechaza dominios que no son exactamente YouTube', () => {
  [
    'https://youtube.com.evil.com/watch?v=' + ID,
    'https://notyoutube.com/watch?v=' + ID,
    'https://youtube-nocookie.com/watch?v=' + ID,
    'https://evil.com/youtu.be/' + ID,
    'https://youtube.com@evil.com/watch?v=' + ID,
    'https://evil.com/?next=https://youtube.com/watch?v=' + ID
  ].forEach(rejected);
});

test('rechaza playlist sin video y parámetros v múltiples o vacíos', () => {
  [
    'https://youtube.com/playlist?list=PL123',
    'https://youtube.com/watch?v=' + ID + '&v=aaaaaaaaaaa',
    'https://youtube.com/watch?v=' + ID + '&v=',
    'https://youtube.com/watch?v=',
    'https://youtube.com/watch?list=PL123'
  ].forEach(rejected);
});

test('rechaza IDs de longitud incorrecta o con caracteres inválidos', () => {
  [
    'https://youtu.be/short',
    'https://youtu.be/aaaaaaaaaaaa',
    'https://youtu.be/aaaaaaaaaa',
    'https://youtu.be/aaaaaaaaaa!',
    'https://youtu.be/aaaaaaaaa a',
    'https://youtube.com/watch?v=' + encodeURIComponent('aaaaaaaaa a'),
    'https://youtube.com/watch?v=' + ID + 'x'
  ].forEach(rejected);
});

test('rechaza credenciales, puertos y rutas que no son de video', () => {
  [
    'https://user:pass@youtube.com/watch?v=' + ID,
    'https://user@youtube.com/watch?v=' + ID,
    'https://youtube.com:8080/watch?v=' + ID,
    'http://youtu.be:443/' + ID,
    'https://youtube.com/embed/' + ID,
    'https://youtube.com/v/' + ID,
    'https://youtube.com/watch/extra?v=' + ID,
    'https://youtu.be/' + ID + '/extra',
    'https://youtube.com/shorts/' + ID + '/extra',
    'https://youtube.com/shorts/',
    'https://youtube.com/watch?v=' + ID + '/extra'
  ].forEach(rejected);
});

test('rechaza URLs demasiado largas', () => {
  rejected('https://youtube.com/watch?v=' + ID + '&x=' + 'a'.repeat(5000));
});

test('el parser expone el regex del ID', () => {
  assert.equal(parser.VIDEO_ID_RE.test(ID), true);
  assert.equal(parser.VIDEO_ID_RE.test('short'), false);
});
