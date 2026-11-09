'use client';
import { useEffect, useState } from 'react';
import type { TimerPhase } from '@/lib/callback-contract';
import { remainingSec, ringFraction, timerPhase } from '@/lib/timer';

export type TimerSnapshot = {
  phase: TimerPhase;
  /** Whole seconds to the deadline, never negative. */
  remainingSec: number;
  /** Ring fill 1 -> 0, clamped. */
  fraction: number;
};

export function timerSnapshot(
  deadline: number | null,
  startedAt: number,
  clientNow: number,
  offset: number,
  escalateAfterSec?: number,
): TimerSnapshot {
  if (deadline === null) return { phase: 'none', remainingSec: 0, fraction: 0 };
  return {
    phase: timerPhase(deadline, clientNow, offset, escalateAfterSec),
    remainingSec: remainingSec(deadline, clientNow, offset),
    // startedAt is a client time; move it onto the server clock so skew can't distort the ring.
    fraction: ringFraction(startedAt + offset, deadline, clientNow, offset),
  };
}

/** Milliseconds until the next whole-second boundary of the remaining time (min 50). */
export function msToNextTick(deadline: number, clientNow: number, offset: number): number {
  const left = deadline - (clientNow + offset);
  const into = ((left % 1000) + 1000) % 1000;
  return Math.max(50, into === 0 ? 1000 : into);
}

export function prefersReducedMotion(): boolean {
  try {
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  } catch {
    return false;
  }
}

/** Skew-corrected countdown. Stops ticking once escalated or when there is no deadline. */
export function useQueueTimer(
  deadline: number | null,
  startedAt: number,
  offset: number,
  active = true,
): TimerSnapshot & { reducedMotion: boolean } {
  const [now, setNow] = useState(() => Date.now());
  const [reduced, setReduced] = useState(false);
  useEffect(() => setReduced(prefersReducedMotion()), []);

  useEffect(() => {
    if (!active || deadline === null) return;
    let t: ReturnType<typeof setTimeout>;
    const loop = () => {
      const n = Date.now();
      setNow(n);
      if (timerPhase(deadline, n, offset) === 'escalated') return;
      t = setTimeout(loop, msToNextTick(deadline, n, offset));
    };
    loop();
    const onVis = () => {
      if (document.visibilityState === 'visible') {
        clearTimeout(t);
        loop();
      }
    };
    document.addEventListener('visibilitychange', onVis);
    return () => {
      clearTimeout(t);
      document.removeEventListener('visibilitychange', onVis);
    };
  }, [deadline, offset, active]);

  return { ...timerSnapshot(deadline, startedAt, now, offset), reducedMotion: reduced };
}
