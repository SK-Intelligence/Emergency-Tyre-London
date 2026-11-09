// Shared callback queue on Upstash Redis (plan D5). Every operation is ONE Lua script call.
// Keys:
//   q:seq                 INCR counter (strict FIFO score, no same-ms ties)
//   q:open   ZSET         member=requestId, score=seq
//   q:age    ZSET         member=requestId, score=createdAt (stale guard)
//   q:req:{id} HASH       status, createdAt, position0, deadline, masked (last 3 digits), markedAt, by
//   q:stat:unmarked:{yyyy-mm-dd}  entries that aged out while still open (London date)
import { randomBytes } from 'node:crypto';
import { site } from './config';
import type { QueueStatus } from './callback-contract';
import { redisCall } from './redis';

export const K = {
  seq: 'q:seq',
  open: 'q:open',
  age: 'q:age',
  reqPrefix: 'q:req:',
  req: (id: string) => `q:req:${id}`,
  unmarked: (date: string) => `q:stat:unmarked:${date}`,
};

const REQUEST_ID_RE = /^[A-Za-z0-9_-]{22}$/;

/** 128-bit random, base64url, 22 chars. Opaque and unguessable. */
export const newRequestId = (): string => randomBytes(16).toString('base64url');
export const isRequestId = (s: unknown): s is string => typeof s === 'string' && REQUEST_ID_RE.test(s);

/** yyyy-mm-dd in Europe/London (the owner's day). */
export function londonDate(ts: number): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Europe/London',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date(ts));
}

/**
 * Fixed countdown deadline. With a queue: base + perAhead x (position - 1); without: base.
 * null when the offset exceeds maxCountdownSec (no ring).
 */
export function computeDeadline(createdAt: number, position: number | null): number | null {
  const q = site.queue;
  const offsetSec = q.baseSec + (position === null ? 0 : q.perAheadSec * (position - 1));
  return offsetSec > q.maxCountdownSec ? null : createdAt + offsetSec * 1000;
}

// Shared prune: drop ids older than the stale cutoff from q:open + q:age; count still-open ones.
// KEYS[1]=q:open KEYS[2]=q:age KEYS[3]=unmarked counter; ARGV[1]=cutoff ARGV[2]=req prefix
const PRUNE = `
local stale = redis.call('ZRANGEBYSCORE', KEYS[2], '-inf', ARGV[1])
for _, sid in ipairs(stale) do
  if redis.call('ZREM', KEYS[1], sid) == 1 then
    if redis.call('HGET', ARGV[2] .. sid, 'status') == 'open' then
      redis.call('INCR', KEYS[3])
      redis.call('EXPIRE', KEYS[3], 259200)
    end
  end
end
if #stale > 0 then redis.call('ZREMRANGEBYSCORE', KEYS[2], '-inf', ARGV[1]) end
`;

// KEYS: open, age, unmarked, seq, req   ARGV: cutoff, prefix, id, now, ttlSec, masked, baseSec, perAheadSec, maxSec
export const ENQUEUE_SCRIPT = `${PRUNE}
local now = tonumber(ARGV[4])
local seq = redis.call('INCR', KEYS[4])
redis.call('ZADD', KEYS[1], seq, ARGV[3])
redis.call('ZADD', KEYS[2], now, ARGV[3])
local pos = redis.call('ZRANK', KEYS[1], ARGV[3]) + 1
local offset = tonumber(ARGV[7]) + tonumber(ARGV[8]) * (pos - 1)
local deadline = -1
if offset <= tonumber(ARGV[9]) then deadline = now + offset * 1000 end
redis.call('HSET', KEYS[5], 'status', 'open', 'createdAt', ARGV[4], 'position0', pos, 'deadline', deadline, 'masked', ARGV[6])
redis.call('EXPIRE', KEYS[5], tonumber(ARGV[5]))
return {pos, deadline}
`;

// KEYS: open, age, unmarked, req   ARGV: cutoff, prefix, id
export const POLL_SCRIPT = `${PRUNE}
local st = redis.call('HGET', KEYS[4], 'status')
if not st then return {'expired', -1} end
if st ~= 'open' then return {st, -1} end
local r = redis.call('ZRANK', KEYS[1], ARGV[3])
if not r then return {'open', -1} end
return {'open', r + 1}
`;

// KEYS: open, age, req   ARGV: id, newStatus, now, by
export const MARK_SCRIPT = `
local st = redis.call('HGET', KEYS[3], 'status')
if not st then return {'expired', '', '', 0} end
if st ~= 'open' then
  return {st, redis.call('HGET', KEYS[3], 'markedAt') or '', redis.call('HGET', KEYS[3], 'by') or '', 0}
end
redis.call('HSET', KEYS[3], 'status', ARGV[2], 'markedAt', ARGV[3], 'by', ARGV[4])
redis.call('ZREM', KEYS[1], ARGV[1])
redis.call('ZREM', KEYS[2], ARGV[1])
return {ARGV[2], ARGV[3], ARGV[4], 1}
`;

// KEYS: open, age   ARGV: id. Leaves q:req:{id} (status 'open', normal TTL) in place.
export const DETACH_SCRIPT = `
redis.call('ZREM', KEYS[1], ARGV[1])
return redis.call('ZREM', KEYS[2], ARGV[1])
`;

// KEYS: open, age, req   ARGV: id
export const REMOVE_SCRIPT = `
redis.call('ZREM', KEYS[1], ARGV[1])
redis.call('ZREM', KEYS[2], ARGV[1])
return redis.call('DEL', KEYS[3])
`;

const cutoff = (now: number) => String(now - site.queue.staleAfterMin * 60_000);
const num = (v: unknown) => Number(v);

export type EnqueueResult = { position: number; deadline: number | null };

/** Atomic enqueue. Throws on Redis error/timeout (caller degrades to queue:null). */
export async function enqueue(
  id: string,
  maskedLast3: string,
  now: number,
  signal: AbortSignal,
): Promise<EnqueueResult> {
  const q = site.queue;
  const res = await redisCall(signal, (r) =>
    r.eval<string[], [number, number]>(
      ENQUEUE_SCRIPT,
      [K.open, K.age, K.unmarked(londonDate(now)), K.seq, K.req(id)],
      [
        cutoff(now),
        K.reqPrefix,
        id,
        String(now),
        String(q.requestTtlMin * 60),
        maskedLast3,
        String(q.baseSec),
        String(q.perAheadSec),
        String(q.maxCountdownSec),
      ],
    ),
  );
  const deadline = num(res[1]);
  return { position: num(res[0]), deadline: deadline < 0 ? null : deadline };
}

export type StatusResult = { status: QueueStatus; position: number | null };

/** Prune + rank + status in one call. Throws on Redis error/timeout. */
export async function getStatus(id: string, now: number, signal: AbortSignal): Promise<StatusResult> {
  const res = await redisCall(signal, (r) =>
    r.eval<string[], [string, number]>(
      POLL_SCRIPT,
      [K.open, K.age, K.unmarked(londonDate(now)), K.req(id)],
      [cutoff(now), K.reqPrefix, id],
    ),
  );
  const status = String(res[0]) as QueueStatus;
  const pos = num(res[1]);
  return { status, position: status === 'open' && pos > 0 ? pos : null };
}

export type MarkResult = {
  status: QueueStatus;
  markedAt: number | null;
  by: 'dispatcher' | 'customer' | null;
  changed: boolean;
};

/** Idempotent: an already-closed request keeps its first status/time. */
export async function mark(
  id: string,
  status: 'called' | 'cancelled',
  by: 'dispatcher' | 'customer',
  now: number,
  signal: AbortSignal,
): Promise<MarkResult> {
  const res = await redisCall(signal, (r) =>
    r.eval<string[], [string, string, string, number]>(
      MARK_SCRIPT,
      [K.open, K.age, K.req(id)],
      [id, status, String(now), by],
    ),
  );
  const markedAt = res[1] ? num(res[1]) : null;
  const who = String(res[2] ?? '');
  return {
    status: String(res[0]) as QueueStatus,
    markedAt: Number.isFinite(markedAt) ? markedAt : null,
    by: who === 'dispatcher' || who === 'customer' ? who : null,
    changed: num(res[3]) === 1,
  };
}

/**
 * Take an entry out of the live queue (no position, never counted ahead of anyone, never pruned
 * into the unmarked counter) but KEEP its record: used for email_only, where the dispatcher's
 * emailed Mark-as-called / No-answer links must still find the request. Status stays 'open'
 * until marked; the hash expires with its normal TTL. Polls see {status:'open', position:null}.
 */
export async function detachEntry(id: string, signal: AbortSignal): Promise<void> {
  await redisCall(signal, (r) => r.eval(DETACH_SCRIPT, [K.open, K.age], [id]));
}

/** Remove an entry entirely (failed / error paths: no alert was sent, the customer is told to call). */
export async function removeEntry(id: string, signal: AbortSignal): Promise<void> {
  await redisCall(signal, (r) => r.eval(REMOVE_SCRIPT, [K.open, K.age, K.req(id)], [id]));
}

export type EntryInfo = {
  status: QueueStatus;
  createdAt: number | null;
  masked: string | null;
  markedAt: number | null;
  by: string | null;
};

/** Masked info for the dispatcher confirm page. Missing hash => expired. */
export async function getEntry(id: string, signal: AbortSignal): Promise<EntryInfo> {
  const fields = ['status', 'createdAt', 'masked', 'markedAt', 'by'];
  const raw = (await redisCall(signal, (r) => r.hmget(K.req(id), ...fields))) as unknown;
  // automaticDeserialization:false => array in field order; tolerate the object shape too.
  const res: Record<string, unknown> = Array.isArray(raw)
    ? Object.fromEntries(fields.map((f, i) => [f, raw[i]]))
    : ((raw as Record<string, unknown> | null) ?? {});
  const v = (k: string): string | null => (res[k] != null ? String(res[k]) : null);
  const status = v('status');
  if (!status) return { status: 'expired', createdAt: null, masked: null, markedAt: null, by: null };
  return {
    status: status as QueueStatus,
    createdAt: v('createdAt') ? num(v('createdAt')) : null,
    masked: v('masked'),
    markedAt: v('markedAt') ? num(v('markedAt')) : null,
    by: v('by'),
  };
}

/** Entries that aged out unmarked on a London date (daily self-test). */
export async function unmarkedCount(date: string, signal: AbortSignal): Promise<number> {
  const v = await redisCall(signal, (r) => r.get<string>(K.unmarked(date)));
  return v ? num(v) : 0;
}
