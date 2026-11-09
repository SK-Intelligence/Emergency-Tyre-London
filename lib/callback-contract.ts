// FROZEN CONTRACT (Lane 0). Shared by the route handlers (Lane C) and the client island (Lane B).
// Do not change shapes without telling every lane. Times are epoch milliseconds.

export type CallbackMode = 'paged' | 'email_only' | 'dev' | 'failed';

export type CallbackResponse = {
  ok: boolean;
  requestId: string;
  mode: CallbackMode;
  /** Fixed server deadline (ms). createdAt + baseSec when there is no queue.
   *  null for email_only / failed, or when beyond maxCountdownSec. */
  deadline: number | null;
  /** Server clock (ms). Client skew offset = serverNow - Date.now(). */
  serverNow: number;
  /** null when Redis is absent / unreachable / timed out. */
  queue: { position: number } | null;
};

export type QueueStatus = 'open' | 'called' | 'cancelled' | 'expired';

export type QueueStatusResponse = {
  status: QueueStatus;
  /** 1-based position among open requests; null when not open or unknown (e.g. pruned). */
  position: number | null;
  serverNow: number;
};

/** 409 body from POST /api/callback while a duplicate is still pending. */
export type CallbackRetryableBody = { ok: false; retryable: true };

/** Client-side UI state machine (Lane B). One screen per variant. */
export type QueueUiState =
  | { kind: 'idle' }
  | { kind: 'sending'; startedAt: number }
  | {
      kind: 'queued';
      mode: 'paged' | 'dev';
      requestId: string;
      deadline: number | null;
      queue: { position: number } | null;
    }
  | { kind: 'email_only'; requestId: string }
  | { kind: 'called'; requestId: string }
  | { kind: 'closed'; requestId: string; reason: 'cancelled' | 'expired' }
  | {
      kind: 'failure';
      reason: 'network' | 'server' | 'rate_limited' | 'maybe_not_received';
      /** Seconds until Retry is allowed (429 Retry-After). */
      retryAfterSec?: number;
    };

/** Freshness of the live position data (drives PositionLine). */
export type PollHealth = 'live' | 'reconnecting' | 'unavailable';

/** What lib/timer.ts says the countdown area should show. */
export type TimerPhase = 'none' | 'counting' | 'zero' | 'escalated';

/** sessionStorage record so a reload restores the screen and never resubmits. */
export type StoredSession = {
  idempotencyKey: string;
  requestId: string | null;
  state: QueueUiState['kind'];
  mode: CallbackMode | null;
  deadline: number | null;
  /** Masked phone for display, e.g. "07•••412". */
  masked: string | null;
  startedAt: number;
  /** True when the POST response had queue !== null (decides whether a reload polls). */
  hadQueue?: boolean;
  /** Why a 'closed' screen closed (restored on reload). */
  closedReason?: 'cancelled' | 'expired';
  /** Server clock offset (serverNow - Date.now()) at the last response, for the restored countdown. */
  offset?: number;
};
