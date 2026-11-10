import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { GET } from '@/app/api/health/route';
import { REDIS_STATE_TTL_MS, redisState, resetHealthCache } from '@/lib/health';
import { resetEnv } from './helpers/env';
import { type RedisStack, hasRedisServer, startRedisStack, useRedisEnv } from './helpers/redis-stack';

const health = async () => {
  const r = await GET();
  return { status: r.status, headers: r.headers, body: (await r.json()) as Record<string, unknown> };
};

const SHA_A = '3b5a350c0ffee1234567890abcdef0123456789a';
const SHA_B = '1111111111111111111111111111111111111111';

beforeEach(() => {
  vi.spyOn(console, 'log').mockImplementation(() => undefined);
  resetEnv();
  delete process.env.APP_COMMIT_SHA;
  delete process.env.VERCEL_GIT_COMMIT_SHA;
  resetHealthCache();
});
afterEach(() => vi.restoreAllMocks());

describe('GET /api/health', () => {
  it('no Redis env -> 200 unconfigured, version local, never cached', async () => {
    const r = await health();
    expect(r.status).toBe(200);
    expect(r.body).toEqual({ ok: true, version: 'local', redis: 'unconfigured' });
    expect(r.headers.get('cache-control')).toContain('no-store');
  });

  it('version: APP_COMMIT_SHA (build-time) wins over VERCEL_GIT_COMMIT_SHA', async () => {
    process.env.VERCEL_GIT_COMMIT_SHA = SHA_B;
    expect((await health()).body.version).toBe(SHA_B);
    process.env.APP_COMMIT_SHA = SHA_A;
    expect((await health()).body.version).toBe(SHA_A);
  });

  it('version: only a commit-shaped value is reported, else local', async () => {
    process.env.APP_COMMIT_SHA = '<script>';
    expect((await health()).body.version).toBe('local');
    process.env.APP_COMMIT_SHA = '';
    process.env.VERCEL_GIT_COMMIT_SHA = 'main';
    expect((await health()).body.version).toBe('local');
  });

  it('returns exactly ok, version and redis: no env values leak', async () => {
    process.env.QUEUE_SIGNING_SECRET = 'health-test-secret-0123456789abcdef0123';
    process.env.UPSTASH_REDIS_REST_URL = 'http://127.0.0.1:9';
    process.env.UPSTASH_REDIS_REST_TOKEN = 'health-test-token-value';
    const r = await health();
    expect(Object.keys(r.body).sort()).toEqual(['ok', 'redis', 'version']);
    const raw = JSON.stringify(r.body);
    expect(raw).not.toContain('health-test-secret');
    expect(raw).not.toContain('health-test-token');
    expect(raw).not.toContain('127.0.0.1');
    expect(r.body.redis).toBe('down');
  });
});

describe.skipIf(!hasRedisServer())('GET /api/health with Redis', () => {
  let stack: RedisStack;
  beforeAll(async () => {
    stack = await startRedisStack();
  });
  afterAll(async () => stack?.stop());
  beforeEach(() => {
    stack.setDown(false);
    stack.setDelay(0);
    useRedisEnv(stack);
  });

  it('Redis answers PONG -> up', async () => {
    expect((await health()).body).toMatchObject({ ok: true, redis: 'up' });
  });

  it('Redis erroring -> down, still 200', async () => {
    stack.setDown(true);
    const r = await health();
    expect(r.status).toBe(200);
    expect(r.body).toMatchObject({ ok: true, redis: 'down' });
  });

  it('Redis slower than 1 s -> down within the timeout', async () => {
    stack.setDelay(3000);
    const t0 = Date.now();
    const r = await health();
    expect(r.body.redis).toBe('down');
    expect(Date.now() - t0).toBeLessThan(2000);
  });

  it('caches the state for 30 s: one PING per window, shared by concurrent requests', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch');
    const t0 = 1_000_000;
    const states = await Promise.all([redisState(t0), redisState(t0), redisState(t0 + 1)]);
    expect(states).toEqual(['up', 'up', 'up']);
    expect(fetchSpy).toHaveBeenCalledTimes(1);

    stack.setDown(true);
    expect(await redisState(t0 + REDIS_STATE_TTL_MS - 1)).toBe('up'); // still cached
    expect(fetchSpy).toHaveBeenCalledTimes(1);
    expect(await redisState(t0 + REDIS_STATE_TTL_MS)).toBe('down'); // expired: pings again
    expect(fetchSpy).toHaveBeenCalledTimes(2);
  });
});
