// Job done -> one WhatsApp review request (signed `done` action, idempotent, never for closed jobs).
import * as React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import * as actionRoute from '@/app/api/queue/[requestId]/[action]/route';
import * as pollRoute from '@/app/api/queue/[requestId]/route';
import { REVIEW_LINK, REVIEW_TEMPLATE_BODY, REVIEW_TEMPLATE_BUTTONS, reviewConfig, reviewTemplatePayload } from '@/lib/delivery/whatsapp';
import { K, enqueue, extendForJob, mark, newRequestId } from '@/lib/queue';
import { PENDING_STALE_MS, claimState, completeJob } from '@/lib/review';
import { JOB_TTL_MS, doneExpiry, doneQuery, sign, signDone } from '@/lib/sign';
import { trackKey } from '@/lib/tracking';
import { type StubServer, startStubServer } from '@/scripts/stub-channels';
import { TEST_SECRET, resetEnv } from './helpers/env';
import { type RedisStack, hasRedisServer, testRedis, useRedisEnv } from './helpers/redis-stack';

(globalThis as unknown as { React: typeof React }).React = React;

const ORIGIN = 'http://localhost:3000';
const TEL = '447123456412';
const sig2 = () => AbortSignal.timeout(2000);

describe('review_request template', () => {
  beforeEach(() => resetEnv());

  it('body and button are the approved static text (no variables)', () => {
    expect(REVIEW_TEMPLATE_BODY).toBe(
      'Thanks for choosing 247 Emergency Tyres today. If you have a minute, an honest Google review would really help us.',
    );
    expect(REVIEW_TEMPLATE_BODY).not.toMatch(/\{\{/);
    expect(REVIEW_TEMPLATE_BUTTONS).toEqual([{ text: 'Leave a review', url: 'https://emergencytyrelondon.co.uk/review' }]);
    expect(REVIEW_LINK).toBe('https://emergencytyrelondon.co.uk/review');
  });

  it('not configured without WHATSAPP_REVIEW_TEMPLATE_NAME (dispatch numbers are not needed)', () => {
    process.env.WHATSAPP_TOKEN = 't';
    process.env.WHATSAPP_PHONE_NUMBER_ID = 'p';
    expect(reviewConfig()).toBeNull();
    process.env.WHATSAPP_REVIEW_TEMPLATE_NAME = 'review_request';
    expect(reviewConfig()).toEqual({ token: 't', phoneNumberId: 'p', template: 'review_request', lang: 'en_GB' });
  });

  it('payload has no body or button parameters (static URL button)', () => {
    const p = reviewTemplatePayload(TEL, { token: 't', phoneNumberId: 'p', template: 'review_request', lang: 'en_GB' });
    expect(p).toEqual({
      messaging_product: 'whatsapp',
      to: TEL,
      type: 'template',
      template: { name: 'review_request', language: { code: 'en_GB' } },
    });
    expect(JSON.stringify(p)).not.toContain('components');
  });
});

describe.skipIf(!hasRedisServer())('job done -> review request (real Redis)', () => {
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
  afterEach(() => vi.restoreAllMocks());

  const sends = () => stub.deliveries.filter((d) => d.channel === 'whatsapp');
  const job = async (status: 'open' | 'called' = 'called', tel = TEL) => {
    const id = newRequestId();
    await enqueue(id, '•••412', Date.now(), sig2(), tel);
    if (status === 'called') await mark(id, 'called', 'dispatcher', Date.now(), sig2());
    return id;
  };
  const expOf = async (id: string) => doneExpiry(Number(await s.cmd('HGET', K.req(id), 'createdAt')));
  const post = (id: string, sig: string, form = true, e = '') =>
    actionRoute.POST(
      new Request(`${ORIGIN}/api/queue/${id}/done`, {
        method: 'POST',
        headers: {
          origin: ORIGIN,
          host: 'localhost:3000',
          'content-type': form ? 'application/x-www-form-urlencoded' : 'application/json',
        },
        body: form ? new URLSearchParams({ e, sig }).toString() : JSON.stringify({ e, sig }),
      }),
      { params: Promise.resolve({ requestId: id, action: 'done' }) },
    );

  it('enqueue stores the number; the record is kept for 12 months, open or called', async () => {
    const id = await job('open');
    expect(await s.cmd('HGET', K.req(id), 'tel')).toBe(TEL);
    expect(Number(await s.cmd('TTL', K.req(id)))).toBeGreaterThan(JOB_TTL_MS / 1000 - 60);
    await s.cmd('EXPIRE', K.req(id), '3600'); // queued before records were kept this long
    await mark(id, 'called', 'dispatcher', Date.now(), sig2());
    expect(Number(await s.cmd('TTL', K.req(id)))).toBeGreaterThan(JOB_TTL_MS / 1000 - 60);
  });

  it('a drive link keeps an OPEN record for the job life (extend-only), so done works later', async () => {
    const id = await job('open');
    await s.cmd('EXPIRE', K.req(id), '3600');
    await extendForJob(id, Date.now(), sig2());
    expect(Number(await s.cmd('TTL', K.req(id)))).toBeGreaterThan(JOB_TTL_MS / 1000 - 60);
    expect(await s.cmd('HGET', K.req(id), 'status')).toBe('open'); // status untouched
    // Never shortens: an extend computed from a later "now" doesn't cut an already-longer TTL.
    await s.cmd('EXPIRE', K.req(id), String(JOB_TTL_MS / 1000 + 3600));
    await extendForJob(id, Date.now(), sig2());
    expect(Number(await s.cmd('TTL', K.req(id)))).toBeGreaterThan(JOB_TTL_MS / 1000 + 3000);
    // Cancelled / missing records are not extended (or created).
    const c = await job('open');
    await s.cmd('EXPIRE', K.req(c), '3600');
    await mark(c, 'cancelled', 'customer', Date.now(), sig2());
    await extendForJob(c, Date.now(), sig2());
    expect(Number(await s.cmd('TTL', K.req(c)))).toBeLessThanOrEqual(3600);
    const ghost = newRequestId();
    await extendForJob(ghost, Date.now(), sig2());
    expect(await s.cmd('EXISTS', K.req(ghost))).toBe(0);
  });

  it('opening the drive page extends the open record', async () => {
    const id = await job('open');
    await s.cmd('EXPIRE', K.req(id), '3600');
    const exp = Date.now() + 3_600_000;
    const { default: Drive } = await import('@/app/drive/[id]/page');
    const q = new URLSearchParams(`e=${exp}&sig=${encodeURIComponent((await import('@/lib/sign')).signTrack('track-drive', id, exp)!)}`);
    await Drive({ params: Promise.resolve({ id }), searchParams: Promise.resolve(Object.fromEntries(q)) });
    expect(Number(await s.cmd('TTL', K.req(id)))).toBeGreaterThan(JOB_TTL_MS / 1000 - 60);
  });

  it('done sends exactly one review_request to the customer; the second tap reports already_sent', async () => {
    const id = await job();
    const r1 = await completeJob(id, Date.now());
    expect(r1).toEqual({ status: 'done', changed: true, review: 'sent' });
    const r2 = await completeJob(id, Date.now());
    expect(r2).toEqual({ status: 'done', changed: false, review: 'already_sent' });
    expect(sends()).toHaveLength(1);
    expect(sends()[0].body).toEqual({
      messaging_product: 'whatsapp',
      to: TEL,
      type: 'template',
      template: { name: 'review_request', language: { code: 'en_GB' } },
    });
    expect(await s.cmd('HGET', K.req(id), 'tel')).toBeNull(); // number dropped once used
    expect(await s.cmd('GET', K.review(id))).toBe('sent');
  });

  it('concurrent taps still send once', async () => {
    const id = await job();
    const rs = await Promise.all([completeJob(id, Date.now()), completeJob(id, Date.now()), completeJob(id, Date.now())]);
    expect(sends()).toHaveLength(1);
    expect(rs.filter((r) => r.review === 'sent')).toHaveLength(1);
  });

  it('done straight from open works too (dispatcher skipped Mark as called)', async () => {
    const id = await job('open');
    expect(await completeJob(id, Date.now())).toMatchObject({ status: 'done', review: 'sent' });
    expect(Number(await s.cmd('ZCARD', K.open))).toBe(0);
  });

  it('never sends for cancelled or expired requests', async () => {
    const id = await job('open');
    await mark(id, 'cancelled', 'customer', Date.now(), sig2());
    expect(await s.cmd('HGET', K.req(id), 'tel')).toBeNull(); // cancel drops the number
    expect(await completeJob(id, Date.now())).toEqual({ status: 'cancelled', changed: false, review: 'not_sent' });
    expect(await completeJob(newRequestId(), Date.now())).toEqual({ status: 'expired', changed: false, review: 'not_sent' });
    expect(sends()).toHaveLength(0);
    expect(await s.cmd('HGET', K.req(id), 'status')).toBe('cancelled');
  });

  it('not configured: job is still done, nothing sent, nothing claimed', async () => {
    useTestEnv({ WHATSAPP_REVIEW_TEMPLATE_NAME: '' });
    const id = await job();
    expect(await completeJob(id, Date.now())).toEqual({ status: 'done', changed: true, review: 'not_configured' });
    expect(sends()).toHaveLength(0);
    expect(await s.cmd('GET', K.review(id))).toBeNull();
  });

  it('WhatsApp failure is reported (with the claim kept, so no surprise resend later)', async () => {
    stub.setMode('fail');
    const spy = vi.spyOn(globalThis, 'fetch');
    const id = await job();
    expect((await completeJob(id, Date.now())).review).toBe('failed');
    expect((await completeJob(id, Date.now())).review).toBe('failed');
    expect(spy.mock.calls.filter(([u]) => String(u).startsWith(`${stub.url}/wa/`))).toHaveLength(1);
  });

  it('a request without a stored number reports no_number', async () => {
    const id = await job('called', '');
    expect((await completeJob(id, Date.now())).review).toBe('no_number');
    expect(sends()).toHaveLength(0);
  });

  it('an unusable stored number records no_number (not failed)', async () => {
    const id = await job('called', '33612345678');
    expect((await completeJob(id, Date.now())).review).toBe('no_number');
    expect(await s.cmd('GET', K.review(id))).toBe('no_number');
    expect((await completeJob(id, Date.now())).review).toBe('no_number');
    expect(sends()).toHaveLength(0);
  });

  it('a pending claim reads as "sending", and as failed once older than 60 s', () => {
    const now = 1_000_000;
    expect(claimState(`pending:${now - 1000}`, now)).toBe('sending');
    expect(claimState(`pending:${now - PENDING_STALE_MS}`, now)).toBe('failed');
    expect(claimState('pending:x', now)).toBe('failed');
    expect(claimState('sent', now)).toBe('already_sent');
    expect(claimState('failed', now)).toBe('failed');
    expect(claimState('no_number', now)).toBe('no_number');
    expect(claimState(null, now)).toBeNull();
  });

  it('a second tap while the first is still sending says so (no resend)', async () => {
    const id = await job();
    await s.cmd('SET', K.review(id), `pending:${Date.now()}`, 'EX', '600');
    expect((await completeJob(id, Date.now())).review).toBe('sending');
    expect(sends()).toHaveLength(0);
  });

  it('done ends live tracking and the customer poll still sees "called"', async () => {
    const id = await job();
    await completeJob(id, Date.now());
    expect(await s.cmd('HGET', trackKey(id), 'state')).toBe('ended');
    const res = await pollRoute.GET(new Request(`${ORIGIN}/api/queue/${id}`, { headers: { origin: ORIGIN } }), {
      params: Promise.resolve({ requestId: id }),
    });
    expect(await res.json()).toMatchObject({ status: 'called', position: null });
  });

  it('the full number is never logged', async () => {
    const id = await job();
    await completeJob(id, Date.now());
    const logged = (console.log as unknown as { mock: { calls: unknown[][] } }).mock.calls.flat().join('\n');
    expect(logged).toContain('review_request');
    expect(logged).not.toContain(TEL);
    expect(logged).not.toContain('7123456412');
  });

  it('route: done signature binds an expiry; wrong action / no exp / expired are refused', async () => {
    const id = await job();
    const exp = await expOf(id);
    expect((await post(id, sign('called', id)!, true, String(exp))).status).toBe(403);
    expect((await post(id, sign('done', id)!, true, String(exp))).status).toBe(403); // unbound done sig
    expect((await post(id, signDone(id, exp)!)).status).toBe(403); // exp missing
    expect((await post(id, signDone(id, exp)!, true, String(exp + 1))).status).toBe(403); // exp swapped
    const past = Date.now() - 1000;
    expect((await post(id, signDone(id, past)!, true, String(past))).status).toBe(403); // expired
    expect(sends()).toHaveLength(0);
    const sig = signDone(id, exp)!;
    const r = await post(id, sig, true, String(exp));
    expect(r.status).toBe(303);
    expect(r.headers.get('location')).toBe(`/q/${id}/done?e=${exp}&sig=${encodeURIComponent(sig)}&r=sent`);
    const again = await post(id, sig, false, String(exp));
    expect(await again.json()).toEqual({ ok: true, status: 'done', changed: false, review: 'already_sent' });
    expect(await s.cmd('GET', `evj:${new Date().toISOString().slice(0, 10).replaceAll('-', '')}:done`)).toBe('1');
    expect(sends()).toHaveLength(1);
  });

  it('route: Redis failure on a form tap redirects back to the page with err=1 (not raw JSON)', async () => {
    const id = await job();
    const exp = await expOf(id);
    const sig = signDone(id, exp)!;
    s.setDown(true);
    try {
      const r = await post(id, sig, true, String(exp));
      expect(r.status).toBe(303);
      expect(r.headers.get('location')).toBe(`/q/${id}/done?e=${exp}&sig=${encodeURIComponent(sig)}&err=1`);
      expect((await post(id, sig, false, String(exp))).status).toBe(503);
    } finally {
      s.setDown(false);
    }
    const html = await render(id, 'done', { err: '1' });
    expect(html).toContain("The queue isn't answering right now. Please try again in a minute.");
    expect(html).toContain(`action="/api/queue/${id}/done"`);
  });

  async function render(id: string, action: 'called' | 'done', extra: Record<string, string> = {}): Promise<string> {
    const { default: Page } = await import('@/app/q/[id]/[action]/page');
    const auth = action === 'done' ? Object.fromEntries(new URLSearchParams(doneQuery(id, await expOf(id)))) : { sig: sign(action, id)! };
    const el = await Page({
      params: Promise.resolve({ id, action }),
      searchParams: Promise.resolve({ ...auth, ...extra }),
    });
    return renderToStaticMarkup(el).replace(/&#x27;/g, "'");
  }

  it('called page offers "Job done" once called; done page confirms before any send', async () => {
    const open = await job('open');
    expect(await render(open, 'called')).not.toContain(`/q/${open}/done`);
    const id = await job();
    const called = await render(id, 'called');
    expect(called).toContain(`href="/q/${id}/done?${doneQuery(id, await expOf(id)).replace(/&/g, '&amp;')}"`);
    expect(called).toContain('Job done – send review request');
    const confirm = await render(id, 'done');
    expect(confirm).toContain(`action="/api/queue/${id}/done"`);
    expect(confirm).toContain(`name="e" value="${await expOf(id)}"`);
    expect(confirm).not.toContain('isn\'t answering');
    expect(sends()).toHaveLength(0); // GET never sends
  });

  it('outcome page: sent hides the fallback; failed / not configured show the copyable link', async () => {
    const id = await job();
    await completeJob(id, Date.now());
    const sent = await render(id, 'done', { r: 'sent' });
    expect(sent).toContain('has been sent a WhatsApp');
    expect(sent).not.toContain('review-fallback');
    expect(await render(id, 'done')).toContain('already sent'); // later visit reads the claim
    // The stored claim wins over ?r=: a forged r=failed still shows "already sent".
    expect(await render(id, 'done', { r: 'failed' })).toContain('already sent');
    // ...and a forged r=sent without any claim can't claim success.
    useTestEnv({ WHATSAPP_REVIEW_TEMPLATE_NAME: '' });
    const none = await job();
    await completeJob(none, Date.now());
    const forged = await render(none, 'done', { r: 'sent' });
    expect(forged).not.toContain('has been sent');
    expect(forged).toContain('review-fallback');
    useTestEnv();

    await s.cmd('SET', K.review(id), 'failed');
    const failed = await render(id, 'done');
    expect(failed).toContain("didn't go through");
    expect(failed).toContain('review-fallback');
    expect(failed).toContain(REVIEW_LINK);

    useTestEnv({ WHATSAPP_REVIEW_TEMPLATE_NAME: '' });
    const other = await job();
    await completeJob(other, Date.now());
    const nc = await render(other, 'done', { r: 'not_configured' });
    expect(nc).toContain("aren't set up yet");
    expect(nc).toContain(REVIEW_LINK);
  });

  it('done page for a cancelled request says nothing is sent and has no button', async () => {
    const id = await job('open');
    await mark(id, 'cancelled', 'dispatcher', Date.now(), sig2());
    const html = await render(id, 'done');
    expect(html).toContain('This request was cancelled, so no review request is sent.');
    expect(html).not.toContain('<form');
  });
});
