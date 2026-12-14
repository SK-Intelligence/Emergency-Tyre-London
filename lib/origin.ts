// Origin allowlist for state-changing POSTs (plan §5 Lane C). CSRF defence for browsers.
import { site, vercelEnv } from './config';

type HeaderLike = { get(name: string): string | null };

const norm = (o: string): string | null => {
  try {
    const u = new URL(o);
    if (u.protocol !== 'http:' && u.protocol !== 'https:') return null;
    return u.origin;
  } catch {
    return null;
  }
};

/** Exact origins allowed for this request (localhost wildcard is checked separately). */
export function allowedOrigins(headers: HeaderLike, requestUrl: string): Set<string> {
  const out = new Set<string>();
  const add = (o: string | undefined | null) => {
    const n = o ? norm(o) : null;
    if (n) out.add(n);
  };
  const host = headers.get('host');
  if (host) {
    let scheme = headers.get('x-forwarded-proto')?.split(',')[0]?.trim();
    if (!scheme) {
      try {
        scheme = new URL(requestUrl).protocol.replace(':', '');
      } catch {
        scheme = 'https';
      }
    }
    if (scheme === 'http' || scheme === 'https') add(`${scheme}://${host}`);
  }
  for (const v of [process.env.VERCEL_URL, process.env.VERCEL_BRANCH_URL, process.env.VERCEL_PROJECT_PRODUCTION_URL]) {
    if (v) add(`https://${v}`);
  }
  add(site.domain);
  for (const o of (process.env.ALLOWED_ORIGINS ?? '').split(',')) add(o.trim());
  return out;
}

const LOCAL_RE = /^http:\/\/(localhost|127\.0\.0\.1)(:\d{1,5})?$/;

export function isOriginAllowed(headers: HeaderLike, requestUrl: string): boolean {
  const origin = headers.get('origin');
  if (!origin) return headers.get('sec-fetch-site') === 'same-origin';
  // Pages with Referrer-Policy: no-referrer (/q, /drive) send "Origin: null" on form POSTs.
  // Accept that only when the browser itself vouches the POST is same-origin (Sec-Fetch-Site is
  // a forbidden header; sandboxed/opaque or cross-site initiators never get "same-origin").
  if (origin === 'null') return headers.get('sec-fetch-site') === 'same-origin';
  const n = norm(origin);
  if (!n) return false;
  if (!vercelEnv() && LOCAL_RE.test(n)) return true;
  return allowedOrigins(headers, requestUrl).has(n);
}
