import type { StoredSession, TimerPhase } from './callback-contract';
import { site } from './config';

/** Client clock correction: add this to Date.now() to get server time. */
export const clockOffset = (serverNow: number, clientNow: number): number => serverNow - clientNow;

/** Whole seconds left until the deadline. Never negative. */
export function remainingSec(deadline: number, clientNow: number, offset: number): number {
  return Math.max(0, Math.ceil((deadline - (clientNow + offset)) / 1000));
}

/** none: no deadline; counting: before deadline; zero: soft zero state; escalated: deadline + escalateAfterSec. */
export function timerPhase(
  deadline: number | null,
  clientNow: number,
  offset: number,
  escalateAfterSec: number = site.queue.escalateAfterSec,
): TimerPhase {
  if (deadline === null) return 'none';
  const serverTime = clientNow + offset;
  if (serverTime < deadline) return 'counting';
  if (serverTime < deadline + escalateAfterSec * 1000) return 'zero';
  return 'escalated';
}

/** 125 -> "2:05". Negative input clamps to "0:00". */
export function formatMmSs(totalSec: number): string {
  const s = Math.max(0, Math.floor(totalSec));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

/** Fraction of the ring still remaining, clamped to 0..1.
 *  startedAt must be on the SERVER clock (client start + offset), like deadline; otherwise skew distorts the ring. */
export function ringFraction(
  startedAt: number,
  deadline: number,
  clientNow: number,
  offset: number,
): number {
  const total = deadline - startedAt;
  if (total <= 0) return 0;
  const left = deadline - (clientNow + offset);
  return Math.min(1, Math.max(0, left / total));
}

// ---- sessionStorage persistence -------------------------------------------------

export const SESSION_KEY = 'etl.callback.v1';
export const SESSION_MAX_AGE_MS = 60 * 60 * 1000;

type StorageLike = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;

/** sessionStorage can be missing or throw (private mode, blocked data). Returns null then. */
export function getSessionStorage(): StorageLike | null {
  try {
    if (typeof window === 'undefined') return null;
    return window.sessionStorage;
  } catch {
    return null;
  }
}

export function saveSession(storage: StorageLike | null, s: StoredSession): void {
  try {
    storage?.setItem(SESSION_KEY, JSON.stringify(s));
  } catch {
    /* storage full or blocked: the screen just won't survive a reload */
  }
}

export function clearSession(storage: StorageLike | null): void {
  try {
    storage?.removeItem(SESSION_KEY);
  } catch {
    /* ignore */
  }
}

/** Returns null when absent, malformed or older than 60 min (the entry is then cleared). */
export function loadSession(storage: StorageLike | null, now: number): StoredSession | null {
  let raw: string | null = null;
  try {
    raw = storage?.getItem(SESSION_KEY) ?? null;
  } catch {
    return null;
  }
  if (!raw) return null;
  try {
    const s = JSON.parse(raw) as Partial<StoredSession>;
    if (
      typeof s.idempotencyKey !== 'string' ||
      typeof s.startedAt !== 'number' ||
      typeof s.state !== 'string'
    ) {
      clearSession(storage);
      return null;
    }
    if (now - s.startedAt > SESSION_MAX_AGE_MS) {
      clearSession(storage);
      return null;
    }
    return {
      idempotencyKey: s.idempotencyKey,
      requestId: s.requestId ?? null,
      state: s.state,
      mode: s.mode ?? null,
      deadline: s.deadline ?? null,
      masked: s.masked ?? null,
      startedAt: s.startedAt,
      ...(typeof s.hadQueue === 'boolean' ? { hadQueue: s.hadQueue } : {}),
      ...(s.closedReason === 'cancelled' || s.closedReason === 'expired' ? { closedReason: s.closedReason } : {}),
      ...(typeof s.offset === 'number' && Number.isFinite(s.offset) ? { offset: s.offset } : {}),
    };
  } catch {
    clearSession(storage);
    return null;
  }
}
