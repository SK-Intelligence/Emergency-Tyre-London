// Dispatcher confirm page /q/[id]/[action]: copy for a missing entry and for a detached email_only entry.
import * as React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { detachEntry, enqueue, newRequestId } from '@/lib/queue';
import { sign } from '@/lib/sign';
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
});
