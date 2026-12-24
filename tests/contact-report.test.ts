import { readFileSync } from 'node:fs';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { GET } from '@/app/api/contact-report/route';
import { jobReportKeys, reportDays, reportKeys, reportText } from '@/lib/contact-report';
import { type VisitSource, eventScriptArgs, sourceKey } from '@/lib/events';
import { resetEnv } from './helpers/env';
import { type RedisStack, hasRedisServer, testRedis, useRedisEnv } from './helpers/redis-stack';

const now = Date.parse('2026-12-28T08:00:00Z');

beforeEach(() => { vi.spyOn(console, 'log').mockImplementation(() => undefined); resetEnv(); });
afterEach(() => { vi.restoreAllMocks(); vi.unstubAllEnvs(); });

describe('weekly contact report', () => {
  it('covers the last seven full days and reads the keys the counter writes', () => {
    expect(reportDays(now)).toEqual(['20261221', '20261222', '20261223', '20261224', '20261225', '20261226', '20261227']);
    const written = eventScriptArgs('20261224', 'call_click', '/', 'hash', 'ad').keys[3];
    expect(written).toBe('evs:20261224:call_click:ad');
    expect(reportKeys(now)).toContain(written);
    expect(eventScriptArgs('20261224', 'call_click', '/', 'hash').keys[3]).toBe('evs:20261224:call_click:unknown');
  });

  it('adds up days, splits by source and shows contact types with none', () => {
    const k = (d: string, s: VisitSource) => sourceKey(d, 'call_click', s);
    const text = reportText([k('20261221', 'ad'), k('20261222', 'ad'), k('20261222', 'search')], ['2', '1', '4']);
    expect(text).toContain('Tapped Call: 7\n  Google ad: 3\n  Google or other search: 4');
    expect(text).toContain('Tapped WhatsApp: 0');
    expect(text).toContain('not confirmed calls');
  });

  it('lists job alert steps, including the ones with none', () => {
    const keys = jobReportKeys(now);
    expect(keys).toHaveLength(28);
    const text = reportText(keys, keys.map((k) => (k.endsWith(':called') ? '1' : null)));
    expect(text).toContain('Marked as called: 7');
    expect(text).toContain('No answer / cancelled: 0');
    expect(text).toContain('Tapped Call: 0');
  });

  it('needs the cron secret, and says so when counts cannot be read', async () => {
    vi.stubEnv('CRON_SECRET', 'test-cron-secret');
    const call = (auth?: string) => GET(new Request('http://localhost:3000/api/contact-report', { headers: auth ? { authorization: auth } : {} }));
    expect((await call()).status).toBe(401);
    expect((await call('Bearer wrong')).status).toBe(401);
    expect((await call('Bearer test-cron-secret')).status).toBe(503); // no Redis in this test
  });

  it('is scheduled weekly', () => {
    const { crons } = JSON.parse(readFileSync('vercel.json', 'utf8')) as { crons: { path: string; schedule: string }[] };
    expect(crons.filter((c) => c.path === '/api/contact-report')).toEqual([{ path: '/api/contact-report', schedule: '0 8 * * 1' }]);
  });
});

describe.skipIf(!hasRedisServer())('weekly contact report (Redis)', () => {
  let s: RedisStack;
  beforeAll(async () => { s = await testRedis(); });
  afterAll(async () => s?.stop());

  it('emails the counts it reads', async () => {
    useRedisEnv(s);
    await s.flush();
    await s.cmd('SET', sourceKey(reportDays(Date.now())[6], 'whatsapp_click', 'ad'), '5');
    vi.stubEnv('CRON_SECRET', 'test-cron-secret');
    vi.stubEnv('RESEND_API_KEY', 'test-key');
    vi.stubEnv('DISPATCH_EMAIL_TO', 'team@example.com');
    vi.stubEnv('DISPATCH_EMAIL_FROM', 'site@example.com');
    const sent: string[] = [];
    const realFetch = globalThis.fetch;
    vi.stubGlobal('fetch', vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input instanceof Request ? input.url : input);
      if (!url.includes('/emails')) return realFetch(input, init);
      sent.push(String(init?.body));
      return new Response('{"id":"x"}', { status: 200 });
    }));
    const res = await GET(new Request('http://localhost:3000/api/contact-report', { headers: { authorization: 'Bearer test-cron-secret' } }));
    vi.unstubAllGlobals();
    expect(res.status).toBe(200);
    expect(sent).toHaveLength(1);
    expect(sent[0]).toContain('Tapped WhatsApp: 5\\n  Google ad: 5');
  });
});
