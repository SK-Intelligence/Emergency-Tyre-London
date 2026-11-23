// Server-side click counters (plan L5, Hobby plan: no Vercel custom events).
// Privacy: no raw IP, no user agent, no cookies. The per-IP rate-limit key is a salted hash with
// TTL 600s. Counts are indicative only (bots, blocked beacons, shared devices).
import { allPages } from './routes';
import { LIMITS } from './ratelimit';

export const EVENT_TYPES = ['call_click', 'whatsapp_click', 'callback_submit'] as const;
export type EventType = (typeof EVENT_TYPES)[number];

export const EVENT_TTL_SEC = 90 * 24 * 3600;
/** All events across all keys per UTC day; over it, writes are skipped (protects the Upstash quota). */
export const EVENT_DAILY_CAP = 5000;
export const EVENT_IP_DAILY = LIMITS.eventIpDay;
const CAP_KEY_TTL_SEC = 2 * 24 * 3600;
export const EVENT_OTHER_PATH = '/other';

const known = new Set(allPages.map((p) => p.path));
known.add('/call-me-back');

export const isEventType = (v: unknown): v is EventType => typeof v === 'string' && (EVENT_TYPES as readonly string[]).includes(v);

/** Known route -> itself (query, hash and trailing slash stripped); anything else -> '/other'. */
export function normEventPath(raw: unknown): string {
  if (typeof raw !== 'string') return EVENT_OTHER_PATH;
  const p = raw.slice(0, 200).split(/[?#]/)[0].replace(/(.)\/+$/, '$1');
  return known.has(p) ? p : EVENT_OTHER_PATH;
}

export const utcDay = (now: number = Date.now()): string => new Date(now).toISOString().slice(0, 10).replaceAll('-', '');
export const eventKey = (day: string, type: EventType, path: string): string => `ev:${day}:${type}:${path}`;
export const ipDayKey = (day: string, ipHash: string): string => `evip:${day}:${ipHash}`;
export const capKey = (day: string): string => `evcap:${day}`;

// KEYS[1] = per-IP daily counter, KEYS[2] = global daily cap counter, KEYS[3] = event counter.
// ARGV = ip day limit, global cap, counter ttl (2 days), event ttl. One atomic script: a TTL is set only
// when INCR returns 1, so no key can be left without one.
// Returns 1 counted, 2 this IP is over its daily limit, 0 global daily cap reached. An over-limit
// request never touches the global counter or the event counter.
export const EVENT_SCRIPT = `
local i = redis.call('INCR', KEYS[1])
if i == 1 then redis.call('EXPIRE', KEYS[1], tonumber(ARGV[3])) end
if i > tonumber(ARGV[1]) then return 2 end
local g = redis.call('INCR', KEYS[2])
if g == 1 then redis.call('EXPIRE', KEYS[2], tonumber(ARGV[3])) end
if g > tonumber(ARGV[2]) then return 0 end
local c = redis.call('INCR', KEYS[3])
if c == 1 then redis.call('EXPIRE', KEYS[3], tonumber(ARGV[4])) end
return 1
`;
export const eventScriptArgs = (day: string, type: EventType, path: string, ipHash: string) => ({
  keys: [ipDayKey(day, ipHash), capKey(day), eventKey(day, type, path)],
  args: [String(EVENT_IP_DAILY), String(EVENT_DAILY_CAP), String(CAP_KEY_TTL_SEC), String(EVENT_TTL_SEC)],
});

// Per-instance memo: once the script reports the global cap hit, this instance makes no more Redis
// calls for events that UTC day (quota protection), and logs the cap once.
let capDay: string | null = null;
export const capReachedToday = (day: string): boolean => capDay === day;
/** Returns true the first time per instance per day (caller logs then). */
export function markCapReached(day: string): boolean {
  const first = capDay !== day;
  capDay = day;
  return first;
}
export const resetEventMemo = (): void => {
  capDay = null;
};
