'use client';
import { useEffect, useRef, useState } from 'react';
import type { PollHealth, QueueStatusResponse } from '@/lib/callback-contract';
import { site } from '@/lib/config';

export type PollTerminal = 'called' | 'cancelled' | 'expired';

export type PollSnapshot = {
  /** Lowest position seen. null = unknown. Only ever decreases. */
  position: number | null;
  health: PollHealth;
  /** Set once the server reports a terminal status. */
  terminal: PollTerminal | null;
  /** True once a fresh response has arrived (until then keep the position from the POST response). */
  answered: boolean;
  /** Server clock correction from the latest response (null until one arrives). */
  offset: number | null;
};

export type PollDeps = {
  requestId: string;
  /** Fixed server deadline (ms) or null. */
  deadline: number | null;
  /** Clock correction known at start (from the POST response). */
  offset: number;
  initialPosition: number | null;
  /** Poll right away (used after a reload). */
  immediate?: boolean;
  fetch: typeof fetch;
  now: () => number;
  isVisible: () => boolean;
  onChange: (s: PollSnapshot) => void;
};

// Index = consecutive failures so far: first failure waits 20 s (the happy-path cadence is 10 s).
const BACKOFF_SEC = [10, 20, 40, 60] as const;
const REQUEST_TIMEOUT_MS = 8000;

export function createPoll(d: PollDeps) {
  const q = site.queue;
  const startedAt = d.now();
  let offset = d.offset;
  let failures = 0;
  let lastFresh = startedAt;
  let timer: ReturnType<typeof setTimeout> | null = null;
  let staleTimer: ReturnType<typeof setTimeout> | null = null;
  let stopped = false;
  let inFlight = false;
  let snap: PollSnapshot = {
    position: d.initialPosition,
    health: 'live',
    terminal: null,
    answered: false,
    offset: null,
  };

  const emit = (patch: Partial<PollSnapshot>) => {
    snap = { ...snap, ...patch };
    d.onChange(snap);
  };

  const healthNow = (): PollHealth => {
    if (failures >= q.staleFailedPolls || d.now() - lastFresh > q.staleDataSec * 1000) {
      return 'unavailable';
    }
    return failures > 0 ? 'reconnecting' : 'live';
  };

  const refreshHealth = () => {
    if (stopped) return;
    const h = healthNow();
    if (h !== snap.health) emit({ health: h });
    if (staleTimer) clearTimeout(staleTimer);
    if (h !== 'unavailable') {
      const wait = lastFresh + q.staleDataSec * 1000 - d.now() + 50;
      staleTimer = setTimeout(refreshHealth, Math.max(50, wait));
    }
  };

  const intervalMs = (): number => {
    if (failures > 0) return BACKOFF_SEC[Math.min(failures, BACKOFF_SEC.length - 1)] * 1000;
    const afterDeadline = d.deadline !== null && d.now() + offset >= d.deadline;
    return (afterDeadline ? q.pollAfterDeadlineSec : q.pollIntervalSec) * 1000;
  };

  const schedule = (ms: number) => {
    if (stopped) return;
    if (timer) clearTimeout(timer);
    timer = setTimeout(tick, ms);
  };

  const stop = () => {
    stopped = true;
    if (timer) clearTimeout(timer);
    if (staleTimer) clearTimeout(staleTimer);
    timer = staleTimer = null;
  };

  async function tick() {
    timer = null;
    if (stopped || inFlight) return;
    if (d.now() - startedAt > q.pollMaxSec * 1000) {
      // Stopped polling: the number on screen is no longer live.
      stop();
      return emit({ health: 'unavailable' });
    }
    if (!d.isVisible()) return; // wake() resumes on visibilitychange / online
    inFlight = true;
    const ctrl = new AbortController();
    const t = setTimeout(() => ctrl.abort(), REQUEST_TIMEOUT_MS);
    try {
      const r = await d.fetch(`/api/queue/${encodeURIComponent(d.requestId)}`, {
        cache: 'no-store',
        signal: ctrl.signal,
      });
      if (stopped) return;
      if (!r.ok) throw new Error(`status ${r.status}`);
      const body = (await r.json()) as QueueStatusResponse;
      if (stopped) return;
      failures = 0;
      lastFresh = d.now();
      offset = body.serverNow - d.now();
      if (body.status !== 'open') {
        emit({ terminal: body.status, health: 'live', answered: true, offset });
        return stop();
      }
      const p = body.position;
      // null (pruned / unknown) -> no number; otherwise the client only ever shows a lower position.
      const position =
        p === null ? null : snap.position === null || snap.position === 0 ? p : Math.min(snap.position, p);
      emit({ position, health: 'live', answered: true, offset });
    } catch {
      if (stopped) return;
      failures++;
      emit({ health: healthNow() });
    } finally {
      clearTimeout(t);
      inFlight = false;
    }
    if (!stopped) {
      refreshHealth();
      schedule(intervalMs());
    }
  }

  return {
    start() {
      refreshHealth();
      schedule(d.immediate ? 0 : intervalMs());
    },
    stop,
    /** Poll immediately (tab visible again, network back). */
    wake() {
      if (stopped || inFlight) return;
      if (!d.isVisible()) return;
      refreshHealth();
      schedule(0);
    },
    getSnapshot: () => snap,
  };
}

export type PollOptions = {
  requestId: string | null;
  /** Only poll when the server queue answered (queue !== null) and the request is still open. */
  enabled: boolean;
  deadline: number | null;
  offset: number;
  initialPosition: number | null;
  immediate: boolean;
  onTerminal: (t: PollTerminal) => void;
};

const OFF: PollSnapshot = { position: null, health: 'live', terminal: null, answered: false, offset: null };

export function useQueuePoll(o: PollOptions): PollSnapshot {
  const [snap, setSnap] = useState<PollSnapshot>(OFF);
  const opts = useRef(o);
  opts.current = o;
  const { requestId, enabled } = o;

  useEffect(() => {
    if (!enabled || !requestId) {
      setSnap(OFF);
      return;
    }
    const cur = opts.current;
    setSnap({ ...OFF, position: cur.initialPosition });
    const poll = createPoll({
      requestId,
      deadline: cur.deadline,
      offset: cur.offset,
      initialPosition: cur.initialPosition,
      immediate: cur.immediate,
      fetch: (...a) => fetch(...a),
      now: () => Date.now(),
      isVisible: () => document.visibilityState === 'visible',
      onChange: (s) => {
        setSnap(s);
        if (s.terminal) opts.current.onTerminal(s.terminal);
      },
    });
    const wake = () => poll.wake();
    const onVis = () => {
      if (document.visibilityState === 'visible') wake();
    };
    document.addEventListener('visibilitychange', onVis);
    window.addEventListener('online', wake);
    poll.start();
    return () => {
      document.removeEventListener('visibilitychange', onVis);
      window.removeEventListener('online', wake);
      poll.stop();
    };
  }, [enabled, requestId]);

  return snap;
}
