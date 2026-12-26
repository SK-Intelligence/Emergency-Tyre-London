// Job done -> WhatsApp opens on the dispatcher's phone with the review request ready (dispatcher links only).
import * as React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import * as actionRoute from '@/app/api/queue/[requestId]/[action]/route';
import * as pollRoute from '@/app/api/queue/[requestId]/route';
import { POST as reviewPost } from '@/app/api/review-request/route';
import { K, enqueue, extendForJob, mark, newRequestId } from '@/lib/queue';
import { REVIEW_LINK, REVIEW_MESSAGE, completeJob, openedAt, reviewWhatsAppUrl } from '@/lib/review';
import { JOB_TTL_MS, TRACK_LINK_TTL_MS, doneExpiry, sign, signDone } from '@/lib/sign';
import { trackKey } from '@/lib/tracking';
import { TEST_SECRET, resetEnv } from './helpers/env';
import { type RedisStack, hasRedisServer, testRedis, useRedisEnv } from './helpers/redis-stack';

(globalThis as unknown as { React: typeof React }).React = React;

const ORIGIN = 'http://localhost:3000';
const TEL = '447123456412';
const sig2 = () => AbortSignal.timeout(2000);

describe('review message', () => {
  it('opens a chat with the customer; plain text, the review link, and true on any day', () => {
    const u = new URL(reviewWhatsAppUrl(TEL));
    expect(u.origin + u.pathname).toBe(`https://wa.me/${TEL}`);
    expect(u.searchParams.get('text')).toBe(REVIEW_MESSAGE);
    expect(REVIEW_LINK).toBe('https://emergencytyrelondon.co.uk/review');
    expect(REVIEW_MESSAGE).toContain(REVIEW_LINK);
    expect(REVIEW_MESSAGE).not.toMatch(/today/i); // jobs are often closed days later
  });
  it('openedAt reads only the opened flag', () => {
    expect(openedAt('opened:1000')).toBe(1000);
    for (const v of [null, 'sent', 'failed', 'pending:5', 'opened:x']) expect(openedAt(v)).toBeNull();
  });
});

describe.skipIf(!hasRedisServer())('job done and review request (real Redis)', () => {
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

  const openReview = (id: string, sig = sign('called', id)!, origin = ORIGIN) =>
    reviewPost(
      new Request(`${ORIGIN}/api/review-request`, {
        method: 'POST',
        headers: { origin, host: 'localhost:3000', 'content-type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({ id, sig }).toString(),
      }),
    );
  const calledPath = (id: string) => `/q/${id}/called?sig=${encodeURIComponent(sign('called', id)!)}`;
  async function render(id: string, action: 'called' | 'done', extra: Record<string, string> = {}, exp?: number): Promise<string> {
    const { default: Page } = await import('@/app/q/[id]/[action]/page');
    const e = exp ?? (await expOf(id));
    const auth = action === 'done' ? { e: String(e), sig: signDone(id, e)! } : { sig: sign(action, id)! };
    const el = await Page({ params: Promise.resolve({ id, action }), searchParams: Promise.resolve({ ...auth, ...extra }) });
    return renderToStaticMarkup(el).replace(/&#x27;/g, "'");
  }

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

  it('one tap: marks the job done, ends tracking, opens WhatsApp; a second tap can open it again', async () => {
    for (const from of ['open', 'called'] as const) {
      await s.flush();
      const id = await job(from);
      const r = await openReview(id);
      expect(r.status).toBe(303);
      expect(r.headers.get('location')).toBe(reviewWhatsAppUrl(TEL));
      expect(r.headers.get('referrer-policy')).toBe('no-referrer');
      expect(await s.cmd('HGET', K.req(id), 'status')).toBe('done');
      expect(await s.cmd('HGET', K.req(id), 'tel')).toBe(TEL); // kept with the job record
      expect(Number(await s.cmd('ZCARD', K.open))).toBe(0);
      expect(await s.cmd('HGET', trackKey(id), 'state')).toBe('ended');
      expect((await openReview(id)).headers.get('location')).toBe(reviewWhatsAppUrl(TEL));
      expect(await s.cmd('GET', `evj:${new Date().toISOString().slice(0, 10).replaceAll('-', '')}:done`)).toBe('1');
      expect(await render(id, 'called')).toContain('Open the review request again');
    }
  });

  it('a job the customer cancelled (often by ringing) can still be asked, and stays cancelled', async () => {
    const id = await job('open');
    await mark(id, 'cancelled', 'customer', Date.now(), sig2());
    expect(await render(id, 'called')).toContain('Send review request');
    expect((await openReview(id)).headers.get('location')).toBe(reviewWhatsAppUrl(TEL));
    expect(await s.cmd('HGET', K.req(id), 'status')).toBe('cancelled');
  });

  it('nothing opens for a no-answer job, a missing record, no usable number, or one sent before the switch', async () => {
    const noAnswer = await job('open');
    await mark(noAnswer, 'cancelled', 'dispatcher', Date.now(), sig2());
    expect(await render(noAnswer, 'called')).not.toContain('eview request');
    const sent = await job();
    await s.cmd('SET', K.review(sent), 'sent');
    const cases = [noAnswer, newRequestId(), await job('called', ''), await job('called', '33612345678'), sent];
    for (const id of cases) expect((await openReview(id)).headers.get('location')).toBe(calledPath(id));
    const typed = await render(cases[2], 'called');
    expect(typed).toContain('/q/review?'); // type the number instead
    expect(typed).not.toContain('action="/api/review-request"');
    const already = await render(sent, 'called');
    expect(already).toContain('already sent for this job');
    expect(already).not.toContain('action="/api/review-request"');
  });

  it('only the dispatcher signature opens it; a driver done signature or a foreign origin is refused', async () => {
    const id = await job();
    for (const bad of [signDone(id, await expOf(id))!, sign('called', newRequestId())!, sign('cancel', id)!, ''])
      expect((await openReview(id, bad)).status).toBe(403);
    expect((await openReview(id, undefined, 'https://evil.example')).status).toBe(403);
    expect(await s.cmd('HGET', K.req(id), 'status')).toBe('called');
  });

  it("the driver's done link: ends the job, never shows the review button or the dispatcher signature", async () => {
    const id = await job();
    const exp = Number(await s.cmd('HGET', K.req(id), 'createdAt')) + TRACK_LINK_TTL_MS;
    const called = encodeURIComponent(sign('called', id)!);
    const before = await render(id, 'done', {}, exp);
    expect(before).toContain(`action="/api/queue/${id}/done"`);
    const r = await post(id, signDone(id, exp)!, true, String(exp));
    expect(r.headers.get('location')).toBe(`/q/${id}/done?e=${exp}&sig=${encodeURIComponent(signDone(id, exp)!)}`);
    const after = await render(id, 'done', {}, exp);
    expect(after).toContain('nothing else to do');
    for (const html of [before, after]) {
      expect(html).not.toContain('/api/review-request');
      expect(html).not.toContain(sign('called', id)!);
      expect(html).not.toContain(called);
    }
    // The dispatcher can still send it afterwards.
    expect(await render(id, 'called')).toContain('Send review request');
  });

  it('pages never contain the number, and logs never do', async () => {
    const id = await job();
    const pages = [await render(id, 'called'), await render(id, 'done')];
    await openReview(id);
    pages.push(await render(id, 'called'), await render(id, 'done'));
    const logged = (console.log as unknown as { mock: { calls: unknown[][] } }).mock.calls.flat().join('\n');
    expect(logged).toContain('queue_marked');
    for (const t of [...pages, logged]) expect(t).not.toContain('7123456412');
  });

  it('done ends live tracking and the customer poll still sees "called"', async () => {
    const id = await job();
    expect(await completeJob(id, Date.now())).toEqual({ status: 'done', changed: true, to: null });
    expect(await completeJob(id, Date.now())).toEqual({ status: 'done', changed: false, to: null });
    expect(await s.cmd('HGET', trackKey(id), 'state')).toBe('ended');
    const res = await pollRoute.GET(new Request(`${ORIGIN}/api/queue/${id}`, { headers: { origin: ORIGIN } }), {
      params: Promise.resolve({ requestId: id }),
    });
    expect(await res.json()).toMatchObject({ status: 'called', position: null });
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
    expect(await s.cmd('HGET', K.req(id), 'status')).toBe('called');
    expect(await (await post(id, signDone(id, exp)!, false, String(exp))).json()).toEqual({ ok: true, status: 'done', changed: true });
  });

  it('queue down on a tap: back to the page with a try-again message, not raw JSON', async () => {
    const id = await job();
    const exp = await expOf(id);
    const sig = signDone(id, exp)!;
    s.setDown(true);
    try {
      expect((await post(id, sig, true, String(exp))).headers.get('location')).toBe(`/q/${id}/done?e=${exp}&sig=${encodeURIComponent(sig)}&err=1`);
      expect((await post(id, sig, false, String(exp))).status).toBe(503);
      expect((await openReview(id)).headers.get('location')).toBe(`${calledPath(id)}&err=1`);
    } finally {
      s.setDown(false);
    }
    for (const action of ['done', 'called'] as const)
      expect(await render(id, action, { err: '1' })).toContain("The queue isn't answering right now. Please try again in a minute.");
  });

  it('called page leads to Job done once called; that page asks before anything happens', async () => {
    const open = await job('open');
    expect(await render(open, 'called')).not.toContain(`/q/${open}/done`);
    const id = await job();
    expect(await render(id, 'called')).toContain(`href="/q/${id}/done?`);
    const confirm = await render(id, 'done');
    expect(confirm).toContain('action="/api/review-request"');
    expect(confirm).toContain('Use the 07882 375227 phone');
    expect(await s.cmd('HGET', K.req(id), 'status')).toBe('called'); // GET changes nothing
  });

  it('done page for a cancelled request has no button', async () => {
    const id = await job('open');
    await mark(id, 'cancelled', 'dispatcher', Date.now(), sig2());
    const html = await render(id, 'done');
    expect(html).toContain('This request was cancelled.');
    expect(html).not.toContain('<form');
  });
});
