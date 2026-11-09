// Review LOW #9: if anything throws after enqueue() succeeded, the entry is removed.
import { randomUUID } from 'node:crypto';
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { K } from '@/lib/queue';
import { channelEnv, resetEnv } from './helpers/env';
import { type RedisStack, hasRedisServer, testRedis, useRedisEnv } from './helpers/redis-stack';

vi.mock('@/lib/delivery', async (orig) => ({
  ...(await orig<typeof import('@/lib/delivery')>()),
  deliver: () => Promise.reject(new Error('boom after enqueue')),
}));

describe.skipIf(!hasRedisServer())('POST /api/callback — throw after enqueue', () => {
  let s: RedisStack;
  beforeAll(async () => {
    s = await testRedis();
  });
  afterAll(async () => s?.stop());
  beforeEach(async () => {
    vi.spyOn(console, 'log').mockImplementation(() => undefined);
    resetEnv(channelEnv('http://127.0.0.1:1'));
    useRedisEnv(s);
    await s.flush();
  });

  it('returns 502, removes the queue entry and releases the idempotency marker', async () => {
    const { POST } = await import('@/app/api/callback/route');
    const key = randomUUID();
    const r = await POST(
      new Request('http://localhost:3000/api/callback', {
        method: 'POST',
        headers: { origin: 'http://localhost:3000', host: 'localhost:3000', 'content-type': 'application/json' },
        body: JSON.stringify({
          phone: '07123456412',
          safe: true,
          location: { kind: 'text', text: 'A406 Brent Cross' },
          problem: 'puncture',
          source: '/',
          idempotencyKey: key,
        }),
      }),
    );
    expect(r.status).toBe(502);
    expect(await r.json()).toMatchObject({ ok: false, mode: 'failed', queue: null });
    expect(Number(await s.cmd('ZCARD', K.open))).toBe(0);
    expect(Number(await s.cmd('ZCARD', K.age))).toBe(0);
    expect((await s.cmd('KEYS', 'q:req:*')) as string[]).toEqual([]);
    expect((await s.cmd('KEYS', 'q:idem:*')) as string[]).toEqual([]);
  });
});
