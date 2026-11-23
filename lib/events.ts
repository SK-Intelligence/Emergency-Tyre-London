// Server-side click counters (plan L5, Hobby plan: no Vercel custom events).
// Privacy: no raw IP, no user agent, no cookies. The per-IP rate-limit key is a salted hash with
// TTL 600s. Counts are indicative only (bots, blocked beacons, shared devices).
import { allPages } from './routes';

export const EVENT_TYPES = ['call_click', 'whatsapp_click', 'callback_submit'] as const;
export type EventType = (typeof EVENT_TYPES)[number];

export const EVENT_TTL_SEC = 90 * 24 * 3600;
/** All events across all keys per UTC day; over it, writes are skipped (protects the Upstash quota). */
export const EVENT_DAILY_CAP = 5000;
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
export const capKey = (day: string): string => `evcap:${day}`;

// KEYS[1] = daily cap counter, KEYS[2] = event counter. ARGV = cap, cap ttl, event ttl.
// One atomic script: the TTL is set only when INCR returns 1, so a key can never be left without one.
// Returns 1 when counted, 0 when the daily cap was hit (the event counter is then not touched).
export const EVENT_SCRIPT = `
local g = redis.call('INCR', KEYS[1])
if g == 1 then redis.call('EXPIRE', KEYS[1], tonumber(ARGV[2])) end
if g > tonumber(ARGV[1]) then return 0 end
local c = redis.call('INCR', KEYS[2])
if c == 1 then redis.call('EXPIRE', KEYS[2], tonumber(ARGV[3])) end
return 1
`;
export const eventScriptArgs = (day: string, type: EventType, path: string) => ({
  keys: [capKey(day), eventKey(day, type, path)],
  args: [String(EVENT_DAILY_CAP), String(CAP_KEY_TTL_SEC), String(EVENT_TTL_SEC)],
});
