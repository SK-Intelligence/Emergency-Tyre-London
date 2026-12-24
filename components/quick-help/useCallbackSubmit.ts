'use client';
import { useCallback, useEffect, useState, useSyncExternalStore } from 'react';
import type { CallbackInput } from '@/lib/callback-schema';
import type {
  CallbackResponse,
  QueueUiState,
  StoredSession,
} from '@/lib/callback-contract';
import { trackEvent } from '@/lib/beacon';
import { holdContact } from '@/lib/ga-events';
import { maskPhone, validateUkMobile } from '@/lib/phone';
import {
  clearSession,
  clockOffset,
  getSessionStorage,
  loadSession,
  saveSession,
} from '@/lib/timer';

export type SubmitInput = Pick<CallbackInput, 'phone' | 'safe' | 'location' | 'problem' | 'tyreSize' | 'tyreSizeRaw'>;

/** What the queue / email-only screens need once a request has been accepted. */
export type SessionView = {
  requestId: string;
  mode: 'paged' | 'dev' | 'email_only';
  deadline: number | null;
  queue: { position: number } | null;
  masked: string | null;
  startedAt: number;
};

export type SubmitSnapshot = {
  ui: QueueUiState;
  /** Add to Date.now() to get server time (0 until a response arrives). */
  offset: number;
  session: SessionView | null;
  /** Epoch ms when Retry becomes available after a 429, else null. */
  retryUntil: number | null;
};

export const ATTEMPT_TIMEOUT_MS = 10_000;
export const RETRY_DELAYS_MS = [800, 2000] as const;
const DEFAULT_RETRY_AFTER_SEC = 30;

export type SubmitDeps = {
  fetch: typeof fetch;
  storage: Pick<Storage, 'getItem' | 'setItem' | 'removeItem'> | null;
  now: () => number;
  sleep: (ms: number) => Promise<void>;
  uuid: () => string;
  source: string;
};

type Attempt =
  | { type: 'success'; res: CallbackResponse }
  | { type: 'retryable'; reason: 'network' | 'server' }
  | { type: 'final'; reason: 'server' | 'rate_limited'; retryAfterSec?: number };

const IDLE: SubmitSnapshot = { ui: { kind: 'idle' }, offset: 0, session: null, retryUntil: null };

export function createSubmitMachine(deps: SubmitDeps) {
  let snap: SubmitSnapshot = IDLE;
  const listeners = new Set<() => void>();
  let run = 0;
  let key: string | null = null; // survives failures so Retry reuses it
  let lastInput: SubmitInput | null = null;
  let masked: string | null = null;
  let startedAt = 0;

  const set = (next: SubmitSnapshot) => {
    snap = next;
    listeners.forEach((l) => l());
  };

  const persist = (state: QueueUiState['kind'], extra: Partial<StoredSession> = {}) => {
    if (!key) return;
    saveSession(deps.storage, {
      idempotencyKey: key,
      requestId: snap.session?.requestId ?? null,
      state,
      mode: snap.session?.mode ?? null,
      deadline: snap.session?.deadline ?? null,
      masked,
      startedAt,
      hadQueue: snap.session ? snap.session.queue !== null : undefined,
      offset: snap.offset,
      ...(snap.ui.kind === 'closed' ? { closedReason: snap.ui.reason } : {}),
      ...extra,
    });
  };

  const fail = (
    reason: 'network' | 'server' | 'rate_limited' | 'maybe_not_received',
    retryAfterSec?: number,
  ) => {
    const retryUntil = reason === 'rate_limited' ? deps.now() + (retryAfterSec ?? 0) * 1000 : null;
    set({
      ...IDLE,
      ui: { kind: 'failure', reason, ...(retryAfterSec !== undefined ? { retryAfterSec } : {}) },
      retryUntil,
    });
    persist('failure');
  };

  async function attempt(payload: SubmitInput & { idempotencyKey: string }): Promise<Attempt> {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), ATTEMPT_TIMEOUT_MS);
    try {
      const r = await deps.fetch('/api/callback', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ ...payload, source: deps.source }),
        signal: ctrl.signal,
        cache: 'no-store',
      });
      if (r.status === 200) {
        const res = (await r.json()) as CallbackResponse;
        trackEvent('callback_submit');
        holdContact('generate_lead', { form_name: 'callback' });
        return { type: 'success', res };
      }
      if (r.status === 429) {
        const n = Number.parseInt(r.headers.get('retry-after') ?? '', 10);
        return {
          type: 'final',
          reason: 'rate_limited',
          retryAfterSec: Number.isFinite(n) && n > 0 ? n : DEFAULT_RETRY_AFTER_SEC,
        };
      }
      if (r.status === 409) {
        const body = (await r.json().catch(() => null)) as { retryable?: boolean } | null;
        if (body?.retryable) return { type: 'retryable', reason: 'server' };
        return { type: 'final', reason: 'server' };
      }
      if (r.status >= 500) return { type: 'retryable', reason: 'server' };
      return { type: 'final', reason: 'server' };
    } catch {
      return { type: 'retryable', reason: 'network' };
    } finally {
      clearTimeout(timer);
    }
  }

  async function execute(input: SubmitInput) {
    const myRun = ++run;
    startedAt = deps.now();
    lastInput = input;
    const phone = validateUkMobile(input.phone);
    masked = phone.ok ? maskPhone(phone.e164) : null;
    key = key ?? deps.uuid();
    const idempotencyKey = key;
    set({ ...IDLE, ui: { kind: 'sending', startedAt } });
    persist('sending', { requestId: null, mode: null, deadline: null });

    let last: Attempt = { type: 'retryable', reason: 'network' };
    for (let i = 0; i <= RETRY_DELAYS_MS.length; i++) {
      if (i > 0) {
        await deps.sleep(RETRY_DELAYS_MS[i - 1]);
        if (myRun !== run) return;
      }
      last = await attempt({ ...input, idempotencyKey });
      if (myRun !== run) return;
      if (last.type !== 'retryable') break;
    }

    if (last.type === 'success') {
      const res = last.res;
      if (!res.ok || res.mode === 'failed') return fail('server');
      const offset = clockOffset(res.serverNow, deps.now());
      if (res.mode === 'email_only') {
        set({
          ui: { kind: 'email_only', requestId: res.requestId },
          offset,
          retryUntil: null,
          session: {
            requestId: res.requestId,
            mode: 'email_only',
            deadline: null,
            queue: null,
            masked,
            startedAt,
          },
        });
        persist('email_only');
        return;
      }
      const mode = res.mode;
      set({
        ui: { kind: 'queued', mode, requestId: res.requestId, deadline: res.deadline, queue: res.queue },
        offset,
        retryUntil: null,
        session: {
          requestId: res.requestId,
          mode,
          deadline: res.deadline,
          queue: res.queue,
          masked,
          startedAt,
        },
      });
      persist('queued');
      return;
    }
    if (last.type === 'final') return fail(last.reason, last.retryAfterSec);
    return fail(last.reason);
  }

  return {
    getSnapshot: () => snap,
    subscribe(l: () => void) {
      listeners.add(l);
      return () => listeners.delete(l);
    },

    submit(input: SubmitInput) {
      if (snap.ui.kind !== 'idle' && snap.ui.kind !== 'failure') return;
      void execute(input);
    },

    /** Retry reuses the same idempotency key. After a reload there is no form data: back to the form. */
    retry() {
      if (snap.ui.kind !== 'failure') return;
      if (snap.retryUntil !== null && deps.now() < snap.retryUntil) return;
      if (lastInput) {
        void execute(lastInput);
      } else {
        run++;
        set(IDLE);
      }
    },

    /** Restores the stored screen on mount. Never submits. */
    restore() {
      if (snap.ui.kind !== 'idle') return;
      const s = loadSession(deps.storage, deps.now());
      if (!s) return;
      const hadQueue = s.hadQueue !== false;
      key = s.idempotencyKey || null;
      masked = s.masked;
      startedAt = s.startedAt;
      const session = (mode: SessionView['mode'], position: number | null): SessionView | null =>
        s.requestId
          ? {
              requestId: s.requestId,
              mode,
              deadline: s.deadline,
              queue: position === null ? null : { position },
              masked: s.masked,
              startedAt: s.startedAt,
            }
          : null;
      switch (s.state) {
        case 'sending':
          return fail('maybe_not_received');
        case 'failure':
          return fail('server');
        case 'email_only': {
          const sv = session('email_only', null);
          if (sv) set({ ...IDLE, offset: s.offset ?? 0, session: sv, ui: { kind: 'email_only', requestId: sv.requestId } });
          return;
        }
        case 'queued':
        case 'called':
        case 'closed': {
          const mode = s.mode === 'dev' ? 'dev' : 'paged';
          // Position is unknown after a reload; 0 = "queue exists, ask the poller".
          const sv = session(mode, hadQueue ? 0 : null);
          if (!sv) return;
          const ui: QueueUiState =
            s.state === 'queued'
              ? { kind: 'queued', mode, requestId: sv.requestId, deadline: s.deadline, queue: sv.queue }
              : s.state === 'called'
                ? { kind: 'called', requestId: sv.requestId }
                : { kind: 'closed', requestId: sv.requestId, reason: s.closedReason ?? 'expired' };
          set({ ...IDLE, offset: s.offset ?? 0, session: sv, ui });
          return;
        }
        default:
          return;
      }
    },

    /** Poller reports a terminal server status. */
    applyStatus(status: 'called' | 'cancelled' | 'expired') {
      const sv = snap.session;
      if (!sv || (snap.ui.kind !== 'queued' && snap.ui.kind !== 'called')) return;
      const ui: QueueUiState =
        status === 'called'
          ? { kind: 'called', requestId: sv.requestId }
          : { kind: 'closed', requestId: sv.requestId, reason: status };
      set({ ...snap, ui });
      persist(ui.kind);
    },

    /** Customer cancelled or called us: close the screen and forget the request. */
    reset() {
      run++;
      key = null;
      lastInput = null;
      clearSession(deps.storage);
      set(IDLE);
    },
  };
}

export type SubmitMachine = ReturnType<typeof createSubmitMachine>;

export function useCallbackSubmit(source: string) {
  const [m] = useState(() =>
    createSubmitMachine({
      fetch: (...a) => fetch(...a),
      storage: getSessionStorage(),
      now: () => Date.now(),
      sleep: (ms) => new Promise((r) => setTimeout(r, ms)),
      uuid: () => crypto.randomUUID(),
      source,
    }),
  );
  const snap = useSyncExternalStore(m.subscribe, m.getSnapshot, m.getSnapshot);
  useEffect(() => {
    m.restore();
  }, [m]);

  // Tick the 429 Retry-After countdown down once per second.
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (snap.retryUntil === null) return;
    const t = setInterval(() => setNow(Date.now()), 1000);
    setNow(Date.now());
    return () => clearInterval(t);
  }, [snap.retryUntil]);

  let ui = snap.ui;
  if (ui.kind === 'failure' && snap.retryUntil !== null) {
    const left = Math.max(0, Math.ceil((snap.retryUntil - now) / 1000));
    ui = { ...ui, retryAfterSec: left };
  }

  return {
    ui,
    offset: snap.offset,
    session: snap.session,
    submit: useCallback((i: SubmitInput) => m.submit(i), [m]),
    retry: useCallback(() => m.retry(), [m]),
    reset: useCallback(() => m.reset(), [m]),
    applyStatus: useCallback((s: 'called' | 'cancelled' | 'expired') => m.applyStatus(s), [m]),
  };
}
