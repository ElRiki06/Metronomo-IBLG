import { describe, expect, it, vi } from 'vitest';
import type { AppEnv } from '../src/env';
import { createHandler } from '../src/index';

type FetchImpl = (url: string, init: RequestInit) => Promise<Response>;
type Scripted = Response | Error | ((url: string, init: RequestInit) => Promise<Response>);

const ID = 'dQw4w9WgXcQ';
const URL = 'https://worker.test/api/bpm/youtube';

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

function makeEnv(key: string | null = 'test-key', ipOk = true, locationOk = true) {
  const ipLimit = vi.fn(async (_options: { key: string }) => ({ success: ipOk }));
  const locationLimit = vi.fn(async (_options: { key: string }) => ({ success: locationOk }));
  const env = {
    ...(key === null ? {} : { SONOVAULT_API_KEY: key }),
    BPM_RATE_LIMITER_IP: { limit: ipLimit },
    BPM_RATE_LIMITER_LOCATION: { limit: locationLimit },
  } as AppEnv;
  return { env, ipLimit, locationLimit };
}

function request(body: string | null = JSON.stringify({ videoId: ID }), headers: Record<string, string> = {}) {
  return new Request(URL, {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      origin: 'https://localhost',
      'cf-connecting-ip': '203.0.113.9',
      ...headers,
    },
    body,
  });
}

function links(trackId = 42) {
  return jsonResponse({ track_id: trackId, title: 'One More Time' });
}

function track() {
  return jsonResponse({
    id: 42,
    title: 'One More Time',
    artists: [{ name: 'Daft Punk' }],
    bpm: 123.48,
    isrc: 'US-RC1-00-00001',
    links: ['must not be returned'],
  });
}

async function body(response: Response) {
  return response.json() as Promise<Record<string, unknown>>;
}

describe('createHandler', () => {
  it('devuelve solo los cuatro campos y cabeceras seguras en éxito', async () => {
    const { calls, fetchImpl } = scriptedFetch([links(), track()]);
    const handler = createHandler({ fetch: fetchImpl });
    const { env } = makeEnv();
    const response = await handler(request(), env);

    expect(response.status).toBe(200);
    expect(await body(response)).toEqual({
      title: 'One More Time', artist: 'Daft Punk', bpm: 123.48, source: 'sonovault',
    });
    expect(calls).toHaveLength(2);
    expect(response.headers.get('content-type')).toBe('application/json; charset=utf-8');
    expect(response.headers.get('cache-control')).toBe('no-store');
    expect(response.headers.get('x-content-type-options')).toBe('nosniff');
    expect(response.headers.get('vary')).toBe('Origin');
    expect(response.headers.get('access-control-allow-origin')).toBe('https://localhost');
    expect(response.headers.get('access-control-allow-credentials')).toBeNull();
  });

  it('responde 503 si falta el secreto antes de rate limit o fetch', async () => {
    const { calls, fetchImpl } = scriptedFetch([links(), track()]);
    const handler = createHandler({ fetch: fetchImpl });
    const { env, ipLimit, locationLimit } = makeEnv(null);
    const response = await handler(request(), env);

    expect(response.status).toBe(503);
    expect(await body(response)).toEqual({
      error: { code: 'SERVICE_NOT_CONFIGURED', message: 'El servicio de BPM todavía no está configurado.' },
    });
    expect(ipLimit).not.toHaveBeenCalled();
    expect(locationLimit).not.toHaveBeenCalled();
    expect(calls).toHaveLength(0);
  });

  it('responde 400 a cuerpos inválidos sin llamar a Sonovault', async () => {
    const handler = createHandler({ fetch: async () => { throw new Error('no debe llamarse'); } });
    const { env } = makeEnv();
    const invalidBodies = [
      JSON.stringify({}),
      JSON.stringify({ videoId: ID, extra: 1 }),
      JSON.stringify({ videoId: 'short' }),
      JSON.stringify([{ videoId: ID }]),
      '{',
    ];
    for (const invalid of invalidBodies) {
      const response = await handler(request(invalid), env);
      expect(response.status).toBe(400);
      expect(await body(response)).toMatchObject({ error: { code: 'INVALID_REQUEST' } });
    }
  });

  it('mapea not_found del proveedor a 404 VIDEO_NOT_FOUND', async () => {
    const { fetchImpl } = scriptedFetch([jsonResponse({ error: 'nope' }, 404)]);
    const handler = createHandler({ fetch: fetchImpl });
    const { env } = makeEnv();
    const response = await handler(request(), env);
    expect(response.status).toBe(404);
    expect(await body(response)).toEqual({ error: { code: 'VIDEO_NOT_FOUND', message: 'No encontramos ese video en el catálogo.' } });
  });

  it('mapea cuota del proveedor a 429 UPSTREAM_QUOTA con Retry-After', async () => {
    const { fetchImpl } = scriptedFetch([
      jsonResponse({ error: 'provider quota' }, 429, { 'RateLimit-Reset': '17' }),
    ]);
    const handler = createHandler({ fetch: fetchImpl });
    const { env } = makeEnv();
    const response = await handler(request(), env);
    expect(response.status).toBe(429);
    expect(response.headers.get('retry-after')).toBe('17');
    expect(await body(response)).toMatchObject({ error: { code: 'UPSTREAM_QUOTA' } });
  });

  it('mapea auth, unavailable e invalid_response a 502 sin reenviar mensajes', async () => {
    const cases: Array<[Response, string]> = [
      [jsonResponse({ error: 'provider secret' }, 401), 'UPSTREAM_AUTH'],
      [jsonResponse({ error: 'provider secret' }, 500), 'UPSTREAM_UNAVAILABLE'],
      [new Response('not json', { status: 200 }), 'UPSTREAM_INVALID_RESPONSE'],
    ];
    for (const [upstream, code] of cases) {
      const { fetchImpl } = scriptedFetch([upstream]);
      const handler = createHandler({ fetch: fetchImpl });
      const { env } = makeEnv();
      const response = await handler(request(), env);
      expect(response.status).toBe(502);
      const payload = await body(response);
      expect(payload).toMatchObject({ error: { code } });
      expect(JSON.stringify(payload)).not.toContain('provider secret');
    }
  });

  it('mapea timeout a 504 UPSTREAM_TIMEOUT', async () => {
    const fetchImpl: FetchImpl = (_url, init) => new Promise((_resolve, reject) => {
      init.signal?.addEventListener('abort', () => reject(new Error('aborted')));
    });
    const handler = createHandler({ fetch: fetchImpl, timeoutMs: 5 });
    const { env } = makeEnv();
    const response = await handler(request(), env);
    expect(response.status).toBe(504);
    expect(await body(response)).toMatchObject({ error: { code: 'UPSTREAM_TIMEOUT' } });
  });

  it('aplica rate limit por IP y por ubicación sin llamar a Sonovault', async () => {
    for (const [ipOk, locationOk] of [[false, true], [true, false]] as const) {
      const { calls, fetchImpl } = scriptedFetch([links(), track()]);
      const handler = createHandler({ fetch: fetchImpl });
      const { env, ipLimit, locationLimit } = makeEnv('test-key', ipOk, locationOk);
      const response = await handler(request(), env);
      expect(response.status).toBe(429);
      expect(response.headers.get('retry-after')).toBe('60');
      expect(await body(response)).toMatchObject({ error: { code: 'RATE_LIMITED' } });
      expect(ipLimit).toHaveBeenCalledTimes(1);
      expect(locationLimit).toHaveBeenCalledTimes(1);
      expect(calls).toHaveLength(0);
    }
  });

  it('usa la IP de Cloudflare y respaldo local como claves de rate limit', async () => {
    const handler = createHandler({ fetch: async () => jsonResponse({}) });
    const { env, ipLimit } = makeEnv();
    await handler(request(), env);
    expect(ipLimit.mock.calls[0]![0]).toEqual({ key: 'ip:203.0.113.9' });

    const noIpRequest = request(JSON.stringify({ videoId: ID }), { 'cf-connecting-ip': '' });
    await handler(noIpRequest, env);
    expect(ipLimit.mock.calls[1]![0]).toEqual({ key: 'ip:local' });
  });

  it('devuelve 415 para Content-Type incorrecto antes de leer o llamar', async () => {
    const { calls, fetchImpl } = scriptedFetch([links(), track()]);
    const handler = createHandler({ fetch: fetchImpl });
    const { env } = makeEnv();
    const response = await handler(request(JSON.stringify({ videoId: ID }), { 'content-type': 'text/plain' }), env);
    expect(response.status).toBe(415);
    expect(await body(response)).toMatchObject({ error: { code: 'UNSUPPORTED_MEDIA_TYPE' } });
    expect(calls).toHaveLength(0);
  });

  it('devuelve 413 si el cuerpo supera 1 KB', async () => {
    const { calls, fetchImpl } = scriptedFetch([links(), track()]);
    const handler = createHandler({ fetch: fetchImpl });
    const { env } = makeEnv();
    const payload = JSON.stringify({ videoId: ID, padding: 'x'.repeat(1200) });
    const response = await handler(request(payload), env);
    expect(response.status).toBe(413);
    expect(await body(response)).toMatchObject({ error: { code: 'PAYLOAD_TOO_LARGE' } });
    expect(calls).toHaveLength(0);
  });

  it('responde salud con configured sin llamar a Sonovault ni rate limit', async () => {
    const { calls, fetchImpl } = scriptedFetch([]);
    const handler = createHandler({ fetch: fetchImpl });
    for (const [key, configured] of [['test-key', true], [null, false]] as const) {
      const { env, ipLimit, locationLimit } = makeEnv(key);
      const response = await handler(new Request('https://worker.test/api/health', {
        headers: { origin: 'https://localhost' },
      }), env);
      expect(response.status).toBe(200);
      expect(await body(response)).toEqual({ status: 'ok', configured });
      expect(ipLimit).not.toHaveBeenCalled();
      expect(locationLimit).not.toHaveBeenCalled();
    }
    expect(calls).toHaveLength(0);
  });

  it('devuelve 403 para origen no permitido sin ACAO', async () => {
    const { calls, fetchImpl } = scriptedFetch([links(), track()]);
    const handler = createHandler({ fetch: fetchImpl });
    const { env, ipLimit } = makeEnv();
    const response = await handler(request(JSON.stringify({ videoId: ID }), { origin: 'https://evil.example' }), env);
    expect(response.status).toBe(403);
    expect(response.headers.get('access-control-allow-origin')).toBeNull();
    expect(await body(response)).toMatchObject({ error: { code: 'ORIGIN_NOT_ALLOWED' } });
    expect(ipLimit).not.toHaveBeenCalled();
    expect(calls).toHaveLength(0);
  });

  it('devuelve 404, 405 y Allow para rutas y métodos incorrectos', async () => {
    const handler = createHandler({ fetch: async () => jsonResponse({}) });
    const { env } = makeEnv();
    const missing = await handler(new Request('https://worker.test/api/unknown', {
      headers: { origin: 'https://localhost' },
    }), env);
    expect(missing.status).toBe(404);
    expect(await body(missing)).toMatchObject({ error: { code: 'NOT_FOUND' } });

    const wrong = await handler(new Request(URL, { method: 'GET', headers: { origin: 'https://localhost' } }), env);
    expect(wrong.status).toBe(405);
    expect(wrong.headers.get('allow')).toContain('POST');
    expect(await body(wrong)).toMatchObject({ error: { code: 'METHOD_NOT_ALLOWED' } });
  });

  it('devuelve 500 controlado ante excepción inesperada', async () => {
    const handler = createHandler({ fetch: async () => jsonResponse({}) });
    const { env } = makeEnv();
    const exploding = new Proxy({}, {
      get() { throw new Error('boom secret=' + ID); },
    }) as unknown as Request;
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    try {
      const response = await handler(exploding, env);
      expect(response.status).toBe(500);
      const payload = await body(response);
      expect(payload).toEqual({ error: { code: 'INTERNAL', message: 'No se pudo completar la consulta.' } });
      expect(JSON.stringify(payload)).not.toContain(ID);
    } finally {
      warn.mockRestore();
    }
  });

  it('registra logs estructurados sin clave, cuerpo, título ni videoId', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    try {
      const { fetchImpl } = scriptedFetch([jsonResponse({ error: 'provider body' }, 404)]);
      const handler = createHandler({ fetch: fetchImpl });
      const { env } = makeEnv();
      await handler(request(), env);
      const lines = warn.mock.calls.map((call) => String(call[0]));
      expect(lines.length).toBeGreaterThan(0);
      const log = JSON.parse(lines[0]!);
      expect(Object.keys(log).sort()).toEqual(['code', 'duration_ms', 'event', 'name', 'status']);
      expect(log).toMatchObject({ event: 'youtube_bpm_failed', code: 'VIDEO_NOT_FOUND', status: 404 });
      const raw = lines.join(' ');
      expect(raw).not.toContain('test-key');
      expect(raw).not.toContain(ID);
      expect(raw).not.toContain('One More Time');
      expect(raw).not.toContain('provider body');
    } finally {
      warn.mockRestore();
    }
  });
});
