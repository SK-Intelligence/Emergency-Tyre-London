import { readFileSync } from 'node:fs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { GET } from '@/app/api/contact-report/route';
import { reportDays, reportKeys, reportText } from '@/lib/contact-report';
import { type VisitSource, eventScriptArgs, sourceKey } from '@/lib/events';
import { resetEnv } from './helpers/env';

const now = Date.parse('2026-12-28T08:00:00Z');

beforeEach(() => { vi.spyOn(console, 'log').mockImplementation(() => undefined); resetEnv(); });
afterEach(() => { vi.restoreAllMocks(); vi.unstubAllEnvs(); });

describe('weekly contact report', () => {
  it('covers the last seven full days and reads the keys the counter writes', () => {
    expect(reportDays(now)).toEqual(['20261221', '20261222', '20261223', '20261224', '20261225', '20261226', '20261227']);
    const written = eventScriptArgs('20261224', 'call_click', '/', 'hash', 'ad').keys[3];
    expect(written).toBe('evs:20261224:call_click:ad');
    expect(reportKeys(now)).toContain(written);
    expect(eventScriptArgs('20261224', 'call_click', '/', 'hash').keys).toHaveLength(3);
  });

  it('adds up days, splits by source and shows contact types with none', () => {
    const k = (d: string, s: VisitSource) => sourceKey(d, 'call_click', s);
    const text = reportText([k('20261221', 'ad'), k('20261222', 'ad'), k('20261222', 'search')], ['2', '1', '4']);
    expect(text).toContain('Tapped Call: 7\n  Google ad: 3\n  Google or other search: 4');
    expect(text).toContain('Tapped WhatsApp: 0');
    expect(text).toContain('not confirmed calls');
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
