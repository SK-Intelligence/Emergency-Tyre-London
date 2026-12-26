// /q/review -> opens WhatsApp for a customer who rang (signed link, one per number per 30 days).
import * as React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { POST } from '@/app/api/review-request/route';
import ReviewPage from '@/app/q/review/page';
import { enqueue, mark, newRequestId } from '@/lib/queue';
import { reviewWhatsAppUrl } from '@/lib/review';
import { MANUAL_CLAIM_SEC, MANUAL_REOPEN_MS, claimManualReview, manualKey } from '@/lib/review-manual';
import { REVIEW_LINK_TTL_MS, reviewAnyPath, reviewPhoneHash, sign, signDone, verifyReviewAny } from '@/lib/sign';
import { TEST_SECRET, resetEnv } from './helpers/env';
import { type RedisStack, hasRedisServer, testRedis, useRedisEnv } from './helpers/redis-stack';

(globalThis as unknown as { React: typeof React }).React = React;

const ORIGIN = 'http://localhost:3000';
const TEL = '447123456412';
const sigOf = (exp: number) => new URLSearchParams(reviewAnyPath(exp).split('?')[1]).get('sig')!;

describe.skipIf(!hasRedisServer())('manual review request (real Redis)', () => {
  let s: RedisStack;
  beforeAll(async () => {
    s = await testRedis();
  });
  afterAll(async () => {
    await s?.stop();
  });
  beforeEach(async () => {
    vi.spyOn(console, 'log').mockImplementation(() => undefined);
    resetEnv({ QUEUE_SIGNING_SECRET: TEST_SECRET });
    useRedisEnv(s);
    await s.flush();
  });
  afterEach(() => {
    s.setDown(false);
    vi.restoreAllMocks();
  });

  const claimKey = () => manualKey(reviewPhoneHash(TEL)!);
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

  it('opens WhatsApp on the customer with the message, whatever way the number is typed', async () => {
    for (const phone of ['07123 456412', '+447123456412']) {
      const r = await post({ ...auth(), phone, ok: '1' });
      expect(r.status).toBe(303);
      expect(r.headers.get('location')).toBe(reviewWhatsAppUrl(TEL));
      expect(r.headers.get('referrer-policy')).toBe('no-referrer');
    }
    expect(Number(await s.cmd('TTL', claimKey()))).toBeGreaterThan(MANUAL_CLAIM_SEC - 60);
  });

  it('can be reopened for a few minutes (send not pressed), then not again for 30 days', async () => {
    const now = Date.now();
    expect(await claimManualReview(TEL, now)).toBe(true);
    expect(await claimManualReview(TEL, now + MANUAL_REOPEN_MS - 1)).toBe(true);
    expect(await claimManualReview(TEL, now + MANUAL_REOPEN_MS)).toBe(false);
    await s.cmd('SET', claimKey(), 'sent'); // went out automatically before the switch
    const a = auth();
    expect((await post({ ...a, phone: '07123456412', ok: '1' })).headers.get('location')).toBe(`${reviewAnyPath(Number(a.e))}&r=already_sent`);
  });

  it('the number is never stored or logged', async () => {
    await post({ ...auth(), phone: '07123456412', ok: '1' });
    const keys = (await s.cmd('KEYS', '*')) as string[];
    const values = await Promise.all(keys.map((k) => s.cmd('GET', k)));
    const logged = (console.log as unknown as { mock: { calls: unknown[][] } }).mock.calls.flat().join('\n');
    for (const text of [keys.join(), values.join(), logged]) expect(text).not.toContain('7123456412');
    expect(logged).toContain('review_manual');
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
    resetEnv();
    expect(verifyReviewAny(a.e, a.sig)).toBe(false); // no secret => closed
  });

  it('a bad number or an unticked box opens nothing', async () => {
    expect((await post({ ...auth(), phone: '020 7946 0000', ok: '1' })).headers.get('location')).toMatch(/&r=bad_number$/);
    expect((await post({ ...auth(), phone: '07123456412' })).headers.get('location')).toMatch(/&r=not_confirmed$/);
    expect(await s.cmd('EXISTS', claimKey())).toBe(0);
  });

  it('still opens when the queue is down: a person presses send, so nothing can go out twice unseen', async () => {
    s.setDown(true);
    expect((await post({ ...auth(), phone: '07123456412', ok: '1' })).headers.get('location')).toBe(reviewWhatsAppUrl(TEL));
  });

  it('page: form and which phone to use with a valid link, no form without', async () => {
    const a = auth();
    const html = await render(a);
    expect(html).toContain('action="/api/review-request"');
    expect(html).toContain('Use the 07882 375227 phone');
    expect(html).toContain('Ask for their location');
    expect(await render({ ...a, r: 'already_sent' })).toContain('already had a review request');
    const bad = await render({ e: a.e, sig: 'nope', r: 'already_sent' });
    expect(bad).not.toContain('<form');
    expect(bad).not.toContain('already had');
    expect(bad).not.toContain('wa.me');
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
