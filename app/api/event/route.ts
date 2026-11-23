// POST /api/event: counts call / WhatsApp / callback actions per day, type and page (plan L5).
// Body: JSON, sent as text/plain by navigator.sendBeacon: { type, path }. 204 on success; never
// stores a raw IP or user agent. Disallowed in robots (/api/).
import { createDeadline, stepSignal } from '@/lib/deadline';
import { site } from '@/lib/config';
import { EVENT_SCRIPT, eventScriptArgs, isEventType, normEventPath, utcDay } from '@/lib/events';
import { errName, log } from '@/lib/log';
import { isOriginAllowed } from '@/lib/origin';
import { eventBuckets, hit } from '@/lib/ratelimit';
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

  const rl = await hit(eventBuckets(clientIp(req)), deadline);
  if (!rl.ok) return empty(429, { 'retry-after': String(rl.retryAfterSec) });

  if (!redisConfigured()) {
    log('site_event', { type, path });
    return empty(204);
  }
  const { keys, args } = eventScriptArgs(utcDay(), type, path);
  try {
    const counted = await redisCall(stepSignal(deadline, site.queue.redisTimeoutMs), (r) => r.eval<string[], number>(EVENT_SCRIPT, keys, args));
    if (Number(counted) === 0) log('site_event_cap_reached', { type });
  } catch (e) {
    log('site_event_unavailable', { err: errName(e) });
  }
  return empty(204);
}
