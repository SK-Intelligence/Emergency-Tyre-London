// Shared callback queue on Upstash Redis (plan D5). Every operation is ONE Lua script call.
// Keys:
//   q:seq                 INCR counter (strict FIFO score, no same-ms ties)
//   q:open   ZSET         member=requestId, score=seq
//   q:age    ZSET         member=requestId, score=createdAt (stale guard)
//   q:req:{id} HASH       status, createdAt, position0, deadline, masked (last 3 digits), markedAt, by,
//                         tel (customer's WhatsApp digits, only for the review request; deleted on
//                         cancel / done), doneAt
//   q:review:{id}         review-request claim (SET NX): 'pending:{ms}' | 'sent' | 'failed' | 'no_number'. No PII.
//   q:stat:unmarked:{yyyy-mm-dd}  entries that aged out while still open (London date)
import { randomBytes } from 'node:crypto';
import { site } from './config';
import type { QueueStatus } from './callback-contract';
import { redisCall } from './redis';
import { waRecipient } from './phone';
import { JOB_TTL_MS } from './sign';

/**
 * Internal status. 'done' (job finished) never reaches the customer's poll: the frozen contract
 * only knows QueueStatus, so getStatus reports a done job as 'called' (which it was).
 */
export type RequestStatus = QueueStatus | 'done';

export const K = {
  seq: 'q:seq',
  open: 'q:open',
  age: 'q:age',
  reqPrefix: 'q:req:',
  req: (id: string) => `q:req:${id}`,
  unmarked: (date: string) => `q:stat:unmarked:${date}`,
  review: (id: string) => `q:review:${id}`,
};

/** Set when the review request is opened, so it outlives the job record. */
export const REVIEW_FLAG_TTL_SEC = JOB_TTL_MS / 1000;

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

// KEYS: open, age, unmarked, seq, req
// ARGV: cutoff, prefix, id, now, ttlSec, masked, baseSec, perAheadSec, maxSec, tel ('' = none)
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
if ARGV[10] and ARGV[10] ~= '' then redis.call('HSET', KEYS[5], 'tel', ARGV[10]) end
redis.call('EXPIRE', KEYS[5], tonumber(ARGV[5]))
return {pos, deadline}
`;

// KEYS: open, age, unmarked, req   ARGV: cutoff, prefix, id, customer cutoff
// The record outlives the customer's wait: past the customer cutoff an unmarked request reads as expired to them.
export const POLL_SCRIPT = `${PRUNE}
local st = redis.call('HGET', KEYS[4], 'status')
if not st then return {'expired', -1} end
if st ~= 'open' then return {st, -1} end
if tonumber(redis.call('HGET', KEYS[4], 'createdAt') or '0') < tonumber(ARGV[4]) then return {'expired', -1} end
local r = redis.call('ZRANK', KEYS[1], ARGV[3])
if not r then return {'open', -1} end
return {'open', r + 1}
`;

// Extend-only: keep an open/called record until createdAt + jobTtlMs (never shorten it). New records already get
// that TTL when queued; this covers requests queued before that change.
const EXTEND_BODY = `
  local ca = tonumber(redis.call('HGET', KEYS[3], 'createdAt') or '0')
  local ttl = math.floor((ca + tonumber(ARGV[5]) - tonumber(ARGV[3])) / 1000)
  if ttl > redis.call('TTL', KEYS[3]) then redis.call('EXPIRE', KEYS[3], ttl) end
`;

// KEYS: open, age, req   ARGV: id, newStatus, now, by, jobTtlMs, oldest createdAt it may close (0 = any age)
export const MARK_SCRIPT = `
local st = redis.call('HGET', KEYS[3], 'status')
if not st then return {'expired', '', '', 0} end
if st ~= 'open' then
  return {st, redis.call('HGET', KEYS[3], 'markedAt') or '', redis.call('HGET', KEYS[3], 'by') or '', 0}
end
if tonumber(redis.call('HGET', KEYS[3], 'createdAt') or '0') < tonumber(ARGV[6]) then
  return {'expired', '', '', 0}
end
redis.call('HSET', KEYS[3], 'status', ARGV[2], 'markedAt', ARGV[3], 'by', ARGV[4])
redis.call('ZREM', KEYS[1], ARGV[1])
redis.call('ZREM', KEYS[2], ARGV[1])
if ARGV[2] == 'called' then
${EXTEND_BODY}
end
return {ARGV[2], ARGV[3], ARGV[4], 1}
`;

// KEYS: open, age, req   ARGV: (unused), (unused), now, (unused), jobTtlMs
// A drive link was issued / opened for this job: keep the record (open or called) for the job's life.
export const EXTEND_SCRIPT = `
local st = redis.call('HGET', KEYS[3], 'status')
if st ~= 'open' and st ~= 'called' then return 0 end
${EXTEND_BODY}
return 1
`;

// KEYS: open, age, req, review   ARGV: id, now, claim ('1'|'0'), flagTtlSec
// open|called -> done (once). With claim, also hands back the number so the dispatcher's phone can open the review
// request, and records when. A job the customer cancelled keeps its status (they often rang instead) but can still be
// asked. 'sent' marks a request that went out automatically before 26 Dec 2026: never offered again.
// Returns {status, changed, tel ('' unless claimed), createdAt}.
export const DONE_SCRIPT = `
local st = redis.call('HGET', KEYS[3], 'status')
if not st then return {'expired', 0, '', ''} end
local ca = redis.call('HGET', KEYS[3], 'createdAt') or ''
local changed = 0
if st == 'open' or st == 'called' then
  redis.call('HSET', KEYS[3], 'status', 'done', 'doneAt', ARGV[2])
  redis.call('ZREM', KEYS[1], ARGV[1])
  redis.call('ZREM', KEYS[2], ARGV[1])
  st = 'done'
  changed = 1
end
local tel = ''
if ARGV[3] == '1' and (st == 'done' or redis.call('HGET', KEYS[3], 'by') == 'customer') and redis.call('GET', KEYS[4]) ~= 'sent' then
  tel = redis.call('HGET', KEYS[3], 'tel') or ''
  if tel ~= '' then redis.call('SET', KEYS[4], 'opened:' .. ARGV[2], 'EX', tonumber(ARGV[4])) end
end
return {st, changed, tel, ca}
`;

// KEYS: open, age   ARGV: id. Leaves q:req:{id} (status 'open') in place.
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
/** Requests older than this are over as far as the customer's own page is concerned. */
const customerCutoff = (now: number) => String(now - site.queue.requestTtlMin * 60_000);
const num = (v: unknown) => Number(v);

export type EnqueueResult = { position: number; deadline: number | null };

/** Atomic enqueue. Throws on Redis error/timeout (caller degrades to queue:null). */
export async function enqueue(
  id: string,
  maskedLast3: string,
  now: number,
  signal: AbortSignal,
  /** Customer's WhatsApp digits (447…), kept with the job record (JOB_TTL_MS); used for the job-done review request. */
  tel = '',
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
        String(JOB_TTL_MS / 1000),
        maskedLast3,
        String(q.baseSec),
        String(q.perAheadSec),
        String(q.maxCountdownSec),
        tel,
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
      [cutoff(now), K.reqPrefix, id, customerCutoff(now)],
    ),
  );
  const raw = String(res[0]) as RequestStatus;
  const status: QueueStatus = raw === 'done' ? 'called' : raw;
  const pos = num(res[1]);
  return { status, position: status === 'open' && pos > 0 ? pos : null };
}

export type MarkResult = {
  status: RequestStatus;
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
  /** Leave the request alone once the customer's own wait is over (a late Call now tap in an old tab). */
  onlyWhileWaiting = false,
): Promise<MarkResult> {
  const res = await redisCall(signal, (r) =>
    r.eval<string[], [string, string, string, number]>(
      MARK_SCRIPT,
      [K.open, K.age, K.req(id)],
      [id, status, String(now), by, String(JOB_TTL_MS), onlyWhileWaiting ? customerCutoff(now) : '0'],
    ),
  );
  const markedAt = res[1] ? num(res[1]) : null;
  const who = String(res[2] ?? '');
  return {
    status: String(res[0]) as RequestStatus,
    markedAt: Number.isFinite(markedAt) ? markedAt : null,
    by: who === 'dispatcher' || who === 'customer' ? who : null,
    changed: num(res[3]) === 1,
  };
}

/**
 * Take an entry out of the live queue (no position, never counted ahead of anyone, never pruned
 * into the unmarked counter) but KEEP its record: used for email_only, where the dispatcher's
 * emailed Mark-as-called / No-answer links must still find the request. Status stays 'open'
 * until marked. Polls see {status:'open', position:null}.
 */
export async function detachEntry(id: string, signal: AbortSignal): Promise<void> {
  await redisCall(signal, (r) => r.eval(DETACH_SCRIPT, [K.open, K.age], [id]));
}

/** Remove an entry entirely (failed / error paths: no alert was sent, the customer is told to call). */
export async function removeEntry(id: string, signal: AbortSignal): Promise<void> {
  await redisCall(signal, (r) => r.eval(REMOVE_SCRIPT, [K.open, K.age, K.req(id)], [id]));
}

export type DoneResult = {
  status: RequestStatus;
  /** true only for the tap that moved the job to done. */
  changed: boolean;
  /** The customer's number, only when the review request was claimed. */
  tel: string | null;
  createdAt: number | null;
};

/**
 * Mark a job done (from open or called only; cancelled / expired / done keep their status) and, with claim, return
 * the number for the review request. Throws on Redis error/timeout.
 */
export async function markDone(id: string, claim: boolean, now: number, signal: AbortSignal): Promise<DoneResult> {
  const res = await redisCall(signal, (r) =>
    r.eval<string[], [string, number, string, string]>(
      DONE_SCRIPT,
      [K.open, K.age, K.req(id), K.review(id)],
      [id, String(now), claim ? '1' : '0', String(REVIEW_FLAG_TTL_SEC)],
    ),
  );
  const ca = res[3] ? num(res[3]) : NaN;
  return {
    status: String(res[0]) as RequestStatus,
    changed: num(res[1]) === 1,
    tel: res[2] ? String(res[2]) : null,
    createdAt: Number.isFinite(ca) ? ca : null,
  };
}

/**
 * Keep an open or called record alive until createdAt + JOB_TTL_MS (extend-only). Only matters for requests
 * queued with the old 60-minute TTL. Throws on Redis error.
 */
export async function extendForJob(id: string, now: number, signal: AbortSignal): Promise<void> {
  await redisCall(signal, (r) =>
    r.eval(EXTEND_SCRIPT, [K.open, K.age, K.req(id)], ['', '', String(now), '', String(JOB_TTL_MS)]),
  );
}

/** 'opened:{ms}' (the dispatcher opened it in WhatsApp) | 'sent' and other values from the old automatic send | null. */
export async function getReviewFlag(id: string, signal: AbortSignal): Promise<string | null> {
  const v = await redisCall(signal, (r) => r.get<string>(K.review(id)));
  return v ? String(v) : null;
}

export type EntryInfo = {
  status: RequestStatus;
  createdAt: number | null;
  masked: string | null;
  markedAt: number | null;
  by: string | null;
  /** A UK mobile is stored, so a review request can be opened for it. The number itself is not returned. */
  canMessage: boolean;
};

/** Masked info for the dispatcher confirm page. Missing hash => expired. */
export async function getEntry(id: string, signal: AbortSignal): Promise<EntryInfo> {
  const fields = ['status', 'createdAt', 'masked', 'markedAt', 'by', 'tel'];
  const raw = (await redisCall(signal, (r) => r.hmget(K.req(id), ...fields))) as unknown;
  // automaticDeserialization:false => array in field order; tolerate the object shape too.
  const res: Record<string, unknown> = Array.isArray(raw)
    ? Object.fromEntries(fields.map((f, i) => [f, raw[i]]))
    : ((raw as Record<string, unknown> | null) ?? {});
  const v = (k: string): string | null => (res[k] != null ? String(res[k]) : null);
  const status = v('status');
  if (!status) return { status: 'expired', createdAt: null, masked: null, markedAt: null, by: null, canMessage: false };
  return {
    status: status as RequestStatus,
    createdAt: v('createdAt') ? num(v('createdAt')) : null,
    masked: v('masked'),
    markedAt: v('markedAt') ? num(v('markedAt')) : null,
    by: v('by'),
    canMessage: waRecipient(v('tel') ?? '') !== null,
  };
}

/** Entries that aged out unmarked on a London date (daily self-test). */
export async function unmarkedCount(date: string, signal: AbortSignal): Promise<number> {
  const v = await redisCall(signal, (r) => r.get<string>(K.unmarked(date)));
  return v ? num(v) : 0;
}
