// /q/review -> one WhatsApp review request to a customer who rang (signed link, one per number, daily cap).
import * as React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { POST } from '@/app/api/review-request/route';
import ReviewPage from '@/app/q/review/page';
import { enqueue, mark, newRequestId } from '@/lib/queue';
import { MANUAL_CLAIM_SEC, MANUAL_PER_DAY, MANUAL_RETRY_SEC, manualKeys, sendManualReview } from '@/lib/review-manual';
import { REVIEW_LINK_TTL_MS, reviewAnyPath, reviewPhoneHash, sign, signDone, verifyReviewAny } from '@/lib/sign';
import { type StubServer, startStubServer } from '@/scripts/stub-channels';
import { TEST_SECRET, resetEnv } from './helpers/env';
import { type RedisStack, hasRedisServer, testRedis, useRedisEnv } from './helpers/redis-stack';

(globalThis as unknown as { React: typeof React }).React = React;

const ORIGIN = 'http://localhost:3000';
const TEL = '447123456412';
const sigOf = (exp: number) => new URLSearchParams(reviewAnyPath(exp).split('?')[1]).get('sig')!;

describe.skipIf(!hasRedisServer())('manual review request (real Redis)', () => {
  let s: RedisStack;
  let stub: StubServer;
  beforeAll(async () => {
    s = await testRedis();
    stub = await startStubServer(0);
  });
  afterAll(async () => {
    await s?.stop();
    await stub?.close();
  });
  const useTestEnv = (extra: Record<string, string> = {}) => {
    resetEnv({
      QUEUE_SIGNING_SECRET: TEST_SECRET,
      WHATSAPP_API_BASE: `${stub.url}/wa`,
      WHATSAPP_TOKEN: 'test',
      WHATSAPP_PHONE_NUMBER_ID: 'test',
      WHATSAPP_REVIEW_TEMPLATE_NAME: 'review_request',
      ...extra,
    });
    useRedisEnv(s);
  };
  beforeEach(async () => {
    vi.spyOn(console, 'log').mockImplementation(() => undefined);
    useTestEnv();
    stub.reset();
    await s.flush();
  });
  afterEach(() => {
    s.setDown(false);
    vi.restoreAllMocks();
  });

  const sends = () => stub.deliveries.filter((d) => d.channel === 'whatsapp');
  const claimKey = () => manualKeys(reviewPhoneHash(TEL)!, Date.now()).claim;
  const post = (fields: Record<string, string>, origin = ORIGIN) =>
    POST(
      new Request(`${ORIGIN}/api/review-request`, {
        method: 'POST',
        headers: { origin, host: 'localhost:3000', 'content-type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams(fields).toString(),
      }),
    );
  const auth = () => {
    const exp = Date.now() + 60_000;
    return { e: String(exp), sig: sigOf(exp) };
  };
  const render = async (sp: Record<string, string>) =>
    renderToStaticMarkup(await ReviewPage({ searchParams: Promise.resolve(sp) })).replace(/&#x27;/g, "'");

  it('sends once per number; a repeat or a different spelling of it is refused', async () => {
    const a = auth();
    const r = await post({ ...a, phone: '07123 456412', ok: '1' });
    expect(r.status).toBe(303);
    expect(r.headers.get('location')).toBe(`${reviewAnyPath(Number(a.e))}&r=sent`);
    expect(r.headers.get('location')).not.toContain('456412');
    expect((await post({ ...a, phone: '+447123456412', ok: '1' })).headers.get('location')).toMatch(/&r=already_sent$/);
    expect(sends()).toHaveLength(1);
    expect(sends()[0].body).toMatchObject({ to: TEL, template: { name: 'review_request' } });
    expect(Number(await s.cmd('TTL', claimKey()))).toBeGreaterThan(MANUAL_CLAIM_SEC - 60);
  });

  it('the number is never stored or logged', async () => {
    await post({ ...auth(), phone: '07123456412', ok: '1' });
    const keys = (await s.cmd('KEYS', '*')) as string[];
    const values = await Promise.all(keys.map((k) => s.cmd('GET', k)));
    const logged = (console.log as unknown as { mock: { calls: unknown[][] } }).mock.calls.flat().join('\n');
    for (const text of [keys.join(), values.join(), logged]) expect(text).not.toContain('7123456412');
    expect(logged).toContain('review_manual');
  });

  it('concurrent taps send once', async () => {
    const rs = await Promise.all([1, 2, 3].map(() => sendManualReview(TEL)));
    expect(sends()).toHaveLength(1);
    expect([...rs].sort()).toEqual(['sending', 'sending', 'sent']); // a double tap never reads as a failure
  });

  it('refuses a missing, forged, swapped, expired or other-action signature, and a foreign origin', async () => {
    const a = auth();
    const body = { phone: '07123456412', ok: '1' };
    const exp = Number(a.e);
    const past = Date.now() - 1000;
    for (const bad of [
      { e: a.e, sig: '' },
      { e: a.e, sig: 'x'.repeat(43) },
      { e: String(exp + 1), sig: a.sig },
      { e: String(past), sig: sigOf(past) },
      { e: a.e, sig: signDone('link', exp)! },
      { e: a.e, sig: sign('review-any', 'link')! },
    ])
      expect((await post({ ...bad, ...body })).status).toBe(403);
    expect((await post({ ...a, ...body }, 'https://evil.example')).status).toBe(403);
    expect(sends()).toHaveLength(0);
    resetEnv();
    expect(verifyReviewAny(a.e, a.sig)).toBe(false); // no secret => closed
  });

  it('a bad number or an unticked box sends nothing', async () => {
    expect((await post({ ...auth(), phone: '020 7946 0000', ok: '1' })).headers.get('location')).toMatch(/&r=bad_number$/);
    expect((await post({ ...auth(), phone: '07123456412' })).headers.get('location')).toMatch(/&r=not_confirmed$/);
    expect(sends()).toHaveLength(0);
  });

  it('no clear answer from WhatsApp: never re-sent, even once the claim is stale', async () => {
    const real = globalThis.fetch;
    let waCalls = 0;
    vi.spyOn(globalThis, 'fetch').mockImplementation(async (u, init) => {
      if (!String(u).startsWith(`${stub.url}/wa/`)) return real(u, init);
      if (waCalls++ === 0) throw new DOMException('timed out', 'TimeoutError');
      return new Response('{}', { status: 502 });
    });
    const now = Date.now();
    expect(await sendManualReview(TEL, now)).toBe('unknown');
    expect(await sendManualReview(TEL, now + 1000)).toBe('sending');
    expect(await sendManualReview(TEL, now + 11 * 60_000)).toBe('unknown');
    expect(waCalls).toBe(1);
    expect(Number(await s.cmd('TTL', claimKey()))).toBeGreaterThan(MANUAL_CLAIM_SEC - 60);
    expect(await sendManualReview('447123456413', now)).toBe('unknown'); // 5xx is not a clear refusal
    expect(await render({ ...auth(), r: 'unknown' })).not.toContain('review-fallback');
  });

  it('a refused send can be retried after a short wait, not at once', async () => {
    const real = globalThis.fetch;
    const refuse = vi.spyOn(globalThis, 'fetch').mockImplementation(async (u, init) =>
      String(u).startsWith(`${stub.url}/wa/`) ? new Response('{"error":{"code":132001}}', { status: 404 }) : real(u, init),
    );
    expect(await sendManualReview(TEL)).toBe('failed');
    expect(Number(await s.cmd('TTL', claimKey()))).toBeLessThanOrEqual(MANUAL_RETRY_SEC);
    refuse.mockRestore();
    expect(await sendManualReview(TEL)).toBe('failed');
    expect(sends()).toHaveLength(0);
    await s.cmd('DEL', claimKey());
    expect(await sendManualReview(TEL)).toBe('sent');
  });

  it('stops at the daily limit, without Redis, and when not configured', async () => {
    await s.cmd('SET', manualKeys('x', Date.now()).day, String(MANUAL_PER_DAY));
    expect(await sendManualReview(TEL)).toBe('limit');
    await s.flush();
    s.setDown(true);
    expect(await sendManualReview(TEL)).toBe('unavailable');
    s.setDown(false);
    useTestEnv({ WHATSAPP_REVIEW_TEMPLATE_NAME: '' });
    expect(await sendManualReview(TEL)).toBe('not_configured');
    expect(sends()).toHaveLength(0);
  });

  it('page: form with a valid link, no form without; results and fallback shown', async () => {
    const a = auth();
    const html = await render(a);
    expect(html).toContain('action="/api/review-request"');
    expect(html).not.toContain('review-fallback');
    expect(html).toContain('Ask for their location');
    expect(await render({ ...a, r: 'sent' })).toContain('has been sent a WhatsApp');
    expect(await render({ ...a, r: 'failed' })).toContain('review-fallback');
    const bad = await render({ e: a.e, sig: 'nope', r: 'sent' });
    expect(bad).not.toContain('<form');
    expect(bad).not.toContain('has been sent');
    expect(bad).not.toContain('wa.me');
    expect(sends()).toHaveLength(0); // GET never sends
  });

  it('only the called page of a called job links here, with an expiry anchored to the job', async () => {
    const { default: Page } = await import('@/app/q/[id]/[action]/page');
    const now = Date.now();
    const id = newRequestId();
    const show = async () =>
      renderToStaticMarkup(await Page({ params: Promise.resolve({ id, action: 'called' }), searchParams: Promise.resolve({ sig: sign('called', id)! }) }));
    await enqueue(id, '•••412', now, AbortSignal.timeout(2000), TEL);
    expect(await show()).not.toContain('/q/review');
    await mark(id, 'called', 'dispatcher', now, AbortSignal.timeout(2000));
    expect(await show()).toContain(reviewAnyPath(now + REVIEW_LINK_TTL_MS).replace(/&/g, '&amp;'));
  });
});
