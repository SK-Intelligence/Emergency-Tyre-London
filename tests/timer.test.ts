import { describe, expect, it } from 'vitest';
import type { StoredSession } from '@/lib/callback-contract';
import {
  SESSION_KEY, SESSION_MAX_AGE_MS, clearSession, clockOffset, formatMmSs, loadSession,
  remainingSec, ringFraction, saveSession, timerPhase,
} from '@/lib/timer';

class MemStorage {
  m = new Map<string, string>();
  getItem(k: string) { return this.m.get(k) ?? null; }
  setItem(k: string, v: string) { this.m.set(k, v); }
  removeItem(k: string) { this.m.delete(k); }
}

const T0 = 1_000_000;
const DEADLINE = T0 + 120_000;

describe('clock + remaining', () => {
  it('computes skew from serverNow', () => {
    expect(clockOffset(T0 + 5000, T0)).toBe(5000);
  });
  it('counts down in whole seconds and rounds up', () => {
    expect(remainingSec(DEADLINE, T0, 0)).toBe(120);
    expect(remainingSec(DEADLINE, T0 + 59_001, 0)).toBe(61);
    expect(remainingSec(DEADLINE, T0 + 119_999, 0)).toBe(1);
  });
  it('is never negative', () => {
    expect(remainingSec(DEADLINE, DEADLINE, 0)).toBe(0);
    expect(remainingSec(DEADLINE, DEADLINE + 999_999, 0)).toBe(0);
  });
  it('applies the skew offset (client clock 10 s behind the server)', () => {
    // client thinks T0, server thinks T0+10s => 110 s left
    expect(remainingSec(DEADLINE, T0, 10_000)).toBe(110);
  });
});

describe('timerPhase', () => {
  it('none without a deadline', () => {
    expect(timerPhase(null, T0, 0)).toBe('none');
  });
  it('counting -> zero at the deadline -> escalated at deadline + escalateAfterSec', () => {
    expect(timerPhase(DEADLINE, DEADLINE - 1, 0, 120)).toBe('counting');
    expect(timerPhase(DEADLINE, DEADLINE, 0, 120)).toBe('zero');
    expect(timerPhase(DEADLINE, DEADLINE + 119_999, 0, 120)).toBe('zero');
    expect(timerPhase(DEADLINE, DEADLINE + 120_000, 0, 120)).toBe('escalated');
    expect(timerPhase(DEADLINE, DEADLINE + 121_000, 0, 120)).toBe('escalated'); // the +2:01 case
  });
  it('defaults escalateAfterSec to the config value (120)', () => {
    expect(timerPhase(DEADLINE, DEADLINE + 121_000, 0)).toBe('escalated');
    expect(timerPhase(DEADLINE, DEADLINE + 60_000, 0)).toBe('zero');
  });
  it('respects the skew offset', () => {
    expect(timerPhase(DEADLINE, DEADLINE - 1000, 2000, 120)).toBe('zero');
  });
});

describe('formatMmSs + ringFraction', () => {
  it('formats', () => {
    expect(formatMmSs(120)).toBe('2:00');
    expect(formatMmSs(65)).toBe('1:05');
    expect(formatMmSs(0)).toBe('0:00');
    expect(formatMmSs(-5)).toBe('0:00');
  });
  it('ring fraction is clamped to 0..1', () => {
    expect(ringFraction(T0, DEADLINE, T0, 0)).toBe(1);
    expect(ringFraction(T0, DEADLINE, T0 + 60_000, 0)).toBeCloseTo(0.5);
    expect(ringFraction(T0, DEADLINE, DEADLINE + 5000, 0)).toBe(0);
    expect(ringFraction(T0, DEADLINE, T0 - 5000, 0)).toBe(1);
    expect(ringFraction(T0, T0, T0, 0)).toBe(0);
  });
});

describe('sessionStorage persistence', () => {
  const s: StoredSession = {
    idempotencyKey: 'k', requestId: 'r', state: 'queued', mode: 'paged',
    deadline: DEADLINE, masked: '07•••412', startedAt: T0,
  };
  it('round-trips', () => {
    const st = new MemStorage();
    saveSession(st, s);
    expect(loadSession(st, T0 + 1000)).toEqual(s);
  });
  it('returns null and clears when older than 60 min', () => {
    const st = new MemStorage();
    saveSession(st, s);
    expect(loadSession(st, T0 + SESSION_MAX_AGE_MS + 1)).toBeNull();
    expect(st.getItem(SESSION_KEY)).toBeNull();
  });
  it('drops malformed entries', () => {
    const st = new MemStorage();
    st.setItem(SESSION_KEY, '{nope');
    expect(loadSession(st, T0)).toBeNull();
    st.setItem(SESSION_KEY, JSON.stringify({ foo: 1 }));
    expect(loadSession(st, T0)).toBeNull();
  });
  it('survives a null or throwing storage', () => {
    expect(loadSession(null, T0)).toBeNull();
    expect(() => saveSession(null, s)).not.toThrow();
    const bad = {
      getItem() { throw new Error('blocked'); },
      setItem() { throw new Error('blocked'); },
      removeItem() { throw new Error('blocked'); },
    };
    expect(loadSession(bad, T0)).toBeNull();
    expect(() => saveSession(bad, s)).not.toThrow();
    expect(() => clearSession(bad)).not.toThrow();
  });
});
