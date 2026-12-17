import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createSubmitMachine, type SubmitInput } from '@/components/quick-help/useCallbackSubmit';
import type { CallbackResponse } from '@/lib/callback-contract';
import { SESSION_KEY } from '@/lib/timer';

const input: SubmitInput = {
  phone: '07123 456412',
  safe: true,
  location: { kind: 'text', text: 'M25 J10 clockwise' },
  problem: 'puncture',
};

const ok = (over: Partial<CallbackResponse> = {}): CallbackResponse => ({
  ok: true,
  requestId: 'req_AAAAAAAAAAAAAAAAAAAAAA',
  mode: 'paged',
  deadline: 1_000_000 + 120_000,
  serverNow: 1_000_500,
  queue: { position: 2 },
  ...over,
});
const json = (status: number, body: unknown, headers: Record<string, string> = {}) =>
  new Response(JSON.stringify(body), { status, headers });

function mem() {
  const m = new Map<string, string>();
  return {
    getItem: (k: string) => m.get(k) ?? null,
    setItem: (k: string, v: string) => void m.set(k, v),
    removeItem: (k: string) => void m.delete(k),
    m,
  };
}

function setup(fetchImpl: (...a: unknown[]) => Promise<Response>, storage = mem()) {
  const sleeps: number[] = [];
  let n = 0;
  const fetchMock = vi.fn(fetchImpl);
  const machine = createSubmitMachine({
    fetch: fetchMock as unknown as typeof fetch,
    storage,
    now: () => 1_000_000,
    sleep: async (ms) => void sleeps.push(ms),
    uuid: () => `00000000-0000-4000-8000-00000000000${++n}`,
    source: '/mobile-tyre-fitting/barnet',
  });
  return { machine, fetchMock, sleeps, storage };
}
const settle = async (machine: ReturnType<typeof createSubmitMachine>) => {
  for (let i = 0; i < 50 && machine.getSnapshot().ui.kind === 'sending'; i++) await Promise.resolve();
  await vi.waitFor(() => expect(machine.getSnapshot().ui.kind).not.toBe('sending'));
};
const keyOf = (c: unknown[]) => JSON.parse((c[1] as { body: string }).body).idempotencyKey as string;

describe('useCallbackSubmit machine', () => {
  it('sends an optional tyre size with the call-back, and nothing extra without one', async () => {
    const plain = setup(async () => json(200, ok()));
    plain.machine.submit(input);
    await settle(plain.machine);
    const body0 = JSON.parse((plain.fetchMock.mock.calls[0][1] as { body: string }).body);
    expect(Object.keys(body0).sort()).toEqual(['idempotencyKey', 'location', 'phone', 'problem', 'safe', 'source']);

    const sized = setup(async () => json(200, ok()));
    sized.machine.submit({ ...input, tyreSize: '215/65 R16C' });
    await settle(sized.machine);
    expect(JSON.parse((sized.fetchMock.mock.calls[0][1] as { body: string }).body)).toMatchObject({ tyreSize: '215/65 R16C' });
  });

  it('goes to sending immediately and persists the key before the first fetch', () => {
    let stored: string | null = null;
    const s = mem();
    const { machine } = setup(async () => {
      stored = s.getItem(SESSION_KEY);
      return json(200, ok());
    }, s);
    machine.submit(input);
    expect(machine.getSnapshot().ui.kind).toBe('sending');
    expect(JSON.parse(s.getItem(SESSION_KEY)!)).toMatchObject({ state: 'sending', masked: '07•••412' });
    return settle(machine).then(() => expect(JSON.parse(stored!).idempotencyKey).toMatch(/^0000/));
  });

  it('200 paged -> queued with skew offset and queue', async () => {
    const { machine } = setup(async () => json(200, ok()));
    machine.submit(input);
    await settle(machine);
    const s = machine.getSnapshot();
    expect(s.ui).toMatchObject({ kind: 'queued', mode: 'paged', queue: { position: 2 } });
    expect(s.offset).toBe(500);
    expect(s.session?.masked).toBe('07•••412');
  });

  it('200 dev -> queued dev; email_only -> email_only without deadline', async () => {
    const a = setup(async () => json(200, ok({ mode: 'dev', queue: null })));
    a.machine.submit(input);
    await settle(a.machine);
    expect(a.machine.getSnapshot().ui).toMatchObject({ kind: 'queued', mode: 'dev', queue: null });

    const b = setup(async () => json(200, ok({ mode: 'email_only', deadline: null, queue: null })));
    b.machine.submit(input);
    await settle(b.machine);
    expect(b.machine.getSnapshot().ui).toEqual({ kind: 'email_only', requestId: 'req_AAAAAAAAAAAAAAAAAAAAAA' });
    expect(b.machine.getSnapshot().session?.deadline).toBeNull();
  });

  it('502 retries twice (0.8s, 2s) with the same key, then fails as server', async () => {
    const { machine, fetchMock, sleeps } = setup(async () => json(502, { ok: false }));
    machine.submit(input);
    await settle(machine);
    expect(fetchMock).toHaveBeenCalledTimes(3);
    expect(sleeps).toEqual([800, 2000]);
    expect(new Set(fetchMock.mock.calls.map(keyOf)).size).toBe(1);
    expect(machine.getSnapshot().ui).toMatchObject({ kind: 'failure', reason: 'server' });
  });

  it('network errors end as failure network', async () => {
    const { machine, fetchMock } = setup(async () => {
      throw new TypeError('Failed to fetch');
    });
    machine.submit(input);
    await settle(machine);
    expect(fetchMock).toHaveBeenCalledTimes(3);
    expect(machine.getSnapshot().ui).toMatchObject({ kind: 'failure', reason: 'network' });
  });

  it('409 retryable then 200 succeeds on the same key', async () => {
    let n = 0;
    const { machine, fetchMock } = setup(async () =>
      ++n === 1 ? json(409, { ok: false, retryable: true }) : json(200, ok()),
    );
    machine.submit(input);
    await settle(machine);
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(new Set(fetchMock.mock.calls.map(keyOf)).size).toBe(1);
    expect(machine.getSnapshot().ui.kind).toBe('queued');
  });

  it('429 is never retried, carries Retry-After, and Retry stays blocked until it elapses', async () => {
    let t = 1_000_000;
    const s = mem();
    const fetchMock = vi.fn(async () => json(429, { ok: false }, { 'retry-after': '45' }));
    const machine = createSubmitMachine({
      fetch: fetchMock as unknown as typeof fetch,
      storage: s,
      now: () => t,
      sleep: async () => undefined,
      uuid: () => '00000000-0000-4000-8000-000000000001',
      source: '/',
    });
    machine.submit(input);
    await settle(machine);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(machine.getSnapshot().ui).toEqual({ kind: 'failure', reason: 'rate_limited', retryAfterSec: 45 });
    machine.retry();
    expect(fetchMock).toHaveBeenCalledTimes(1);
    t += 46_000;
    fetchMock.mockResolvedValueOnce(json(200, ok()));
    machine.retry();
    await settle(machine);
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(machine.getSnapshot().ui.kind).toBe('queued');
  });

  it('other 4xx fail without retry', async () => {
    const { machine, fetchMock } = setup(async () => json(400, { ok: false }));
    machine.submit(input);
    await settle(machine);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(machine.getSnapshot().ui).toMatchObject({ kind: 'failure', reason: 'server' });
  });

  it('Retry reuses the idempotency key', async () => {
    let n = 0;
    const { machine, fetchMock } = setup(async () => (++n <= 3 ? json(500, {}) : json(200, ok())));
    machine.submit(input);
    await settle(machine);
    machine.retry();
    await settle(machine);
    expect(fetchMock).toHaveBeenCalledTimes(4);
    expect(new Set(fetchMock.mock.calls.map(keyOf)).size).toBe(1);
    expect(machine.getSnapshot().ui.kind).toBe('queued');
  });

  describe('timeout', () => {
    beforeEach(() => vi.useFakeTimers());
    afterEach(() => vi.useRealTimers());
    it('aborts an attempt after 10 s then succeeds on retry', async () => {
      let n = 0;
      const { machine, fetchMock } = setup(
        (_u, init) =>
          ++n === 1
            ? new Promise<Response>((_res, rej) =>
                (init as RequestInit).signal!.addEventListener('abort', () => rej(new DOMException('x', 'AbortError'))),
              )
            : Promise.resolve(json(200, ok())),
      );
      machine.submit(input);
      await vi.advanceTimersByTimeAsync(9_999);
      expect(fetchMock).toHaveBeenCalledTimes(1);
      expect(machine.getSnapshot().ui.kind).toBe('sending');
      await vi.advanceTimersByTimeAsync(10);
      await vi.waitFor(() => expect(machine.getSnapshot().ui.kind).toBe('queued'));
      expect(fetchMock).toHaveBeenCalledTimes(2);
    });
  });

  describe('reload', () => {
    it('restores queued without resubmitting', async () => {
      const a = setup(async () => json(200, ok()));
      a.machine.submit(input);
      await settle(a.machine);
      const b = setup(async () => json(200, ok()), a.storage);
      b.machine.restore();
      expect(b.fetchMock).not.toHaveBeenCalled();
      expect(b.machine.getSnapshot().ui).toMatchObject({
        kind: 'queued',
        requestId: 'req_AAAAAAAAAAAAAAAAAAAAAA',
        deadline: 1_120_000,
      });
      expect(b.machine.getSnapshot().session?.masked).toBe('07•••412');
    });

    it('reload polls only when the original response had a queue', async () => {
      const a = setup(async () => json(200, ok()));
      a.machine.submit(input);
      await settle(a.machine);
      expect(JSON.parse(a.storage.getItem(SESSION_KEY)!).hadQueue).toBe(true);
      const b = setup(async () => json(200, ok()), a.storage);
      b.machine.restore();
      expect(b.machine.getSnapshot().session?.queue).toEqual({ position: 0 });

      const c = setup(async () => json(200, ok({ queue: null })));
      c.machine.submit(input);
      await settle(c.machine);
      expect(JSON.parse(c.storage.getItem(SESSION_KEY)!).hadQueue).toBe(false);
      const d = setup(async () => json(200, ok()), c.storage);
      d.machine.restore();
      expect(d.machine.getSnapshot().ui.kind).toBe('queued');
      expect(d.machine.getSnapshot().session?.queue).toBeNull();
    });

    it('restores email_only', async () => {
      const a = setup(async () => json(200, ok({ mode: 'email_only', deadline: null, queue: null })));
      a.machine.submit(input);
      await settle(a.machine);
      const b = setup(async () => json(200, ok()), a.storage);
      b.machine.restore();
      expect(b.machine.getSnapshot().ui.kind).toBe('email_only');
      expect(b.fetchMock).not.toHaveBeenCalled();
    });

    it('stored sending -> "We may not have received it"; Retry returns to the form and reuses the key', async () => {
      const s = mem();
      s.setItem(
        SESSION_KEY,
        JSON.stringify({
          idempotencyKey: '11111111-1111-4111-8111-111111111111',
          requestId: null,
          state: 'sending',
          mode: null,
          deadline: null,
          masked: '07•••412',
          startedAt: 1_000_000 - 5000,
        }),
      );
      const { machine, fetchMock } = setup(async () => json(200, ok()), s);
      machine.restore();
      expect(machine.getSnapshot().ui).toEqual({ kind: 'failure', reason: 'maybe_not_received' });
      expect(fetchMock).not.toHaveBeenCalled();
      machine.retry();
      expect(machine.getSnapshot().ui.kind).toBe('idle');
      machine.submit(input);
      await settle(machine);
      expect(keyOf(fetchMock.mock.calls[0])).toBe('11111111-1111-4111-8111-111111111111');
    });

    it('ignores records older than 60 min', () => {
      const s = mem();
      s.setItem(
        SESSION_KEY,
        JSON.stringify({
          idempotencyKey: '11111111-1111-4111-8111-111111111111',
          requestId: 'x',
          state: 'queued',
          mode: 'paged',
          deadline: null,
          masked: null,
          startedAt: 1_000_000 - 61 * 60_000,
        }),
      );
      const { machine } = setup(async () => json(200, ok()), s);
      machine.restore();
      expect(machine.getSnapshot().ui.kind).toBe('idle');
      expect(s.getItem(SESSION_KEY)).toBeNull();
    });
  });

  it('reload restores the closed reason and the clock offset', async () => {
    const a = setup(async () => json(200, ok()));
    a.machine.submit(input);
    await settle(a.machine);
    a.machine.applyStatus('cancelled');
    const stored = JSON.parse(a.storage.getItem(SESSION_KEY)!);
    expect(stored).toMatchObject({ state: 'closed', closedReason: 'cancelled', offset: 500 });
    const b = setup(async () => json(200, ok()), a.storage);
    b.machine.restore();
    expect(b.machine.getSnapshot().ui).toMatchObject({ kind: 'closed', reason: 'cancelled' });
    expect(b.machine.getSnapshot().offset).toBe(500);
  });

  it('applyStatus moves queued -> called / closed and persists', async () => {
    const { machine, storage } = setup(async () => json(200, ok()));
    machine.submit(input);
    await settle(machine);
    machine.applyStatus('called');
    expect(machine.getSnapshot().ui.kind).toBe('called');
    expect(JSON.parse(storage.getItem(SESSION_KEY)!).state).toBe('called');
  });
});
