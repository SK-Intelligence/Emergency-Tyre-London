// Server-side click counters (plan L5, Hobby plan: no Vercel custom events).
// Privacy: no raw IP, no user agent, no cookies. The per-IP rate-limit key is a salted hash with
// TTL 600s. Counts are indicative only (bots, blocked beacons, shared devices).
// ai_landing counts are indicative too: anyone can POST a same-origin-looking ai_landing with curl, and
// there is no bot or user-agent filter (the UA is never read). Treat them as a rough lower-bound trend.
import { allPages } from './routes';
import { LIMITS } from './ratelimit';

export const EVENT_TYPES = ['call_click', 'whatsapp_click', 'email_click', 'message_click', 'callback_submit', 'ai_landing'] as const;
export type EventType = (typeof EVENT_TYPES)[number];
/** ai_landing buckets (plan L3). Only the bucket is stored, never the raw referrer. */
export const AI_SOURCES = ['chatgpt', 'perplexity', 'copilot', 'gemini', 'claude'] as const;
export type AiSource = (typeof AI_SOURCES)[number];

/** Where the visit came from. Worked out in the browser; only this word is sent, never the referrer or click id. */
export const VISIT_SOURCES = ['ad', 'search', 'ai', 'social', 'referral', 'site', 'direct', 'unknown'] as const;
export type VisitSource = (typeof VISIT_SOURCES)[number];

export const EVENT_TTL_SEC = 90 * 24 * 3600;
/** All events across all keys per UTC day; over it, writes are skipped (protects the Upstash quota). */
export const EVENT_DAILY_CAP = 5000;
export const EVENT_IP_DAILY = LIMITS.eventIpDay;
/** ai_landing has its own global daily cap, so it can never use up the conversion-event cap. */
export const AI_EVENT_DAILY_CAP = 1000;
export const AI_EVENT_IP_DAILY = LIMITS.aiEventIpDay;
const CAP_KEY_TTL_SEC = 2 * 24 * 3600;
export const EVENT_OTHER_PATH = '/other';

const known = new Set(allPages.map((p) => p.path));
known.add('/call-me-back');

export const isEventType = (v: unknown): v is EventType => typeof v === 'string' && (EVENT_TYPES as readonly string[]).includes(v);
export const isAiSource = (v: unknown): v is AiSource => typeof v === 'string' && (AI_SOURCES as readonly string[]).includes(v);

export const isVisitSource = (v: unknown): v is VisitSource => typeof v === 'string' && (VISIT_SOURCES as readonly string[]).includes(v);

/** Known route -> itself (query, hash and trailing slash stripped); anything else -> '/other'. */
export function normEventPath(raw: unknown): string {
  if (typeof raw !== 'string') return EVENT_OTHER_PATH;
  const p = raw.slice(0, 200).split(/[?#]/)[0].replace(/(.)\/+$/, '$1');
  return known.has(p) ? p : EVENT_OTHER_PATH;
}

export const utcDay = (now: number = Date.now()): string => new Date(now).toISOString().slice(0, 10).replaceAll('-', '');
export const eventKey = (day: string, type: EventType, path: string): string => `ev:${day}:${type}:${path}`;
export const sourceKey = (day: string, type: EventType, from: VisitSource): string => `evs:${day}:${type}:${from}`;
export const ipDayKey = (day: string, ipHash: string): string => `evip:${day}:${ipHash}`;
export const capKey = (day: string): string => `evcap:${day}`;
export const aiEventKey = (day: string, src: AiSource, path: string): string => `ev:${day}:ai_landing:${src}:${path}`;
export const aiIpDayKey = (day: string, ipHash: string): string => `evipai:${day}:${ipHash}`;
export const aiCapKey = (day: string): string => `evcapai:${day}`;

// KEYS[1] = per-IP daily counter, KEYS[2] = global daily cap counter, KEYS[3] = event counter,
// KEYS[4] = visit-source counter (absent for ai_landing).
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
if KEYS[4] then
  local s = redis.call('INCR', KEYS[4])
  if s == 1 then redis.call('EXPIRE', KEYS[4], tonumber(ARGV[4])) end
end
return 1
`;
export const eventScriptArgs = (day: string, type: Exclude<EventType, 'ai_landing'>, path: string, ipHash: string, from: VisitSource = 'unknown') => ({
  keys: [ipDayKey(day, ipHash), capKey(day), eventKey(day, type, path), sourceKey(day, type, from)],
  args: [String(EVENT_IP_DAILY), String(EVENT_DAILY_CAP), String(CAP_KEY_TTL_SEC), String(EVENT_TTL_SEC)],
});
/** Same EVENT_SCRIPT, with the ai_landing per-IP day key, cap key and limits. */
export const aiEventScriptArgs = (day: string, src: AiSource, path: string, ipHash: string) => ({
  keys: [aiIpDayKey(day, ipHash), aiCapKey(day), aiEventKey(day, src, path)],
  args: [String(AI_EVENT_IP_DAILY), String(AI_EVENT_DAILY_CAP), String(CAP_KEY_TTL_SEC), String(EVENT_TTL_SEC)],
});

// Per-instance memo: once the script reports the global cap hit, this instance makes no more Redis
// calls for events that UTC day (quota protection), and logs the cap once. ai_landing has its own memo,
// so reaching the AI cap never stops conversion events.
type CapScope = 'main' | 'ai';
const capDay: Record<CapScope, string | null> = { main: null, ai: null };
export const capReachedToday = (day: string, scope: CapScope = 'main'): boolean => capDay[scope] === day;
/** Returns true the first time per instance per day (caller logs then). */
export function markCapReached(day: string, scope: CapScope = 'main'): boolean {
  const first = capDay[scope] !== day;
  capDay[scope] = day;
  return first;
}

// Per-instance over-limit memo: once the script reports an IP over its daily limit (returns 2), later
// requests from that hashed IP in the same scope get 429 with no Redis call that UTC day. Bounded:
// the oldest entry is dropped past OVER_LIMIT_MEMO_MAX; cleared when the day changes.
export const OVER_LIMIT_MEMO_MAX = 5000;
let overDay: string | null = null;
const overIps = new Set<string>();
export const overIpLimitToday = (day: string, scope: CapScope, ipHash: string): boolean =>
  overDay === day && overIps.has(`${scope}:${ipHash}`);
export function markOverIpLimit(day: string, scope: CapScope, ipHash: string): void {
  if (overDay !== day) {
    overIps.clear();
    overDay = day;
  }
  const k = `${scope}:${ipHash}`;
  overIps.delete(k);
  if (overIps.size >= OVER_LIMIT_MEMO_MAX) overIps.delete(overIps.values().next().value as string);
  overIps.add(k);
}

export const resetEventMemo = (): void => {
  capDay.main = null;
  capDay.ai = null;
  overDay = null;
  overIps.clear();
};
