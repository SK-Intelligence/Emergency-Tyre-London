// POST /api/track/[id]/ping?e=&sig= — the driver's phone posts its latest position (track-drive only).
// Body JSON {lat, lng, accuracy, heading, speed, ts}. Only the latest point is kept (lib/tracking.ts).
// Per-job rate limit: one ping per TRACK.minPingIntervalMs, enforced atomically in Redis.
import { site } from '@/lib/config';
import { countJob } from '@/lib/job-counts';
import { errName, log } from '@/lib/log';
import { isOriginAllowed } from '@/lib/origin';
import { createDeadline } from '@/lib/deadline';
import { isRequestId } from '@/lib/queue';
import { hit, memoryHit, trackWriteBuckets } from '@/lib/ratelimit';
import { redisConfigured } from '@/lib/redis';
import { verifyTrack } from '@/lib/sign';
import { checkPing, recordPing } from '@/lib/tracking';
import { TooLargeError, clientIp, json, readCapped } from '../../../_lib/http';

export const runtime = 'nodejs';
export const preferredRegion = 'lhr1';
export const dynamic = 'force-dynamic';

type Ctx = { params: Promise<{ id: string }> };
const H = { 'referrer-policy': 'no-referrer' };

export async function POST(req: Request, ctx: Ctx): Promise<Response> {
  const { id } = await ctx.params;
  if (!isRequestId(id)) return json({ ok: false, error: 'not_found' }, 404, H);
  let raw: string;
  try {
    raw = await readCapped(req, 1024);
  } catch (e) {
    return json({ ok: false, error: e instanceof TooLargeError ? 'too_large' : 'bad_request' }, e instanceof TooLargeError ? 413 : 400, H);
  }
  if (!isOriginAllowed(req.headers, req.url)) return json({ ok: false, error: 'forbidden_origin' }, 403, H);
  const q = new URL(req.url).searchParams;
  if (!verifyTrack('track-drive', id, q.get('e'), q.get('sig'))) return json({ ok: false, error: 'bad_signature' }, 403, H);

  let body: unknown;
  try {
    body = JSON.parse(raw);
  } catch {
    return json({ ok: false, error: 'invalid' }, 400, H);
  }
  const c = checkPing(body);
  if (!c.ok) return json({ ok: false, error: c.error }, c.error === 'out_of_area' ? 422 : 400, H);
  if (!redisConfigured()) return json({ ok: false, error: 'unavailable' }, 503, H);
  const exp = Number(q.get('e'));

  // Per-job and per-IP limits before the script: a cheap per-instance pre-limit, then the shared one.
  const ip = clientIp(req);
  const limited = (retryAfterSec: number) => json({ ok: false, error: 'rate_limited' }, 429, { ...H, 'retry-after': String(retryAfterSec) });
  const pre = memoryHit(trackWriteBuckets('ping', ip, id, true));
  if (!pre.ok) return limited(pre.retryAfterSec);
  const rl = await hit(trackWriteBuckets('ping', ip, id), createDeadline(site.queue.redisTimeoutMs * 2));
  if (!rl.ok) return limited(rl.retryAfterSec);

  try {
    const r = await recordPing(id, c.ping, exp, Date.now(), AbortSignal.timeout(site.queue.redisTimeoutMs));
    if (r.kind === 'ended') return json({ ok: false, error: 'ended' }, 410, H);
    if (r.kind === 'too_soon') return limited(Math.max(1, Math.ceil(r.retryMs / 1000)));
    if (r.first) await countJob('tracking');
    return json({ ok: true }, 200, H);
  } catch (e) {
    // Never log coordinates.
    log('track_ping_unavailable', { err: errName(e) });
    return json({ ok: false, error: 'unavailable' }, 503, H);
  }
}
