import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { site } from '@/lib/config';
import { createDeadline } from '@/lib/deadline';
import { type CallbackAlert, deliver, devModeAllowed, dispatcherLinkBase, resolveMode } from '@/lib/delivery';
import { callbackEmail, resendApiBase } from '@/lib/delivery/email';
import {
  ALERT_TEMPLATE_BODY,
  CALLBACK_TEMPLATE_BODY,
  CALLBACK_TEMPLATE_BUTTONS,
  callbackBodyParams,
  cleanParam,
  waApiBase,
} from '@/lib/delivery/whatsapp';
import { verify } from '@/lib/sign';
import { type StubServer, startStubServer } from '@/scripts/stub-channels';
import { TEST_SECRET, channelEnv, resetEnv } from './helpers/env';

const alert = (over: Partial<CallbackAlert> = {}): CallbackAlert => ({
  requestId: 'AbCdEfGhIjKlMnOpQrStUv',
  problem: 'puncture',
  safe: true,
  phoneE164: '+447123456412',
  location: { kind: 'geo', lat: 51.58, lng: -0.22 },
  createdAt: Date.UTC(2026, 10, 9, 2, 14),
  source: '/mobile-tyre-fitting/barnet',
  position: 2,
  linkBase: 'http://localhost:3000',
  ...over,
});

describe('mode mapping', () => {
  beforeEach(() => resetEnv());
  const o = (whatsapp: string, email: string) => ({ whatsapp, email }) as Parameters<typeof resolveMode>[0];

  it.each([
    [o('accepted', 'accepted'), true, false, 'paged'],
    [o('accepted', 'failed'), true, false, 'paged'],
    [o('failed', 'accepted'), true, false, 'email_only'],
    [o('auth_failed', 'accepted'), true, false, 'email_only'],
    [o('failed', 'failed'), true, true, 'failed'], // configured but failing never becomes dev
    [o('not_configured', 'not_configured'), false, true, 'dev'],
    [o('not_configured', 'not_configured'), false, false, 'failed'],
  ])('%j configured=%s dev=%s -> %s', (out, configured, dev, mode) => {
    expect(resolveMode(out, configured, dev)).toBe(mode);
  });

  it('dev mode is refused on Vercel production, even with CALLBACK_DEV_MODE=1', () => {
    process.env.CALLBACK_DEV_MODE = '1';
    expect(devModeAllowed()).toBe(true);
    process.env.VERCEL_ENV = 'production';
    expect(devModeAllowed()).toBe(false);
  });

  it('production NODE_ENV without the flag is not dev', () => {
    vi.stubEnv('NODE_ENV', 'production');
    try {
      expect(devModeAllowed()).toBe(false);
      process.env.CALLBACK_DEV_MODE = '1';
      expect(devModeAllowed()).toBe(true); // local next start e2e
    } finally {
      vi.unstubAllEnvs();
    }
  });
});

describe('WhatsApp template (plan D3)', () => {
  beforeEach(() => resetEnv({ QUEUE_SIGNING_SECRET: TEST_SECRET }));

  it('body has 7 params and ends on the fixed closing line, not a variable', () => {
    expect(CALLBACK_TEMPLATE_BODY.match(/\{\{\d\}\}/g)).toHaveLength(7);
    expect(CALLBACK_TEMPLATE_BODY.endsWith('Please call the customer now and tap Mark as called.')).toBe(true);
    expect(ALERT_TEMPLATE_BODY.trim().endsWith('}}')).toBe(false);
    for (const b of CALLBACK_TEMPLATE_BUTTONS) expect(b.url.startsWith(`${site.templateBaseUrl}/api/queue/`)).toBe(true);
  });

  it('params: problem, safe, E.164, maps link, London time, page, ordinal position', () => {
    expect(callbackBodyParams(alert())).toEqual([
      'Puncture',
      'Yes',
      '+447123456412',
      'https://maps.google.com/?q=51.58000,-0.22000',
      '02:14 Mon 9 Nov',
      '/mobile-tyre-fitting/barnet',
      '2nd',
    ]);
    expect(callbackBodyParams(alert({ position: null }))[6]).toBe('—');
  });

  it('params never contain newlines/tabs or long space runs, never empty', () => {
    const p = callbackBodyParams(alert({ location: { kind: 'text', text: 'A406\n\tnear     Brent   Cross' } }));
    expect(p[3]).toBe('A406 near Brent Cross');
    expect(cleanParam('   ')).toBe('—');
  });

  it('customer text is re-sanitised at the delivery layer (WhatsApp params + email text/html)', () => {
    const nasty = alert({
      location: { kind: 'text', text: 'A406\u202E near\u0007 https://evil.test www.evil.test\n\nBrent' },
      source: '/x\u200D\u0000y',
    });
    const p = callbackBodyParams(nasty);
    for (const v of [p[3], p[5]]) {
      expect(v).not.toMatch(/[\p{Cc}\p{Cf}]/u);
      expect(v).not.toMatch(/https?:\/\//i);
    }
    expect(p[3]).toBe('A406 near evil.test www[.]evil.test Brent');
    const e = callbackEmail(nasty);
    const textRows = e.text.split('\n').filter((l) => l.startsWith('Location') || l.startsWith('Page'));
    for (const l of textRows) {
      expect(l).not.toMatch(/[\p{Cc}\p{Cf}]/u);
      expect(l).not.toMatch(/https?:\/\/evil/i);
    }
    expect(e.html).not.toMatch(/[\u202E\u200D\u0000\u0007]/);
    expect(e.html).not.toContain('https://evil.test');
    // the server-built maps link is still a working link
    expect(callbackBodyParams(alert())[3]).toMatch(/^https:\/\/maps\.google\.com\//);
  });

  it('bare domains are defanged at the delivery layer too', () => {
    const p = callbackBodyParams(alert({ location: { kind: 'text', text: 'near evil.co.uk and www.bad.com' } }));
    expect(p[3]).toBe('near evil[.]co[.]uk and www[.]bad[.]com');
  });

  it('email carries signed Mark-as-called / cancel links on the link base', () => {
    const e = callbackEmail(alert());
    const m = e.text.match(/Mark as called: (\S+)/)!;
    const u = new URL(m[1]);
    expect(u.origin).toBe('http://localhost:3000');
    expect(verify('called', 'AbCdEfGhIjKlMnOpQrStUv', u.searchParams.get('sig'))).toBe(true);
    expect(e.text).toMatch(/No answer \/ cancel: \S+\/cancel\?sig=/);
    expect(callbackEmail(alert({ location: { kind: 'text', text: '<script>x</script>' } })).html).not.toContain('<script>');
  });
});

describe('email buttons', () => {
  beforeEach(() => resetEnv({ QUEUE_SIGNING_SECRET: TEST_SECRET }));

  it('geo: call and Maps buttons use the same link as the Location row; no extra text line', () => {
    const { html, text } = callbackEmail(alert());
    expect(html).toContain('href="tel:+447123456412"');
    expect(html).toContain('Call customer');
    expect(html).toContain('href="https://maps.google.com/?q=51.58000,-0.22000"');
    expect(html).toContain('Open their location in Maps');
    expect(text).not.toContain('Maps search:');
  });

  it('typed: an encoded Maps search of the sanitised text, even when the length cap splits an emoji', () => {
    const { html, text } = callbackEmail(alert({ location: { kind: 'text', text: 'A406 "Brent" & <Cross> #2' } }));
    const url = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent('A406 "Brent" & <Cross> #2')}`;
    expect(text).toContain(`Maps search: ${url}`);
    expect(html).toContain(`href="${url.replace(/&/g, '&amp;').replace(/'/g, '&#39;')}"`);
    expect(() => callbackEmail(alert({ location: { kind: 'text', text: `${'a'.repeat(199)}\u{1F697}` } }))).not.toThrow();
  });
});

describe('test seams + link base', () => {
  beforeEach(() => resetEnv());

  it('*_API_BASE are honoured off-Vercel and ignored whenever VERCEL_ENV is set', () => {
    process.env.WHATSAPP_API_BASE = 'http://localhost:4010/wa';
    process.env.RESEND_API_BASE = 'http://localhost:4010/resend';
    expect(waApiBase()).toBe('http://localhost:4010/wa');
    expect(resendApiBase()).toBe('http://localhost:4010/resend');
    for (const env of ['preview', 'production', 'development']) {
      process.env.VERCEL_ENV = env;
      expect(waApiBase()).toBe('https://graph.facebook.com');
      expect(resendApiBase()).toBe('https://api.resend.com');
    }
  });

  it('dispatcher link base: production alias on prod, deployment URL on preview, request origin locally', () => {
    expect(dispatcherLinkBase('http://localhost:3000')).toBe('http://localhost:3000');
    process.env.VERCEL_ENV = 'preview';
    process.env.VERCEL_URL = 'etl-abc.vercel.app';
    expect(dispatcherLinkBase('https://evil.test')).toBe('https://etl-abc.vercel.app');
    process.env.VERCEL_ENV = 'production';
    expect(dispatcherLinkBase('https://evil.test')).toBe(site.templateBaseUrl);
  });
});

describe('deliver() against the stub channel server', () => {
  let stub: StubServer;
  beforeAll(async () => {
    stub = await startStubServer(0);
  });
  afterAll(async () => stub?.close());
  beforeEach(() => {
    resetEnv(channelEnv(stub.url));
    stub.reset();
  });

  it('paged: both channels accepted; template payload has body + 2 signed URL buttons', async () => {
    const out = await deliver(alert(), createDeadline(7000));
    expect(out).toEqual({ whatsapp: 'accepted', email: 'accepted' });
    const wa = stub.deliveries.find((d) => d.channel === 'whatsapp')!.body as {
      to: string;
      template: { name: string; language: { code: string }; components: Array<{ type: string; index?: string; parameters: Array<{ text: string }> }> };
    };
    expect(wa.to).toBe('447700900000');
    expect(wa.template.name).toBe('callback_request');
    expect(wa.template.language.code).toBe('en_GB');
    const [body, b0, b1] = wa.template.components;
    expect(body.parameters).toHaveLength(7);
    expect(b0.parameters[0].text).toMatch(/^AbCdEfGhIjKlMnOpQrStUv\/called\?sig=/);
    expect(b1.parameters[0].text).toMatch(/^AbCdEfGhIjKlMnOpQrStUv\/cancel\?sig=/);
  });

  it('email_only / fail / wa_auth outcomes', async () => {
    stub.setMode('email_only');
    expect(await deliver(alert(), createDeadline(7000))).toEqual({ whatsapp: 'failed', email: 'accepted' });
    stub.setMode('fail');
    expect(await deliver(alert(), createDeadline(7000))).toEqual({ whatsapp: 'failed', email: 'failed' });
    const spy = vi.spyOn(console, 'log').mockImplementation(() => undefined);
    stub.setMode('wa_auth');
    expect((await deliver(alert(), createDeadline(7000))).whatsapp).toBe('auth_failed');
    expect(spy.mock.calls.some((c) => String(c[0]).includes('"whatsapp_auth_failed"'))).toBe(true);
    spy.mockRestore();
  });

  it('slow channels are cut off at the request deadline', async () => {
    stub.setMode('slow', 3000);
    const t0 = Date.now();
    const out = await deliver(alert(), createDeadline(500));
    expect(out).toEqual({ whatsapp: 'failed', email: 'failed' });
    // Deadline + 2 s of scheduler slack, still under the 3 s channel delay: the cut-off happened.
    expect(Date.now() - t0).toBeLessThan(2500);
  });

  it('not configured -> not_configured', async () => {
    resetEnv();
    expect(await deliver(alert(), createDeadline(7000))).toEqual({ whatsapp: 'not_configured', email: 'not_configured' });
  });
});
