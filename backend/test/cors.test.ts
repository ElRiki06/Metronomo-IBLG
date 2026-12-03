import { describe, expect, it } from 'vitest';
import { isAllowedOrigin, json, preflight } from '../src/http';

const allowed = [
  'https://localhost',
  'capacitor://localhost',
  'http://localhost:5173',
  'http://localhost:8080',
  'http://127.0.0.1:8080',
  'http://10.0.0.5',
  'http://10.1.2.3:8080',
  'http://192.168.1.10',
  'http://192.168.1.10:3000',
  'http://172.16.0.1',
  'http://172.16.0.1:5173',
  'http://172.31.255.254:9000',
];

const rejected = [
  null,
  '',
  'null',
  '*',
  'https://evil.example',
  'https://youtube.com',
  'https://localhost:3000',
  'https://localhost/',
  'https://localhost/path',
  'https://localhost?x=1',
  'http://localhost',
  'http://127.0.0.1',
  'http://localhost:0',
  'http://localhost:99999',
  'http://user@localhost:8080',
  'http://user:pass@localhost:8080',
  'http://localhost.evil.com:8080',
  'http://192.168.1.10.evil.com',
  'http://10.0.0.256:8080',
  'http://172.15.0.1:8080',
  'http://172.32.0.1:8080',
  'https://192.168.1.10:8080',
  'http://[::1]:8080',
  'file:///tmp/index.html',
  'javascript:alert(1)',
];

describe('isAllowedOrigin', () => {
  it('acepta la lista cerrada de orígenes reales', () => {
    for (const origin of allowed) expect(isAllowedOrigin(origin), String(origin)).toBe(true);
  });

  it('rechaza orígenes parecidos, inseguros o malformados', () => {
    for (const origin of rejected) expect(isAllowedOrigin(origin), String(origin)).toBe(false);
  });
});

describe('preflight', () => {
  it('responde 204 con métodos, cabeceras y Vary: Origin', async () => {
    const request = new Request('https://worker.test/api/bpm/youtube', {
      method: 'OPTIONS',
      headers: { origin: 'https://localhost' },
    });
    const response = await preflight(request);
    expect(response.status).toBe(204);
    expect(response.headers.get('access-control-allow-origin')).toBe('https://localhost');
    expect(response.headers.get('access-control-allow-methods')).toBe('POST, GET, OPTIONS');
    expect(response.headers.get('access-control-allow-headers')).toBe('content-type');
    expect(response.headers.get('access-control-max-age')).toBe('600');
    expect(response.headers.get('access-control-expose-headers')).toBe('Retry-After');
    expect(response.headers.get('vary')).toBe('Origin');
    expect(response.headers.get('cache-control')).toBe('no-store');
    expect(response.headers.get('access-control-allow-credentials')).toBeNull();
  });

  it('rechaza preflight sin origen o con origen desconocido sin ACAO', async () => {
    for (const headers of [{}, { origin: 'https://evil.example' }]) {
      const response = await preflight(new Request('https://worker.test/api/bpm/youtube', {
        method: 'OPTIONS', headers,
      }));
      expect(response.status).toBe(403);
      expect(response.headers.get('access-control-allow-origin')).toBeNull();
      expect(response.headers.get('vary')).toBe('Origin');
    }
  });
});

describe('json', () => {
  it('agrega cabeceras de seguridad, no-store y CORS solo al origen permitido', async () => {
    const response = await json(200, { ok: true }, 'https://localhost');
    expect(response.headers.get('content-type')).toBe('application/json; charset=utf-8');
    expect(response.headers.get('cache-control')).toBe('no-store');
    expect(response.headers.get('x-content-type-options')).toBe('nosniff');
    expect(response.headers.get('vary')).toBe('Origin');
    expect(response.headers.get('access-control-allow-origin')).toBe('https://localhost');
    expect(response.headers.get('access-control-expose-headers')).toBe('Retry-After');
    expect(response.headers.get('access-control-allow-credentials')).toBeNull();
    expect(await response.json()).toEqual({ ok: true });
  });

  it('no agrega ACAO para origen desconocido', async () => {
    const response = await json(403, { error: { code: 'ORIGIN_NOT_ALLOWED' } }, 'https://evil.example');
    expect(response.headers.get('access-control-allow-origin')).toBeNull();
  });
});
