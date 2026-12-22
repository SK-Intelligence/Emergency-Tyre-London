// Dispatcher confirm page /q/[id]/[action]: copy for a missing entry and for a detached email_only entry.
import * as React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { detachEntry, enqueue, mark, newRequestId } from '@/lib/queue';
import { TRACK_LINK_TTL_MS, sign, verifyTrack } from '@/lib/sign';
import { TEST_SECRET, resetEnv } from './helpers/env';
import { type RedisStack, hasRedisServer, testRedis, useRedisEnv } from './helpers/redis-stack';

// Vitest compiles JSX with the classic runtime; give it React without touching vitest.config.ts.
(globalThis as unknown as { React: typeof React }).React = React;

async function render(id: string, action: 'called' | 'cancel'): Promise<string> {
  const { default: Page } = await import('@/app/q/[id]/[action]/page');
  const el = await Page({
    params: Promise.resolve({ id, action }),
    searchParams: Promise.resolve({ sig: sign(action, id)! }),
  });
  return renderToStaticMarkup(el).replace(/&#x27;/g, "'");
}

describe.skipIf(!hasRedisServer())('/q/ confirm page', () => {
  let s: RedisStack;
  beforeAll(async () => {
    s = await testRedis();
  });
  afterAll(async () => s?.stop());
  beforeEach(async () => {
    resetEnv({ QUEUE_SIGNING_SECRET: TEST_SECRET });
    useRedisEnv(s);
    await s.flush();
  });

  it('missing entry: tells the dispatcher to call from the alert, not "expired"', async () => {
    const html = await render(newRequestId(), 'called');
    expect(html).toContain(
      "This request is no longer in the live queue. If you haven't spoken to the customer, call them using the number in the alert.",
    );
    expect(html).not.toMatch(/expired/i);
    expect(html).not.toContain('<form');
  });

  it('detached email_only entry still shows the masked request and the confirm button', async () => {
    const id = newRequestId();
    await enqueue(id, '•••412', Date.now(), AbortSignal.timeout(2000));
    await detachEntry(id, AbortSignal.timeout(2000));
    const html = await render(id, 'called');
    expect(html).toContain('•••412');
    expect(html).toContain(`action="/api/queue/${id}/called"`);
    expect(html).not.toContain('no longer in the live queue');
  });

  it('tracking link: while the request is open or called, expiring createdAt + TTL (not now + TTL)', async () => {
    const id = newRequestId();
    const createdAt = Date.now() - 20 * 60_000;
    await enqueue(id, '•••412', createdAt, AbortSignal.timeout(2000));
    const html = await render(id, 'called');
    const m = /href="(\/q\/[^"]+\/track\?[^"]+)"/.exec(html);
    expect(m).not.toBeNull();
    const url = new URL(m![1].replace(/&amp;/g, '&'), 'http://x');
    expect(url.searchParams.get('e')).toBe(String(createdAt + TRACK_LINK_TTL_MS));
    expect(verifyTrack('track-drive', id, url.searchParams.get('e'), url.searchParams.get('sig'))).toBe(true);
    // Re-rendering never mints a later expiry.
    expect(await render(id, 'called')).toContain(`e=${createdAt + TRACK_LINK_TTL_MS}`);
    // Not on the cancel page.
    expect(await render(id, 'cancel')).not.toContain('/track?');

    // Still offered once marked called (mark called, then send the driver), same anchored expiry.
    await mark(id, 'called', 'dispatcher', Date.now(), AbortSignal.timeout(2000));
    const called = await render(id, 'called');
    expect(called).toContain('Already marked as called');
    expect(called).toContain(`e=${createdAt + TRACK_LINK_TTL_MS}`);
  });

  it('actions: ask for their location only while open or called; live tracking keeps its name', async () => {
    const id = newRequestId();
    await enqueue(id, '•••412', Date.now(), AbortSignal.timeout(2000));
    const open = await render(id, 'called');
    expect(open).toContain('Mark as called');
    expect(open).toContain('Start live tracking');
    expect(open).toContain('Ask for their location');
    const share = new URL(/href="(https:\/\/wa\.me\/[^"]+)"/.exec(open)![1]);
    expect(share.pathname).toBe('/'); // no phone number: the dispatcher picks the contact
    expect(share.searchParams.get('text')).toContain('https://emergencytyrelondon.co.uk/send-location');
    expect(await render(id, 'cancel')).not.toContain('Ask for their location');
    await mark(id, 'called', 'dispatcher', Date.now(), AbortSignal.timeout(2000));
    expect(await render(id, 'called')).toContain('Ask for their location');

    // Never for a missing or closed job.
    expect(await render(newRequestId(), 'called')).not.toContain('wa.me');
    const closed = newRequestId();
    await enqueue(closed, '•••412', Date.now(), AbortSignal.timeout(2000));
    await mark(closed, 'cancelled', 'customer', Date.now(), AbortSignal.timeout(2000));
    expect(await render(closed, 'called')).not.toContain('wa.me');
  });

  it('tracking link: hidden once createdAt + TTL has passed, open or called', async () => {
    const id = newRequestId();
    await enqueue(id, '•••412', Date.now() - TRACK_LINK_TTL_MS - 60_000, AbortSignal.timeout(2000));
    expect(await render(id, 'called')).not.toContain('/track?');
    await mark(id, 'called', 'dispatcher', Date.now(), AbortSignal.timeout(2000));
    const html = await render(id, 'called');
    expect(html).toContain('Already marked as called');
    expect(html).not.toContain('/track?');
  });

  it('tracking link: absent for a missing, cancelled or record-expired request', async () => {
    expect(await render(newRequestId(), 'called')).not.toContain('/track?');
    const id = newRequestId();
    await enqueue(id, '•••412', Date.now(), AbortSignal.timeout(2000));
    await mark(id, 'cancelled', 'customer', Date.now(), AbortSignal.timeout(2000));
    expect(await render(id, 'called')).not.toContain('/track?');
    const gone = newRequestId();
    await enqueue(gone, '•••412', Date.now(), AbortSignal.timeout(2000));
    await s.cmd('DEL', `q:req:${gone}`); // what the 60 min record TTL does
    expect(await render(gone, 'called')).not.toContain('/track?');
  });
});
