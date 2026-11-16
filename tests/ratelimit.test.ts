import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { createDeadline } from '@/lib/deadline';
import {
  LIMITS,
  type Bucket,
  callbackIpBuckets,
  callbackPhoneBuckets,
  hashKey,
  hit,
  normIp,
  pagingCircuitBuckets,
  pollBuckets,
  resetMemoryLimiter,
} from '@/lib/ratelimit';
import { site } from '@/lib/config';

const callbackBuckets = (ip: string, ph: string): Bucket[] => [...callbackIpBuckets(ip), ...callbackPhoneBuckets(ip, ph)];
import { resetEnv } from './helpers/env';
import { type RedisStack, hasRedisServer, testRedis, useRedisEnv } from './helpers/redis-stack';

const dl = () => createDeadline(5000);
const phone = (i: number) => `+4471234560${String(i).padStart(2, '0')}`;

async function runLimits(backendLabel: string) {
  it(`[${backendLabel}] 3 requests from the same IP+phone pass, the 4th is 429 with Retry-After`, async () => {
    for (let i = 0; i < 3; i++) expect((await hit(callbackBuckets('1.1.1.1', phone(1)), dl())).ok).toBe(true);
    const r = await hit(callbackBuckets('1.1.1.1', phone(1)), dl());
    expect(r.ok).toBe(false);
    if (!r.ok) {
      expect(r.retryAfterSec).toBeGreaterThan(0);
      expect(r.retryAfterSec).toBeLessThanOrEqual(600);
    }
  });

  it(`[${backendLabel}] 20 different phones on one IP pass, the 21st is 429 (CGNAT ceiling)`, async () => {
    for (let i = 0; i < 20; i++) expect((await hit(callbackBuckets('2.2.2.2', phone(i)), dl())).ok).toBe(true);
    expect((await hit(callbackBuckets('2.2.2.2', phone(50)), dl())).ok).toBe(false);
    // a different IP is unaffected
    expect((await hit(callbackBuckets('3.3.3.3', phone(50)), dl())).ok).toBe(true);
  });

  it(`[${backendLabel}] same phone from rotating IPs: 4th request is 429 (cb_ph, paging-flood guard)`, async () => {
    for (let i = 0; i < 3; i++) expect((await hit(callbackBuckets(`20.0.0.${i}`, phone(77)), dl())).ok).toBe(true);
    expect((await hit(callbackBuckets('20.0.0.99', phone(77)), dl())).ok).toBe(false);
  });

  it(`[${backendLabel}] IPv6 addresses in one /64 share a bucket`, async () => {
    for (let i = 0; i < 20; i++) expect((await hit(callbackIpBuckets(`2001:db8:1:2::${i.toString(16)}`), dl())).ok).toBe(true);
    expect((await hit(callbackIpBuckets('2001:db8:1:2:ffff:ffff:ffff:ffff'), dl())).ok).toBe(false);
    expect((await hit(callbackIpBuckets('2001:db8:1:3::1'), dl())).ok).toBe(true); // next /64
  });

  it(`[${backendLabel}] global paging circuit trips after pagingCircuitPer10Min`, async () => {
    for (let i = 0; i < site.queue.pagingCircuitPer10Min; i++) expect((await hit(pagingCircuitBuckets(), dl())).ok).toBe(true);
    expect((await hit(pagingCircuitBuckets(), dl())).ok).toBe(false);
  });

  it(`[${backendLabel}] poll limiter is keyed by requestId: two ids on one IP don't share a bucket`, async () => {
    for (let i = 0; i < 120; i++) expect((await hit(pollBuckets('4.4.4.4', 'idAAAAAAAAAAAAAAAAAAAA'), dl())).ok).toBe(true);
    expect((await hit(pollBuckets('4.4.4.4', 'idAAAAAAAAAAAAAAAAAAAA'), dl())).ok).toBe(false);
    expect((await hit(pollBuckets('4.4.4.4', 'idBBBBBBBBBBBBBBBBBBBB'), dl())).ok).toBe(true);
  });
}

describe('normIp', () => {
  it.each([
    ['203.0.113.7', '203.0.113.7'],
    [' 203.0.113.7 ', '203.0.113.7'],
    ['::ffff:203.0.113.7', '203.0.113.7'],
    ['2001:db8:85a3:8d3:1319:8a2e:370:7348', '2001:db8:85a3:8d3::/64'],
    ['2001:0DB8:0000:0001:0000:0000:0000:0001', '2001:db8:0:1::/64'],
    ['2001:db8::1', '2001:db8:0:0::/64'],
    ['[2001:db8:1:2::5]', '2001:db8:1:2::/64'],
    ['fe80::1%eth0', 'fe80:0:0:0::/64'],
    ['::1', '0:0:0:0::/64'],
    ['local', 'local'],
  ])('%s -> %s', (input, out) => {
    expect(normIp(input)).toBe(out);
  });
  it('poll per-IP ceiling is loose (CGNAT)', () => {
    expect(LIMITS.pollIp).toBe(3000);
    expect(LIMITS.callbackPhone).toBe(3);
  });
});

describe('rate limit — memory backend', () => {
  beforeEach(() => {
    resetEnv();
    resetMemoryLimiter();
  });
  runLimits('memory');

  it('window resets after 10 minutes', async () => {
    const t = 1_000_000;
    for (let i = 0; i < 3; i++) await hit(callbackBuckets('9.9.9.9', phone(1)), dl(), t);
    expect((await hit(callbackBuckets('9.9.9.9', phone(1)), dl(), t)).ok).toBe(false);
    expect((await hit(callbackBuckets('9.9.9.9', phone(1)), dl(), t + 600_001)).ok).toBe(true);
  });
});

describe.skipIf(!hasRedisServer())('rate limit — Redis backend', () => {
  let s: RedisStack;
  beforeAll(async () => {
    s = await testRedis();
  });
  afterAll(async () => s?.stop());
  beforeEach(async () => {
    resetEnv();
    useRedisEnv(s);
    resetMemoryLimiter();
    await s.flush();
  });
  runLimits('redis');

  it('stores only salted hashes as keys (no raw IP / phone)', async () => {
    process.env.IP_HASH_SALT = 'salt';
    await hit(callbackBuckets('5.5.5.5', phone(7)), dl());
    const keys = (await s.cmd('KEYS', '*')) as string[];
    expect(keys.length).toBe(3);
    for (const k of keys) {
      expect(k).not.toContain('5.5.5.5');
      expect(k).not.toContain(phone(7));
    }
    expect(keys).toContain(`rl:cb_ip:${hashKey('5.5.5.5')}`);
    expect(Number(await s.cmd('TTL', keys[0]))).toBeGreaterThan(590);
  });

  it('Redis error -> in-memory fallback for that request + logs ratelimit_unavailable (never throws)', async () => {
    const spy = vi.spyOn(console, 'log').mockImplementation(() => undefined);
    s.setDown(true);
    try {
      const r = await hit(callbackBuckets('6.6.6.6', phone(1)), dl());
      expect(r.ok).toBe(true);
      expect(spy.mock.calls.some((c) => String(c[0]).includes('"ratelimit_unavailable"'))).toBe(true);
      // the memory limiter is really enforcing while Redis is down
      await hit(callbackBuckets('6.6.6.6', phone(1)), dl());
      await hit(callbackBuckets('6.6.6.6', phone(1)), dl());
      expect((await hit(callbackBuckets('6.6.6.6', phone(1)), dl())).ok).toBe(false);
    } finally {
      s.setDown(false);
      spy.mockRestore();
    }
  });

  it('Redis timeout -> fallback within the redis timeout cap', async () => {
    const spy = vi.spyOn(console, 'log').mockImplementation(() => undefined);
    s.setDelay(3000);
    try {
      const t0 = Date.now();
      const r = await hit(callbackBuckets('7.7.7.7', phone(1)), createDeadline(600));
      expect(r.ok).toBe(true);
      // Deadline + 2 s of scheduler slack, still well under the 3 s Redis delay: the timeout path ran.
      expect(Date.now() - t0).toBeLessThan(2600);
      expect(spy.mock.calls.some((c) => String(c[0]).includes('"ratelimit_unavailable"'))).toBe(true);
    } finally {
      s.setDelay(0);
      spy.mockRestore();
    }
  });

  it('unreachable Redis URL falls back too', async () => {
    const spy = vi.spyOn(console, 'log').mockImplementation(() => undefined);
    process.env.UPSTASH_REDIS_REST_URL = 'http://127.0.0.1:1';
    try {
      expect((await hit(callbackBuckets('8.8.8.8', phone(1)), dl())).ok).toBe(true);
    } finally {
      spy.mockRestore();
    }
  });
});

afterEach(() => vi.restoreAllMocks());
