// Shared route-handler helpers (private folder: not routed).
import { ipAddress } from '@vercel/functions';
import { vercelEnv } from '@/lib/config';

export const NO_STORE = { 'cache-control': 'no-store, max-age=0' } as const;

export function json(body: unknown, status = 200, headers: Record<string, string> = {}): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8', ...NO_STORE, ...headers },
  });
}

/** 303 to a same-site path (never an absolute URL from input). */
export function seeOther(path: string, extra: Record<string, string> = {}): Response {
  return new Response(null, { status: 303, headers: { location: path, ...NO_STORE, ...extra } });
}

export class TooLargeError extends Error {}

/** Reads the body as text, refusing more than maxBytes (header check + streaming check). */
export async function readCapped(req: Request, maxBytes: number): Promise<string> {
  const len = Number(req.headers.get('content-length') ?? '0');
  if (Number.isFinite(len) && len > maxBytes) throw new TooLargeError();
  if (!req.body) return '';
  const reader = req.body.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    total += value.byteLength;
    if (total > maxBytes) {
      await reader.cancel().catch(() => undefined);
      throw new TooLargeError();
    }
    chunks.push(value);
  }
  return Buffer.concat(chunks).toString('utf8');
}

/**
 * Client IP, only ever hashed. On Vercel: ipAddress() (x-real-ip, set by Vercel's proxy).
 * Off Vercel the forwarding headers are client-controlled, so every request counts as 'local'.
 * Consequence: off Vercel (next start, e2e) every client shares ONE IP rate-limit bucket.
 */
export function ipFromHeaders(headers: { get(name: string): string | null }): string {
  if (!vercelEnv()) return 'local';
  return ipAddress({ headers }) || 'unknown';
}

export const clientIp = (req: Request): string => ipFromHeaders(req.headers);

export const isForm = (req: Request): boolean =>
  (req.headers.get('content-type') ?? '').toLowerCase().startsWith('application/x-www-form-urlencoded');

/** Request origin for local link building (`{scheme}://{host}`). */
export function requestOrigin(req: Request): string {
  const host = req.headers.get('host');
  const proto = req.headers.get('x-forwarded-proto')?.split(',')[0]?.trim() || new URL(req.url).protocol.replace(':', '');
  return host ? `${proto}://${host}` : new URL(req.url).origin;
}
