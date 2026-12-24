// POST /api/event: counts call / WhatsApp / callback actions per day, type and page (plan L5).
// Body: JSON, sent as text/plain by navigator.sendBeacon: { type, path, from? } or, for ai_landing only,
// { type, path, src } (plan L3). 204 on success; never stores a raw IP, user agent or referrer. Disallowed in robots (/api/).
import { createDeadline, stepSignal } from '@/lib/deadline';
import { site } from '@/lib/config';
import {
  type AiSource,
  EVENT_SCRIPT,
  aiEventScriptArgs,
  capReachedToday,
  eventScriptArgs,
  isAiSource,
  isEventType,
  isVisitSource,
  markCapReached,
  markOverIpLimit,
  normEventPath,
  overIpLimitToday,
  utcDay,
} from '@/lib/events';
import { errName, log } from '@/lib/log';
import { isOriginAllowed } from '@/lib/origin';
import { aiEventBuckets, aiEventPreBuckets, eventBuckets, eventPreBuckets, hashKey, hit, memoryHit, normIp } from '@/lib/ratelimit';
import { redisCall, redisConfigured } from '@/lib/redis';
import { TooLargeError, NO_STORE, clientIp, readCapped } from '../_lib/http';

export const runtime = 'nodejs';
export const preferredRegion = 'lhr1';
export const dynamic = 'force-dynamic';

const MAX_BODY = 256;
const empty = (status: number, headers: Record<string, string> = {}) => new Response(null, { status, headers: { ...NO_STORE, ...headers } });

export async function POST(req: Request): Promise<Response> {
  if (!isOriginAllowed(req.headers, req.url)) return empty(403);
  const deadline = createDeadline(site.queue.redisTimeoutMs * 2);

  let body: unknown;
  try {
    body = JSON.parse(await readCapped(req, MAX_BODY));
  } catch (e) {
    return empty(e instanceof TooLargeError ? 413 : 400);
  }
  const b = body && typeof body === 'object' ? (body as Record<string, unknown>) : null;
  if (!b || !isEventType(b.type)) return empty(400);
  const type = b.type;
  const path = normEventPath(b.path);
  // src is required (and allow-listed) on ai_landing, and forbidden on every other type.
  let ai: AiSource | null = null;
  let scriptArgs: (day: string, ipHash: string) => { keys: string[]; args: string[] };
  if (type === 'ai_landing') {
    if (!isAiSource(b.src)) return empty(400);
    const src = b.src;
    ai = src;
    scriptArgs = (d, h) => aiEventScriptArgs(d, src, path, h);
  } else {
    if ('src' in b || ('from' in b && !isVisitSource(b.from))) return empty(400);
    const from = isVisitSource(b.from) ? b.from : 'unknown'; // pages cached before this field existed
    scriptArgs = (d, h) => eventScriptArgs(d, type, path, h, from);
  }
  const scope = ai ? 'ai' : 'main';

  const ip = clientIp(req);
  const day = utcDay();
  // No Redis call before these cheap checks: a per-instance burst limit, the cap memo, then the
  // over-limit memo (this hashed IP already hit its daily limit on this instance).
  // ai_landing uses its own buckets, cap and memo throughout, so it can never starve call_click.
  const pre = memoryHit(ai ? aiEventPreBuckets(ip) : eventPreBuckets(ip));
  if (!pre.ok) return empty(429, { 'retry-after': String(pre.retryAfterSec) });
  if (capReachedToday(day, scope)) return empty(204);
  const ipHash = hashKey(normIp(ip));
  if (overIpLimitToday(day, scope, ipHash)) return empty(429, { 'retry-after': '3600' });

  const rl = await hit(ai ? aiEventBuckets(ip) : eventBuckets(ip), deadline);
  if (!rl.ok) return empty(429, { 'retry-after': String(rl.retryAfterSec) });

  if (!redisConfigured()) {
    log('site_event', ai ? { type, src: ai, path } : { type, path });
    return empty(204);
  }
  const { keys, args } = scriptArgs(day, ipHash);
  try {
    const out = Number(await redisCall(stepSignal(deadline, site.queue.redisTimeoutMs), (r) => r.eval<string[], number>(EVENT_SCRIPT, keys, args)));
    if (out === 0 && markCapReached(day, scope)) log('site_event_cap_reached', { type });
    if (out === 2) {
      markOverIpLimit(day, scope, ipHash);
      return empty(429, { 'retry-after': '3600' });
    }
  } catch (e) {
    log('site_event_unavailable', { err: errName(e) });
  }
  return empty(204);
}
