const ALLOWED_METHODS = 'POST, GET, OPTIONS';
const EXPOSE_HEADERS = 'Retry-After';

function hasValidPath(url: URL): boolean {
  return url.pathname === '/' && url.search === '' && url.hash === '';
}

function privateIpv4(hostname: string): boolean {
  const parts = hostname.split('.');
  if (parts.length !== 4) return false;
  const octets: number[] = [];
  for (const part of parts) {
    if (!/^\d{1,3}$/.test(part)) return false;
    const octet = Number(part);
    if (octet < 0 || octet > 255) return false;
    octets.push(octet);
  }
  const first = octets[0];
  const second = octets[1];
  if (first === undefined || second === undefined) return false;
  return first === 10 ||
    (first === 192 && second === 168) ||
    (first === 172 && second >= 16 && second <= 31);
}

function hasValidExplicitPort(url: URL): boolean {
  if (url.port === '') return true;
  const port = Number(url.port);
  return Number.isInteger(port) && port >= 1 && port <= 65535;
}

export function isAllowedOrigin(origin: string | null | undefined): origin is string {
  if (!origin || origin.length > 255) return false;
  if (origin === 'https://localhost' || origin === 'capacitor://localhost') return true;

  let url: URL;
  try {
    url = new URL(origin);
  } catch {
    return false;
  }

  if (url.username || url.password || !hasValidPath(url)) return false;
  if (url.port !== '' && !hasValidExplicitPort(url)) return false;

  if (url.protocol === 'http:' && (url.hostname === 'localhost' || url.hostname === '127.0.0.1')) {
    return url.port !== '';
  }

  if (url.protocol === 'http:' && privateIpv4(url.hostname)) return true;

  return false;
}

export function json(
  status: number,
  payload: unknown,
  origin?: string | null,
  extraHeaders: Record<string, string> = {},
): Response {
  const headers = new Headers({
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff',
    Vary: 'Origin',
    'Access-Control-Expose-Headers': EXPOSE_HEADERS,
  });
  for (const [name, value] of Object.entries(extraHeaders)) headers.set(name, value);
  if (origin && isAllowedOrigin(origin)) headers.set('Access-Control-Allow-Origin', origin);
  return new Response(JSON.stringify(payload), { status, headers });
}

export function preflight(request: Request): Response {
  const origin = request.headers.get('origin');
  if (!isAllowedOrigin(origin)) {
    return json(403, { error: { code: 'ORIGIN_NOT_ALLOWED', message: 'Origen no permitido.' } });
  }

  const headers = new Headers({
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff',
    'Access-Control-Allow-Origin': origin,
    'Access-Control-Allow-Methods': ALLOWED_METHODS,
    'Access-Control-Allow-Headers': 'content-type',
    'Access-Control-Max-Age': '600',
    'Access-Control-Expose-Headers': EXPOSE_HEADERS,
    Vary: 'Origin',
  });
  return new Response(null, { status: 204, headers });
}
