// Idempotency for POST /api/callback (plan D5, Architect R3 #1/#2).
//   claim:  SET q:idem:{key} "pending" NX EX 15
//     won  -> owner (proceeds to rate limit + delivery)
//     lost -> GET: stored JSON => replay; "pending" => poll every 250 ms; null => re-claim with SET NX
//             still pending at the request deadline => conflict (409 retryable)
//     SET NX timeout/error => fail open (owner without idempotency), log idem_unavailable
//   complete (200 only): SET q:idem:{key} <json> EX 600
//   release (429 / 502 / throw): DEL, so a same-key retry genuinely re-attempts delivery.
// Memory mode (no Redis): in-process map, same instance only (best effort).
import type { CallbackResponse } from './callback-contract';
import { site } from './config';
import { type Deadline, sleep, stepSignal } from './deadline';
import { errName, log } from './log';
import { redisCall, redisConfigured } from './redis';

export const PENDING = 'pending';
export const PENDING_TTL_SEC = 15;
export const RESULT_TTL_SEC = 600;
export const WAIT_POLL_MS = 250;
/** Reply this long before the request deadline so the 409 itself still lands in budget. */
export const DEADLINE_MARGIN_MS = 150;

const keyOf = (k: string) => `q:idem:${k}`;

export type Backend = 'redis' | 'memory' | 'none';
export type Claim =
  | { kind: 'owner'; backend: Backend; reclaimed: boolean }
  | { kind: 'replay'; body: CallbackResponse; waited: boolean }
  | { kind: 'conflict' };

// ---- memory backend -------------------------------------------------------
type MemEntry =
  | { state: 'pending'; done: Promise<CallbackResponse | null>; settle: (v: CallbackResponse | null) => void; exp: number }
  | { state: 'done'; body: CallbackResponse; exp: number };
const mem = new Map<string, MemEntry>();

export function resetMemoryIdempotency(): void {
  mem.clear();
}

function memGet(key: string, now: number): MemEntry | undefined {
  const e = mem.get(key);
  if (e && e.exp <= now) {
    mem.delete(key);
    if (e.state === 'pending') e.settle(null);
    return undefined;
  }
  return e;
}

async function claimMemory(key: string, deadline: Deadline): Promise<Claim> {
  let waited = false;
  let reclaimed = false;
  for (;;) {
    const e = memGet(key, Date.now());
    if (!e) {
      let settle!: (v: CallbackResponse | null) => void;
      const done = new Promise<CallbackResponse | null>((r) => (settle = r));
      mem.set(key, { state: 'pending', done, settle, exp: Date.now() + PENDING_TTL_SEC * 1000 });
      return { kind: 'owner', backend: 'memory', reclaimed };
    }
    if (e.state === 'done') return { kind: 'replay', body: e.body, waited };
    waited = true;
    const budget = deadline.left() - DEADLINE_MARGIN_MS;
    if (budget <= 0) return { kind: 'conflict' };
    const r = await Promise.race([e.done, sleep(budget).then(() => undefined)]);
    if (r) return { kind: 'replay', body: r, waited };
    if (r === undefined) return { kind: 'conflict' };
    reclaimed = true; // released (502/429/throw): try to become the owner
  }
}

// ---- public API -----------------------------------------------------------
export async function claim(idemKey: string, deadline: Deadline): Promise<Claim> {
  if (!redisConfigured()) return claimMemory(idemKey, deadline);
  const key = keyOf(idemKey);
  const timeout = site.queue.redisTimeoutMs;
  const setNx = () =>
    redisCall(stepSignal(deadline, timeout), (r) => r.set(key, PENDING, { nx: true, ex: PENDING_TTL_SEC }));

  try {
    if ((await setNx()) === 'OK') return { kind: 'owner', backend: 'redis', reclaimed: false };
  } catch (e) {
    // Never paging a stranded driver is worse than a rare duplicate.
    log('idem_unavailable', { err: errName(e) });
    return { kind: 'owner', backend: 'none', reclaimed: false };
  }

  let waited = false;
  for (;;) {
    if (deadline.left() <= DEADLINE_MARGIN_MS) return { kind: 'conflict' };
    let v: string | null | undefined;
    try {
      v = await redisCall(stepSignal(deadline, timeout), (r) => r.get<string>(key));
    } catch {
      v = undefined; // transient: keep waiting until the deadline
    }
    if (v === null) {
      try {
        if ((await setNx()) === 'OK') return { kind: 'owner', backend: 'redis', reclaimed: true };
      } catch {
        /* keep waiting */
      }
    } else if (typeof v === 'string' && v !== PENDING) {
      try {
        return { kind: 'replay', body: JSON.parse(v) as CallbackResponse, waited };
      } catch {
        return { kind: 'conflict' };
      }
    }
    const nap = Math.min(WAIT_POLL_MS, deadline.left() - DEADLINE_MARGIN_MS);
    if (nap <= 0) return { kind: 'conflict' };
    waited = true;
    await sleep(nap);
  }
}

/** Store the 200 response under the key (replayed for 10 min). Best effort. */
export async function complete(
  idemKey: string,
  backend: Backend,
  body: CallbackResponse,
  deadline: Deadline,
): Promise<void> {
  if (backend === 'none') return;
  if (backend === 'memory') {
    const e = mem.get(idemKey);
    mem.set(idemKey, { state: 'done', body, exp: Date.now() + RESULT_TTL_SEC * 1000 });
    if (e?.state === 'pending') e.settle(body);
    return;
  }
  try {
    // Small floor so the store still happens when channels used most of the budget.
    const signal = AbortSignal.timeout(Math.max(500, Math.min(site.queue.redisTimeoutMs, deadline.left())));
    await redisCall(signal, (r) => r.set(keyOf(idemKey), JSON.stringify(body), { ex: RESULT_TTL_SEC }));
  } catch (e) {
    log('idem_store_failed', { err: errName(e) });
  }
}

/** Drop the marker (non-200 outcome) so a same-key retry re-attempts delivery. */
export async function release(idemKey: string, backend: Backend): Promise<void> {
  if (backend === 'none') return;
  if (backend === 'memory') {
    const e = mem.get(idemKey);
    mem.delete(idemKey);
    if (e?.state === 'pending') e.settle(null);
    return;
  }
  try {
    await redisCall(AbortSignal.timeout(site.queue.redisTimeoutMs), (r) => r.del(keyOf(idemKey)));
  } catch (e) {
    // The 15 s pending TTL still frees the key.
    log('idem_release_failed', { err: errName(e) });
  }
}
