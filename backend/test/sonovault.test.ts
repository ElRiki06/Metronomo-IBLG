import { describe, expect, it } from 'vitest';
import { UpstreamError, lookupBpm } from '../src/sonovault';

type FetchImpl = (url: string, init: RequestInit) => Promise<Response>;
type Scripted = Response | Error | ((url: string, init: RequestInit) => Promise<Response>);

const ID = 'dQw4w9WgXcQ';
const API_KEY = 'svk_test_should_never_leak';

function jsonResponse(body: unknown, status = 200, headers: Record<string, string> = {}) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json', ...headers },
  });
}

function scriptedFetch(responses: Scripted[]) {
  const calls: Array<{ url: string; init: RequestInit }> = [];
  const fetchImpl: FetchImpl = async (url, init) => {
    calls.push({ url, init });
    const next = responses.shift();
    if (!next) throw new Error('llamada inesperada');
    if (next instanceof Error) throw next;
    if (typeof next === 'function') return next(url, init);
    return next;
  };
  return { calls, fetchImpl };
}

function links(trackId: unknown = 42, title: unknown = 'One More Time') {
  return jsonResponse({ track_id: trackId, title, isrc: 'US-RC1-00-00001', links: ['ignored'] });
}

function track(overrides: Record<string, unknown> = {}) {
  return jsonResponse({
    id: 42,
    title: 'One More Time',
    artists: [{ name: 'Daft Punk', is_primary: true, is_remixer: false }],
    bpm: 123.48,
    isrc: 'US-RC1-00-00001',
    genre: 'House',
    links: ['ignored'],
    ...overrides,
  });
}

async function expectKind(promise: Promise<unknown>, kind: string) {
  try {
    await promise;
  } catch (error) {
    expect(error).toBeInstanceOf(UpstreamError);
    if (error instanceof UpstreamError) expect(error.kind).toBe(kind);
    return;
  }
  throw new Error('Se esperaba UpstreamError');
}

describe('lookupBpm', () => {
  it('hace exactamente las dos llamadas fijas y normaliza los cuatro campos', async () => {
    const { calls, fetchImpl } = scriptedFetch([links(), track()]);
    const result = await lookupBpm(ID, API_KEY, fetchImpl);

    expect(result).toEqual({ title: 'One More Time', artist: 'Daft Punk', bpm: 123.48, source: 'sonovault' });
    expect(Object.keys(result).sort()).toEqual(['artist', 'bpm', 'source', 'title']);
    expect(calls).toHaveLength(2);
    expect(calls[0]!.url).toBe('https://api.sonovault.now/v1/tracks/links?youtube_id=' + ID);
    expect(calls[1]!.url).toBe('https://api.sonovault.now/v1/tracks/42');
    for (const call of calls) {
      const headers = new Headers(call.init.headers);
      expect(headers.get('x-api-key')).toBe(API_KEY);
      expect(headers.get('accept')).toBe('application/json');
      expect(call.init.redirect).toBe('manual');
      expect(call.init.signal).toBeInstanceOf(AbortSignal);
    }
  });

  it('acepta bpm null o ausente sin inventar un valor', async () => {
    const nullBpm = scriptedFetch([links(), track({ bpm: null })]);
    await expect(lookupBpm(ID, API_KEY, nullBpm.fetchImpl)).resolves.toMatchObject({ bpm: null });

    const missingBpm = scriptedFetch([links(), track({ bpm: undefined })]);
    await expect(lookupBpm(ID, API_KEY, missingBpm.fetchImpl)).resolves.toMatchObject({ bpm: null });
  });

  it('usa el título de links como fallback y une artistas no vacíos', async () => {
    const { fetchImpl } = scriptedFetch([
      links(7, 'Título de links'),
      track({ title: '   ', artists: [{ name: ' A ' }, { name: '' }, { name: 'B' }, { name: 3 }] }),
    ]);
    await expect(lookupBpm(ID, API_KEY, fetchImpl)).resolves.toEqual({
      title: 'Título de links', artist: 'A, B', bpm: 123.48, source: 'sonovault',
    });
  });

  it('devuelve artist vacío si no hay artistas válidos', async () => {
    const { fetchImpl } = scriptedFetch([links(), track({ artists: [] })]);
    await expect(lookupBpm(ID, API_KEY, fetchImpl)).resolves.toMatchObject({ artist: '' });

    const missing = scriptedFetch([links(), track({ artists: undefined })]);
    await expect(lookupBpm(ID, API_KEY, missing.fetchImpl)).resolves.toMatchObject({ artist: '' });
  });

  it('rechaza track_id no entero positivo o no seguro sin hacer la segunda llamada', async () => {
    for (const trackId of [0, -1, 1.5, '42', null, true, Number.MAX_SAFE_INTEGER + 1]) {
      const { calls, fetchImpl } = scriptedFetch([links(trackId), track()]);
      await expectKind(lookupBpm(ID, API_KEY, fetchImpl), 'invalid_response');
      expect(calls).toHaveLength(1);
    }
  });

  it('rechaza title no válido y bpm de tipo incorrecto', async () => {
    const noTitle = scriptedFetch([links(42, ''), track({ title: null })]);
    await expectKind(lookupBpm(ID, API_KEY, noTitle.fetchImpl), 'invalid_response');

    for (const bpm of ['123', -1, 0, false, {}, []]) {
      const { fetchImpl } = scriptedFetch([links(), track({ bpm })]);
      await expectKind(lookupBpm(ID, API_KEY, fetchImpl), 'invalid_response');
    }
  });

  it('mapea 404 a not_found sin reintentar', async () => {
    const { calls, fetchImpl } = scriptedFetch([jsonResponse({ error: 'nope' }, 404)]);
    await expectKind(lookupBpm(ID, API_KEY, fetchImpl), 'not_found');
    expect(calls).toHaveLength(1);
  });

  it('mapea 401, 402 y 403 a auth', async () => {
    for (const status of [401, 402, 403]) {
      const { fetchImpl } = scriptedFetch([jsonResponse({ secret: 'provider body' }, status)]);
      await expectKind(lookupBpm(ID, API_KEY, fetchImpl), 'auth');
    }
  });

  it('mapea 429 a quota con Retry-After acotado', async () => {
    for (const [header, expected] of [['17', 17], ['999', 60], ['0', 1], ['-3', 1]] as const) {
      const { calls, fetchImpl } = scriptedFetch([
        jsonResponse({ error: 'slow down' }, 429, { 'RateLimit-Reset': header }),
      ]);
      try {
        await lookupBpm(ID, API_KEY, fetchImpl);
        throw new Error('Se esperaba UpstreamError');
      } catch (error) {
        expect(error).toBeInstanceOf(UpstreamError);
        if (error instanceof UpstreamError) {
          expect(error.kind).toBe('quota');
          expect(error.retryAfter).toBe(expected);
        }
      }
      expect(calls).toHaveLength(1);
    }
  });

  it('usa 60 segundos si falta o es inválido RateLimit-Reset', async () => {
    for (const headers of [{}, { 'RateLimit-Reset': 'abc' }]) {
      const { fetchImpl } = scriptedFetch([jsonResponse({}, 429, headers)]);
      try {
        await lookupBpm(ID, API_KEY, fetchImpl);
      } catch (error) {
        expect(error).toBeInstanceOf(UpstreamError);
        if (error instanceof UpstreamError) expect(error.retryAfter).toBe(60);
      }
    }
  });

  it('mapea 5xx a unavailable', async () => {
    const { fetchImpl } = scriptedFetch([jsonResponse({ body: 'provider' }, 503)]);
    await expectKind(lookupBpm(ID, API_KEY, fetchImpl), 'unavailable');
  });

  it('mapea red a unavailable', async () => {
    const { fetchImpl } = scriptedFetch([new Error('socket')]);
    await expectKind(lookupBpm(ID, API_KEY, fetchImpl), 'unavailable');
  });

  it('mapea timeout a timeout', async () => {
    const fetchImpl: FetchImpl = (_url, init) => new Promise((_resolve, reject) => {
      const signal = init.signal;
      if (!signal) { reject(new Error('sin signal')); return; }
      if (signal.aborted) { reject(new Error('aborted')); return; }
      signal.addEventListener('abort', () => reject(new Error('aborted')));
    });
    await expectKind(lookupBpm(ID, API_KEY, fetchImpl, 5), 'timeout');
  });

  it('rechaza JSON roto, arrays y cuerpos no objeto', async () => {
    for (const response of [
      new Response('{', { status: 200 }),
      jsonResponse([{ track_id: 42 }]),
      jsonResponse('texto'),
      jsonResponse(null),
    ]) {
      const { fetchImpl } = scriptedFetch([response]);
      await expectKind(lookupBpm(ID, API_KEY, fetchImpl), 'invalid_response');
    }
  });

  it('no sigue redirecciones', async () => {
    const { calls, fetchImpl } = scriptedFetch([
      new Response('', { status: 302, headers: { location: 'https://evil.example/' } }),
    ]);
    await expectKind(lookupBpm(ID, API_KEY, fetchImpl), 'invalid_response');
    expect(calls).toHaveLength(1);
  });

  it('rechaza respuestas mayores al tope', async () => {
    const response = new Response('{}', {
      status: 200,
      headers: { 'content-type': 'application/json', 'content-length': '70000' },
    });
    const { fetchImpl } = scriptedFetch([response]);
    await expectKind(lookupBpm(ID, API_KEY, fetchImpl), 'invalid_response');
  });

  it('rechaza estados 2xx distintos de 200 y 4xx desconocidos', async () => {
    const responses = [
      jsonResponse({ bpm: 120 }, 201),
      new Response(null, { status: 204 }),
      jsonResponse({ bpm: 120 }, 400),
      jsonResponse({ bpm: 120 }, 405),
      jsonResponse({ bpm: 120 }, 418),
    ];
    for (const response of responses) {
      const { fetchImpl } = scriptedFetch([response]);
      await expectKind(lookupBpm(ID, API_KEY, fetchImpl), 'invalid_response');
    }
  });

  it('codifica el ID al construir la ruta fija', async () => {
    const weirdId = 'ab?cd&ef=gh';
    expect(weirdId).toHaveLength(11);
    const { calls, fetchImpl } = scriptedFetch([links(), track()]);
    await lookupBpm(weirdId, API_KEY, fetchImpl);
    expect(calls[0]!.url).toBe('https://api.sonovault.now/v1/tracks/links?youtube_id=ab%3Fcd%26ef%3Dgh');
  });
});
