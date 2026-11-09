import { describe, expect, it } from 'vitest';
import { msToNextTick, timerSnapshot } from '@/components/quick-help/useQueueTimer';

const START = 1_000_000;
const DEADLINE = START + 120_000;

describe('useQueueTimer snapshot', () => {
  it('counts down using the server clock offset', () => {
    // client clock is 5 s behind the server
    const s = timerSnapshot(DEADLINE, START - 5000, START + 10_000 - 5000, 5000);
    expect(s.phase).toBe('counting');
    expect(s.remainingSec).toBe(110);
    expect(s.fraction).toBeCloseTo(110 / 120, 3);
  });

  it('skew: same wall instant gives the same answer regardless of client error', () => {
    const server = START + 30_000;
    expect(timerSnapshot(DEADLINE, START + 7000, server + 7000, -7000)).toEqual(
      timerSnapshot(DEADLINE, START - 3000, server - 3000, 3000),
    );
  });

  it('hits zero state at the deadline and never goes negative', () => {
    const s = timerSnapshot(DEADLINE, START, DEADLINE + 1, 0);
    expect(s).toMatchObject({ phase: 'zero', remainingSec: 0, fraction: 0 });
    const late = timerSnapshot(DEADLINE, START, DEADLINE + 60_000, 0);
    expect(late.remainingSec).toBe(0);
    expect(late.phase).toBe('zero');
  });

  it('escalates at deadline + escalateAfterSec (120 s)', () => {
    expect(timerSnapshot(DEADLINE, START, DEADLINE + 119_999, 0).phase).toBe('zero');
    expect(timerSnapshot(DEADLINE, START, DEADLINE + 120_000, 0).phase).toBe('escalated');
  });

  it('no deadline -> phase none', () => {
    expect(timerSnapshot(null, START, START, 0)).toEqual({ phase: 'none', remainingSec: 0, fraction: 0 });
  });

  it('fraction is clamped to 0..1 when the clock is before the start', () => {
    expect(timerSnapshot(DEADLINE, START, START - 50_000, 0).fraction).toBe(1);
  });

  it('msToNextTick aligns to the next whole second', () => {
    expect(msToNextTick(DEADLINE, DEADLINE - 10_250, 0)).toBe(250);
    expect(msToNextTick(DEADLINE, DEADLINE - 10_000, 0)).toBe(1000);
    expect(msToNextTick(DEADLINE, DEADLINE + 500, 0)).toBeGreaterThanOrEqual(50);
  });
});

describe('ring fraction under clock skew', () => {
  // Client started at its own clock time C; server clock is `skew` ms ahead of the client.
  for (const skew of [-120_000, 120_000]) {
    it(`stays within 0..1 and starts near 1 with ${skew} ms skew`, () => {
      const clientStart = 5_000_000;
      const serverStart = clientStart + skew;
      const deadline = serverStart + 120_000;
      const first = timerSnapshot(deadline, clientStart, clientStart + 300, skew);
      expect(first.fraction).toBeGreaterThan(0.99);
      expect(first.fraction).toBeLessThanOrEqual(1);
      const mid = timerSnapshot(deadline, clientStart, clientStart + 60_000, skew);
      expect(mid.fraction).toBeCloseTo(0.5, 2);
      expect(mid.remainingSec).toBe(60);
    });
  }
});
