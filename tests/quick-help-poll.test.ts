import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createPoll, type PollSnapshot } from '@/components/quick-help/useQueuePoll';
import type { QueueStatusResponse } from '@/lib/callback-contract';

const T0 = 1_700_000_000_000;
const res = (b: Partial<QueueStatusResponse> & { status?: QueueStatusResponse['status'] }) =>
  new Response(JSON.stringify({ status: 'open', position: 3, serverNow: Date.now(), ...b }), { status: 200 });
const fail = () => new Response('{}', { status: 503 });

function setup(
  responses: Array<() => Response | Promise<Response>>,
  o: { deadline?: number | null; visible?: () => boolean; initialPosition?: number | null } = {},
) {
  let i = 0;
  const fetchMock = vi.fn(async () => responses[Math.min(i++, responses.length - 1)]());
  const states: PollSnapshot[] = [];
  const poll = createPoll({
    requestId: 'req_AAAAAAAAAAAAAAAAAAAAAA',
    deadline: o.deadline === undefined ? T0 + 120_000 : o.deadline,
    offset: 0,
    initialPosition: o.initialPosition === undefined ? 3 : o.initialPosition,
    fetch: fetchMock as unknown as typeof fetch,
    now: () => Date.now(),
    isVisible: o.visible ?? (() => true),
    onChange: (s) => states.push(s),
  });
  return { poll, fetchMock, states };
}
const sec = (n: number) => vi.advanceTimersByTimeAsync(n * 1000);

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(T0);
});
afterEach(() => vi.useRealTimers());

describe('useQueuePoll machine', () => {
  it('polls every 10 s before the deadline and every 30 s after', async () => {
    const { poll, fetchMock } = setup([() => res({ position: 3 })]);
    poll.start();
    await sec(9);
    expect(fetchMock).toHaveBeenCalledTimes(0);
    await sec(1.5);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    await sec(10);
    expect(fetchMock).toHaveBeenCalledTimes(2);
    vi.setSystemTime(T0 + 130_000); // past deadline
    await sec(12);
    const n = fetchMock.mock.calls.length;
    await sec(15);
    expect(fetchMock.mock.calls.length).toBe(n); // 30 s cadence now
    await sec(20);
    expect(fetchMock.mock.calls.length).toBe(n + 1);
    poll.stop();
  });

  it('backs off 10 -> 20 -> 40 -> 60 on errors and goes reconnecting then unavailable after 3 failures', async () => {
    const { poll, fetchMock, states } = setup([fail]);
    poll.start();
    await sec(10.1);
    expect(states.at(-1)!.health).toBe('reconnecting');
    expect(fetchMock).toHaveBeenCalledTimes(1);
    await sec(19);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    await sec(1.5);
    expect(fetchMock).toHaveBeenCalledTimes(2);
    await sec(40.5);
    expect(fetchMock).toHaveBeenCalledTimes(3);
    expect(states.at(-1)!.health).toBe('unavailable');
    await sec(58);
    expect(fetchMock).toHaveBeenCalledTimes(3);
    await sec(2);
    expect(fetchMock).toHaveBeenCalledTimes(4);
    await sec(60.5); // stays capped at 60
    expect(fetchMock).toHaveBeenCalledTimes(5);
    poll.stop();
  });

  it('recovers to live after a fresh response and keeps the last position while failing', async () => {
    const { poll, states } = setup([() => res({ position: 2 }), fail, () => res({ position: 2 })]);
    poll.start();
    await sec(10.1);
    expect(states.at(-1)).toMatchObject({ position: 2, health: 'live' });
    await sec(10);
    expect(states.at(-1)).toMatchObject({ position: 2, health: 'reconnecting' });
    await sec(20.5);
    expect(states.at(-1)).toMatchObject({ position: 2, health: 'live' });
    poll.stop();
  });

  it('marks unavailable after more than 60 s without a fresh response', async () => {
    const { poll, states } = setup([() => res({ position: 3 })], { visible: () => false });
    poll.start();
    await sec(59);
    expect(states.at(-1)?.health ?? 'live').toBe('live');
    await sec(2);
    expect(states.at(-1)!.health).toBe('unavailable');
    poll.stop();
  });

  it('position only ever decreases', async () => {
    const { poll, states } = setup([() => res({ position: 2 }), () => res({ position: 5 }), () => res({ position: 1 })]);
    poll.start();
    await sec(10.1);
    await sec(10);
    expect(states.at(-1)!.position).toBe(2);
    await sec(10);
    expect(states.at(-1)!.position).toBe(1);
    poll.stop();
  });

  it('pauses while hidden and polls immediately on wake when visible', async () => {
    let visible = false;
    const { poll, fetchMock } = setup([() => res({ position: 2 })], { visible: () => visible });
    poll.start();
    await sec(60);
    expect(fetchMock).toHaveBeenCalledTimes(0);
    visible = true;
    poll.wake();
    await sec(0.1);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    poll.stop();
  });

  it('called is terminal and stops polling; expired/cancelled too', async () => {
    for (const status of ['called', 'cancelled', 'expired'] as const) {
      const { poll, fetchMock, states } = setup([() => res({ status, position: null })], { deadline: null });
      poll.start();
      await sec(10.1);
      expect(states.at(-1)!.terminal).toBe(status);
      await sec(120);
      expect(fetchMock).toHaveBeenCalledTimes(1);
    }
  });

  it('captures the server clock offset from the response', async () => {
    const { poll, states } = setup([() => res({ serverNow: Date.now() + 4000 })]);
    poll.start();
    await sec(10.1);
    expect(states.at(-1)!.offset).toBeGreaterThanOrEqual(3900);
    poll.stop();
  });

  it('stops after pollMaxSec', async () => {
    const { poll, fetchMock } = setup([() => res({ position: 3 })], { deadline: null });
    poll.start();
    await sec(1300);
    const n = fetchMock.mock.calls.length;
    await sec(200);
    expect(fetchMock.mock.calls.length).toBe(n);
    poll.stop();
  });

  it('after pollMaxSec the visible health is unavailable, not frozen on live', async () => {
    const { poll, states } = setup([() => res({ position: 3 })], { deadline: null });
    poll.start();
    await sec(1300);
    expect(states.at(-1)!.health).toBe('unavailable');
    poll.stop();
  });

  it('open with position null clears the number instead of keeping the old one', async () => {
    const { poll, states } = setup([() => res({ position: 2 }), () => res({ position: null })]);
    poll.start();
    await sec(10.1);
    expect(states.at(-1)).toMatchObject({ position: 2, answered: true });
    await sec(10);
    expect(states.at(-1)).toMatchObject({ position: null, health: 'live', answered: true });
    poll.stop();
  });
});
