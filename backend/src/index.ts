import type { AppEnv } from './env';
import { ApiError } from './errors';
import { isAllowedOrigin, json, preflight } from './http';
import { lookupBpm, UpstreamError, type FetchLike, type UpstreamFailure } from './sonovault';
import { isJsonContentType, parseLookupBody, readLimitedText } from './validation';

const BODY_MAX_BYTES = 1024;
const DEFAULT_TIMEOUT_MS = 5000;
const LOCAL_RETRY_AFTER = 60;

const MESSAGES: Record<string, string> = {
  INVALID_REQUEST: 'Ese enlace no es un video de YouTube válido.',
  ORIGIN_NOT_ALLOWED: 'Origen no permitido.',
  NOT_FOUND: 'Ruta no encontrada.',
  VIDEO_NOT_FOUND: 'No encontramos ese video en el catálogo.',
  METHOD_NOT_ALLOWED: 'Método no permitido.',
  PAYLOAD_TOO_LARGE: 'El cuerpo de la solicitud es demasiado grande.',
  UNSUPPORTED_MEDIA_TYPE: 'El contenido debe ser JSON.',
  RATE_LIMITED: 'Se alcanzó el límite de consultas. Inténtalo de nuevo en un minuto.',
  UPSTREAM_QUOTA: 'Se alcanzó el límite de consultas del servicio. Inténtalo más tarde.',
  UPSTREAM_AUTH: 'El servicio de BPM no está disponible ahora.',
  UPSTREAM_INVALID_RESPONSE: 'El servicio de BPM no está disponible ahora.',
  UPSTREAM_UNAVAILABLE: 'El servicio de BPM no está disponible ahora.',
  UPSTREAM_TIMEOUT: 'La consulta tardó demasiado. Inténtalo de nuevo.',
  SERVICE_NOT_CONFIGURED: 'El servicio de BPM todavía no está configurado.',
  INTERNAL: 'No se pudo completar la consulta.',
};

function errorPayload(code: string): { error: { code: string; message: string } } {
  return { error: { code, message: MESSAGES[code] ?? MESSAGES.INTERNAL ?? 'No se pudo completar la consulta.' } };
}

function errorResponse(
  status: number,
  code: string,
  origin: string | null,
  headers?: Record<string, string>,
): Response {
  return json(status, errorPayload(code), origin, headers);
}

function methodNotAllowed(origin: string | null, allow: string): Response {
  return errorResponse(405, 'METHOD_NOT_ALLOWED', origin, { Allow: allow });
}

function configuredKey(env: AppEnv): string | null {
  const value = env.SONOVAULT_API_KEY;
  return typeof value === 'string' && value.trim() !== '' ? value : null;
}

async function enforceRateLimit(request: Request, env: AppEnv): Promise<void> {
  const ip = request.headers.get('cf-connecting-ip') || 'local';
  const [ipResult, locationResult] = await Promise.all([
    env.BPM_RATE_LIMITER_IP.limit({ key: 'ip:' + ip }),
    env.BPM_RATE_LIMITER_LOCATION.limit({ key: 'all' }),
  ]);
  if (!ipResult.success || !locationResult.success) {
    throw new ApiError(429, 'RATE_LIMITED', { 'Retry-After': String(LOCAL_RETRY_AFTER) });
  }
}

function upstreamCode(kind: UpstreamFailure): string {
  switch (kind) {
    case 'not_found': return 'VIDEO_NOT_FOUND';
    case 'auth': return 'UPSTREAM_AUTH';
    case 'quota': return 'UPSTREAM_QUOTA';
    case 'timeout': return 'UPSTREAM_TIMEOUT';
    case 'unavailable': return 'UPSTREAM_UNAVAILABLE';
    case 'invalid_response': return 'UPSTREAM_INVALID_RESPONSE';
  }
}

function upstreamStatus(kind: UpstreamFailure): number {
  if (kind === 'not_found') return 404;
  if (kind === 'quota') return 429;
  if (kind === 'timeout') return 504;
  return 502;
}

function nameOf(error: unknown): string {
  if (error && typeof error === 'object' && 'name' in error) {
    const name = (error as { name?: unknown }).name;
    if (typeof name === 'string' && name) return name;
  }
  return 'UnknownError';
}

function logFailure(started: number, code: string, status: number, error: unknown): void {
  const entry = {
    event: 'youtube_bpm_failed',
    code,
    status,
    duration_ms: Math.max(0, Date.now() - started),
    name: nameOf(error),
  };
  try {
    console.warn(JSON.stringify(entry));
  } catch {
    // El logging nunca debe cambiar la respuesta.
  }
}

export interface HandlerOptions {
  fetch: FetchLike;
  timeoutMs?: number;
}

export function createHandler(options: HandlerOptions): (request: Request, env: AppEnv) => Promise<Response> {
  const fetchImpl = options.fetch;
  const timeoutMs = options.timeoutMs ?? DEFAULT_TIMEOUT_MS;

  return async function handler(request: Request, env: AppEnv): Promise<Response> {
    const started = Date.now();
    let origin: string | null = null;

    try {
      origin = request.headers.get('origin');
      const url = new URL(request.url);
      const path = url.pathname;
      const method = request.method;

      if (method === 'OPTIONS') {
        if (path !== '/api/health' && path !== '/api/bpm/youtube') {
          return errorResponse(404, 'NOT_FOUND', origin);
        }
        return preflight(request);
      }

      if (origin && !isAllowedOrigin(origin)) {
        throw new ApiError(403, 'ORIGIN_NOT_ALLOWED');
      }

      if (path === '/api/health') {
        if (method !== 'GET') return methodNotAllowed(origin, 'GET, OPTIONS');
        return json(200, { status: 'ok', configured: configuredKey(env) !== null }, origin);
      }

      if (path !== '/api/bpm/youtube') {
        return errorResponse(404, 'NOT_FOUND', origin);
      }

      if (method !== 'POST') return methodNotAllowed(origin, 'POST, OPTIONS');

      const apiKey = configuredKey(env);
      if (!apiKey) throw new ApiError(503, 'SERVICE_NOT_CONFIGURED');

      await enforceRateLimit(request, env);

      if (!isJsonContentType(request.headers.get('content-type'))) {
        throw new ApiError(415, 'UNSUPPORTED_MEDIA_TYPE');
      }

      const text = await readLimitedText(request, BODY_MAX_BYTES);
      if (text === null) throw new ApiError(413, 'PAYLOAD_TOO_LARGE');
      const videoId = parseLookupBody(text);

      const result = await lookupBpm(videoId, apiKey, fetchImpl, timeoutMs);
      return json(200, result, origin);
    } catch (error) {
      if (error instanceof ApiError) {
        logFailure(started, error.code, error.status, error);
        return errorResponse(error.status, error.code, origin, error.headers);
      }

      if (error instanceof UpstreamError) {
        const code = upstreamCode(error.kind);
        const status = upstreamStatus(error.kind);
        const headers: Record<string, string> = {};
        if (error.kind === 'quota') headers['Retry-After'] = String(error.retryAfter);
        logFailure(started, code, status, error);
        return errorResponse(status, code, origin, headers);
      }

      logFailure(started, 'INTERNAL', 500, error);
      return errorResponse(500, 'INTERNAL', origin);
    }
  };
}

const worker = {
  fetch: createHandler({ fetch: (url, init) => fetch(url, init) }),
};

export default worker;
