// One request deadline (t0 + serverBudgetMs) shared by every step of a request (plan §5 Lane C).
// Each step gets min(its own cap, time left) via stepSignal().

export class TimeoutError extends Error {
  constructor(message = 'deadline exceeded') {
    super(message);
    this.name = 'TimeoutError';
  }
}

export type Deadline = {
  /** Epoch ms when the request budget runs out. */
  at: number;
  /** Aborts when the budget runs out. */
  signal: AbortSignal;
  /** Milliseconds left (never negative). */
  left(): number;
};

export function createDeadline(budgetMs: number, now: number = Date.now()): Deadline {
  const at = now + budgetMs;
  return {
    at,
    signal: AbortSignal.timeout(Math.max(0, budgetMs)),
    left: () => Math.max(0, at - Date.now()),
  };
}

/** Signal for one step: aborts at min(capMs, time left on the request deadline). */
export function stepSignal(deadline: Deadline, capMs: number): AbortSignal {
  const ms = Math.max(0, Math.min(capMs, deadline.left()));
  return AbortSignal.any([deadline.signal, AbortSignal.timeout(ms)]);
}

/** Rejects with TimeoutError as soon as the signal aborts, whatever the promise does. */
export function withSignal<T>(p: Promise<T>, signal: AbortSignal): Promise<T> {
  if (signal.aborted) {
    p.catch(() => undefined);
    return Promise.reject(new TimeoutError());
  }
  return new Promise<T>((resolve, reject) => {
    const onAbort = () => reject(new TimeoutError());
    signal.addEventListener('abort', onAbort, { once: true });
    p.then(
      (v) => {
        signal.removeEventListener('abort', onAbort);
        resolve(v);
      },
      (e) => {
        signal.removeEventListener('abort', onAbort);
        reject(e);
      },
    );
  });
}

/** Sleep that resolves early (false) if the signal aborts. */
export function sleep(ms: number, signal?: AbortSignal): Promise<boolean> {
  return new Promise((resolve) => {
    if (signal?.aborted) return resolve(false);
    const t = setTimeout(() => {
      signal?.removeEventListener('abort', onAbort);
      resolve(true);
    }, ms);
    const onAbort = () => {
      clearTimeout(t);
      resolve(false);
    };
    signal?.addEventListener('abort', onAbort, { once: true });
  });
}
