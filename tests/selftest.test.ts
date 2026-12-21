import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import * as route from '@/app/api/dispatch-selftest/route';
import { K, londonDate } from '@/lib/queue';
import { type StubServer, startStubServer } from '@/scripts/stub-channels';
import { channelEnv, resetEnv } from './helpers/env';
import { type RedisStack, hasRedisServer, testRedis, useRedisEnv } from './helpers/redis-stack';

const call = (auth?: string) =>
  route.GET(new Request('http://localhost:3000/api/dispatch-selftest', { headers: auth ? { authorization: auth } : {} }));

type Tpl = { template?: { name: string; components: Array<{ parameters: Array<{ text: string }> }> } };

let stub: StubServer;
beforeAll(async () => {
  stub = await startStubServer(0);
});
afterAll(async () => stub?.close());
beforeEach(() => {
  vi.spyOn(console, 'log').mockImplementation(() => undefined);
  resetEnv({ ...channelEnv(stub.url), CRON_SECRET: 'cron-secret-value' });
  stub.reset();
});
afterEach(() => vi.restoreAllMocks());

describe('GET /api/dispatch-selftest', () => {
  it('no / wrong bearer -> 401; unset CRON_SECRET -> always 401', async () => {
    expect((await call()).status).toBe(401);
    expect((await call('Bearer wrong')).status).toBe(401);
    expect((await call('cron-secret-value')).status).toBe(401);
    delete process.env.CRON_SECRET;
    expect((await call('Bearer ')).status).toBe(401);
    expect(stub.deliveries).toHaveLength(0);
  });

  it('both channels OK -> 200, test template + test email sent', async () => {
    const r = await call('Bearer cron-secret-value');
    expect(r.status).toBe(200);
    expect(await r.json()).toMatchObject({ ok: true, whatsapp: 'accepted', email: 'accepted', reported: null });
    expect(stub.deliveries.map((d) => d.channel).sort()).toEqual(['email', 'whatsapp']);
  });

  it('email failure -> reported via the channel_alert WhatsApp template', async () => {
    const realFetch = globalThis.fetch;
    vi.spyOn(globalThis, 'fetch').mockImplementation(async (input, init) => {
      if (String(input).includes('/resend/')) return new Response('{}', { status: 500 });
      return realFetch(input, init);
    });
    const r = await call('Bearer cron-secret-value');
    expect(await r.json()).toMatchObject({ ok: false, whatsapp: 'accepted', email: 'failed', reported: 'accepted' });
    const alert = stub.deliveries.map((d) => d.body as Tpl).find((b) => b.template?.name === 'channel_alert');
    expect(alert!.template!.components[0].parameters[0].text).toBe('Email (Resend)');
  });

  it('WhatsApp failure -> reported by email', async () => {
    stub.setMode('email_only');
    const r = await call('Bearer cron-secret-value');
    expect(await r.json()).toMatchObject({ ok: false, whatsapp: 'failed', email: 'accepted', reported: 'accepted' });
    const emails = stub.deliveries.filter((d) => d.channel === 'email').map((d) => (d.body as { subject: string }).subject);
    expect(emails.some((s) => s.includes('WhatsApp failed its monthly self-test'))).toBe(true);
  });
});

describe.skipIf(!hasRedisServer())('self-test unmarked count', () => {
  let s: RedisStack;
  beforeAll(async () => {
    s = await testRedis();
  });
  afterAll(async () => s?.stop());

  it("includes yesterday's unmarked-entry count", async () => {
    useRedisEnv(s);
    await s.flush();
    await s.cmd('SET', K.unmarked(londonDate(Date.now() - 86_400_000)), '4');
    const r = await call('Bearer cron-secret-value');
    expect(await r.json()).toMatchObject({ unmarkedYesterday: 4 });
    const email = stub.deliveries.find((d) => d.channel === 'email')!.body as { text: string };
    expect(email.text).toContain('Unmarked queue entries yesterday: 4');
  });
});

describe('self-test wording (monthly schedule)', () => {
  it('labels the test email as the monthly self-test', async () => {
    const r = await call('Bearer cron-secret-value');
    expect(r.status).toBe(200);
    const subject = stub.deliveries.filter((d) => d.channel === 'email').map((d) => (d.body as { subject: string }).subject)[0];
    expect(subject).toContain('monthly self-test');
  });
});
