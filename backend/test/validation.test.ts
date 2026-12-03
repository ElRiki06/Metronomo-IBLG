import { describe, expect, it } from 'vitest';
import { ApiError } from '../src/errors';
import {
  VIDEO_ID_RE,
  isJsonContentType,
  parseLookupBody,
  readLimitedText,
} from '../src/validation';

const ID = 'dQw4w9WgXcQ';

function expectInvalid(fn: () => unknown) {
  try {
    fn();
  } catch (error) {
    expect(error).toBeInstanceOf(ApiError);
    if (error instanceof ApiError) {
      expect(error.status).toBe(400);
      expect(error.code).toBe('INVALID_REQUEST');
    }
    return;
  }
  throw new Error('Se esperaba ApiError');
}

describe('VIDEO_ID_RE', () => {
  it('acepta exactamente 11 caracteres seguros', () => {
    expect(VIDEO_ID_RE.test(ID)).toBe(true);
    expect(VIDEO_ID_RE.test('AbCdEf-_123')).toBe(true);
    for (const invalid of ['short', ID + 'x', 'aaaaaaaaaa!', 'aaaaaaaaa a', '', 'áaaaaaaaaaa']) {
      expect(VIDEO_ID_RE.test(invalid)).toBe(false);
    }
  });
});

describe('isJsonContentType', () => {
  it('acepta application/json con parámetros opcionales', () => {
    expect(isJsonContentType('application/json')).toBe(true);
    expect(isJsonContentType('Application/JSON')).toBe(true);
    expect(isJsonContentType(' application/json ; charset=utf-8')).toBe(true);
    expect(isJsonContentType('application/json;charset=utf-8')).toBe(true);
  });

  it('rechaza ausencia y otros tipos', () => {
    for (const invalid of [null, '', 'text/plain', 'text/plain; charset=utf-8',
      'application/x-www-form-urlencoded', 'application/jsonx',
      'application/vnd.api+json', 'application/jsonp']) {
      expect(isJsonContentType(invalid)).toBe(false);
    }
  });
});

describe('parseLookupBody', () => {
  it('acepta exactamente {videoId}', () => {
    expect(parseLookupBody(JSON.stringify({ videoId: ID }))).toBe(ID);
    expect(parseLookupBody(JSON.stringify({ videoId: 'AbCdEf-_123' }))).toBe('AbCdEf-_123');
  });

  it('rechaza JSON roto, vacío y estructuras no objeto', () => {
    for (const text of ['', '   ', '{', 'null', 'true', '123', JSON.stringify([ID]),
      JSON.stringify([{ videoId: ID }]), '"texto"']) {
      expectInvalid(() => parseLookupBody(text));
    }
  });

  it('rechaza propiedades extra, ausentes o con otros tipos', () => {
    const invalidBodies = [
      {},
      { videoId: ID, extra: true },
      { id: ID },
      { videoId: 12345678901 },
      { videoId: null },
      { videoId: ['x'] },
    ];
    for (const body of invalidBodies) expectInvalid(() => parseLookupBody(JSON.stringify(body)));
    expectInvalid(() => parseLookupBody('{"videoId":"' + ID + '","__proto__":{"extra":true}}'));
  });

  it('rechaza URLs, IDs de longitud incorrecta y caracteres inseguros', () => {
    const values = [
      'https://youtube.com/watch?v=' + ID,
      'short', ID + 'x', 'aaaaaaaaaa!', 'aaaaaaaaa a',
    ];
    for (const value of values) expectInvalid(() => parseLookupBody(JSON.stringify({ videoId: value })));
  });
});

describe('readLimitedText', () => {
  it('lee hasta exactamente el límite', async () => {
    const text = 'a'.repeat(1024);
    const request = new Request('https://worker.test/', { method: 'POST', body: text });
    await expect(readLimitedText(request, 1024)).resolves.toBe(text);
  });

  it('devuelve null si el cuerpo supera el límite', async () => {
    const text = 'a'.repeat(1025);
    const request = new Request('https://worker.test/', { method: 'POST', body: text });
    await expect(readLimitedText(request, 1024)).resolves.toBeNull();
  });

  it('mide bytes, no caracteres', async () => {
    const request = new Request('https://worker.test/', { method: 'POST', body: 'ñ'.repeat(600) });
    await expect(readLimitedText(request, 1024)).resolves.toBeNull();
  });

  it('devuelve cadena vacía cuando no hay cuerpo', async () => {
    const request = new Request('https://worker.test/', { method: 'GET' });
    await expect(readLimitedText(request, 1024)).resolves.toBe('');
  });
});
