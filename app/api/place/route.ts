// POST /api/place {lat,lng} -> {postcode, area} | {postcode:null}. Nearest postcode for the chat's
// pin card. POST (not GET) so coordinates never sit in a URL or an access log.
// Order: 512 B cap -> origin -> zod (UK bbox) -> per-IP + global rate limit -> cached lookup.
import { createDeadline } from '@/lib/deadline';
import { log } from '@/lib/log';
import { isOriginAllowed } from '@/lib/origin';
import { lookupPlace, placeQuerySchema } from '@/lib/place';
import { hit, placeBuckets } from '@/lib/ratelimit';
import { TooLargeError, clientIp, json, readCapped } from '../_lib/http';

export const runtime = 'nodejs';
export const preferredRegion = 'lhr1';
export const dynamic = 'force-dynamic';

const MAX_BODY_BYTES = 512;

export async function POST(req: Request): Promise<Response> {
  let raw: string;
  try {
    raw = await readCapped(req, MAX_BODY_BYTES);
  } catch (e) {
    return json({ ok: false, error: e instanceof TooLargeError ? 'too_large' : 'bad_request' }, e instanceof TooLargeError ? 413 : 400);
  }
  if (!isOriginAllowed(req.headers, req.url)) {
    log('place', { outcome: 'forbidden_origin' });
    return json({ ok: false, error: 'forbidden_origin' }, 403);
  }
  let input: unknown;
  try {
    input = JSON.parse(raw);
  } catch {
    return json({ ok: false, error: 'invalid' }, 400);
  }
  const parsed = placeQuerySchema.safeParse(input);
  if (!parsed.success) {
    log('place', { outcome: 'invalid' });
    return json({ ok: false, error: 'invalid' }, 400);
  }

  const rl = await hit(placeBuckets(clientIp(req)), createDeadline(1000));
  if (!rl.ok) {
    log('place', { outcome: 'rate_limited' });
    return json({ ok: false, error: 'rate_limited' }, 429, { 'retry-after': String(rl.retryAfterSec) });
  }

  const t0 = Date.now();
  const { place, outcome } = await lookupPlace(parsed.data.lat, parsed.data.lng);
  log('place', { outcome, ms: Date.now() - t0 });
  return json(place ? { postcode: place.postcode, area: place.area } : { postcode: null });
}
