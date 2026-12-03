const BASE = 'https://api.sonovault.now';
const TIMEOUT_MS = 5000;
const MAX_RETRY_AFTER = 60;
const MAX_RESPONSE_BYTES = 64 * 1024;

export interface NormalizedTrack {
  title: string;
  artist: string;
  bpm: number | null;
  source: 'sonovault';
}

export type UpstreamFailure =
  | 'not_found'
  | 'auth'
  | 'quota'
  | 'timeout'
  | 'unavailable'
  | 'invalid_response';

export class UpstreamError extends Error {
  readonly kind: UpstreamFailure;
  readonly retryAfter: number;

  constructor(kind: UpstreamFailure, retryAfter = 0) {
    super(kind);
    this.name = 'UpstreamError';
    this.kind = kind;
    this.retryAfter = retryAfter;
  }
}

export type FetchLike = (url: string, init: RequestInit) => Promise<Response>;

function invalidResponse(): UpstreamError {
  return new UpstreamError('invalid_response');
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function readRetryAfter(response: Response): number {
  const header = response.headers.get('ratelimit-reset');
  if (header === null) return MAX_RETRY_AFTER;
  const seconds = Number(header);
  if (!Number.isFinite(seconds)) return MAX_RETRY_AFTER;
  return Math.max(1, Math.min(MAX_RETRY_AFTER, Math.floor(seconds)));
}

async function parseJsonResponse(response: Response): Promise<unknown> {
  const declared = response.headers.get('content-length');
  if (declared !== null) {
    const length = Number(declared);
    if (Number.isFinite(length) && length > MAX_RESPONSE_BYTES) throw invalidResponse();
  }

  let text: string;
  try {
    text = await response.text();
  } catch {
    throw new UpstreamError('unavailable');
  }
  if (text.length > MAX_RESPONSE_BYTES) throw invalidResponse();

  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    throw invalidResponse();
  }
  if (!isRecord(parsed)) throw invalidResponse();
  return parsed;
}

async function fetchJson(
  path: string,
  apiKey: string,
  fetchImpl: FetchLike,
  timeoutMs: number,
): Promise<Record<string, unknown>> {
  const url = new URL(path, BASE).toString();
  const controller = new AbortController();
  let timedOut = false;
  const timer = setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, timeoutMs);

  try {
    let response: Response;
    try {
      response = await fetchImpl(url, {
        method: 'GET',
        headers: {
          'x-api-key': apiKey,
          Accept: 'application/json',
        },
        redirect: 'manual',
        signal: controller.signal,
      });
    } catch {
      if (timedOut) throw new UpstreamError('timeout');
      throw new UpstreamError('unavailable');
    }

    if (response.status >= 300 && response.status < 400) throw invalidResponse();
    if (response.status === 404) throw new UpstreamError('not_found');
    if (response.status === 401 || response.status === 402 || response.status === 403) {
      throw new UpstreamError('auth');
    }
    if (response.status === 429) throw new UpstreamError('quota', readRetryAfter(response));
    if (response.status >= 500 && response.status <= 599) throw new UpstreamError('unavailable');
    if (response.status !== 200) throw invalidResponse();

    return await parseJsonResponse(response) as Record<string, unknown>;
  } catch (error) {
    if (error instanceof UpstreamError) throw error;
    if (timedOut) throw new UpstreamError('timeout');
    throw new UpstreamError('unavailable');
  } finally {
    clearTimeout(timer);
  }
}

function titleOf(value: unknown): string {
  return typeof value === 'string' && value.trim() ? value.trim() : '';
}

function normalizeBpm(value: unknown): number | null {
  if (value === undefined || value === null) return null;
  if (typeof value === 'number' && Number.isFinite(value) && value > 0) return value;
  throw invalidResponse();
}

function normalizeArtists(value: unknown): string {
  if (value === undefined) return '';
  if (!Array.isArray(value)) throw invalidResponse();
  const names: string[] = [];
  for (const artist of value) {
    if (!isRecord(artist)) continue;
    const name = titleOf(artist.name);
    if (name) names.push(name);
  }
  return names.join(', ');
}

export async function lookupBpm(
  videoId: string,
  apiKey: string,
  fetchImpl: FetchLike,
  timeoutMs = TIMEOUT_MS,
): Promise<NormalizedTrack> {
  const linkPath = '/v1/tracks/links?youtube_id=' + encodeURIComponent(videoId);
  const linkData = await fetchJson(linkPath, apiKey, fetchImpl, timeoutMs);

  const trackId = linkData.track_id;
  if (typeof trackId !== 'number' || !Number.isSafeInteger(trackId) || trackId <= 0) {
    throw invalidResponse();
  }

  const trackData = await fetchJson('/v1/tracks/' + String(trackId), apiKey, fetchImpl, timeoutMs);

  const title = titleOf(trackData.title) || titleOf(linkData.title);
  if (!title) throw invalidResponse();

  return {
    title,
    artist: normalizeArtists(trackData.artists),
    bpm: normalizeBpm(trackData.bpm),
    source: 'sonovault',
  };
}
