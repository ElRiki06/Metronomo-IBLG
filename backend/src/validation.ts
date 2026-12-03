import { ApiError } from './errors';

export const VIDEO_ID_RE = /^[A-Za-z0-9_-]{11}$/;

function invalidRequest(): ApiError {
  return new ApiError(400, 'INVALID_REQUEST');
}

export function isJsonContentType(header: string | null): boolean {
  if (!header) return false;
  const mediaType = header.split(';', 1)[0];
  return mediaType !== undefined && mediaType.trim().toLowerCase() === 'application/json';
}

export async function readLimitedText(request: Request, maxBytes: number): Promise<string | null> {
  const declared = request.headers.get('content-length');
  if (declared !== null) {
    const length = Number(declared);
    if (Number.isFinite(length) && length >= 0 && length > maxBytes) return null;
  }

  if (!request.body) return '';

  const reader = request.body.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      if (!value) continue;
      total += value.byteLength;
      if (total > maxBytes) {
        await reader.cancel();
        return null;
      }
      chunks.push(value);
    }
  } catch {
    throw invalidRequest();
  }

  const bytes = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    bytes.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return new TextDecoder().decode(bytes);
}

export function parseLookupBody(text: string): string {
  if (typeof text !== 'string' || !text.trim()) throw invalidRequest();

  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch {
    throw invalidRequest();
  }

  if (typeof data !== 'object' || data === null || Array.isArray(data)) throw invalidRequest();
  const keys = Object.keys(data);
  if (keys.length !== 1 || keys[0] !== 'videoId') throw invalidRequest();

  const videoId = (data as Record<string, unknown>).videoId;
  if (typeof videoId !== 'string' || !VIDEO_ID_RE.test(videoId)) throw invalidRequest();
  return videoId;
}
