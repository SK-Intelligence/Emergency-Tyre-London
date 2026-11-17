// Review LOW #10: a position taken from the URL (no live lookup) is labelled as historical.
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import * as React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { enqueue, newRequestId } from '@/lib/queue';
import { resetMemoryLimiter } from '@/lib/ratelimit';
import { resetEnv } from './helpers/env';
import { type RedisStack, hasRedisServer, testRedis, useRedisEnv } from './helpers/redis-stack';

// Vitest compiles JSX with the classic runtime; give it React without touching vitest.config.ts.
(globalThis as unknown as { React: typeof React }).React = React;

vi.mock('next/headers', () => ({ headers: async () => new Headers() }));

async function render(q: Record<string, string>): Promise<string> {
  const { default: SentPage } = await import('@/app/call-me-back/sent/page');
  const el = await SentPage({ searchParams: Promise.resolve(q) });
  return renderToStaticMarkup(el).replace(/&#x27;/g, "'");
}

describe('sent page position wording', () => {
  beforeEach(() => {
    resetEnv();
    resetMemoryLimiter();
  });

  it('URL pos without a live lookup is labelled "when you joined — it may have changed"', async () => {
    const html = await render({ state: 'paged', id: newRequestId(), pos: '3' });
    expect(html).toContain('You were 3rd when you joined — it may have changed');
    expect(html).not.toContain("You're 3rd in line for a callback");
  });

  it('no pos and no live data -> generic line', async () => {
    const html = await render({ state: 'paged', id: newRequestId() });
    expect(html).toContain("You're in line — the next available dispatcher will ring you");
  });
});

describe.skipIf(!hasRedisServer())('sent page with a live queue', () => {
  let s: RedisStack;
  beforeAll(async () => {
    s = await testRedis();
  });
  afterAll(async () => s?.stop());
  beforeEach(async () => {
    resetEnv();
    resetMemoryLimiter();
    useRedisEnv(s);
    await s.flush();
  });

  it('live lookup wins over the URL pos and reads as current', async () => {
    const a = newRequestId();
    const b = newRequestId();
    await enqueue(a, '•••111', Date.now(), AbortSignal.timeout(2000));
    await enqueue(b, '•••222', Date.now(), AbortSignal.timeout(2000));
    const html = await render({ state: 'paged', id: b, pos: '5' });
    expect(html).toContain("You're 2nd in line for a callback");
    expect(html).not.toContain('when you joined');
  });

  it('rate-limited live lookup falls back to the honest historical wording', async () => {
    const id = newRequestId();
    await enqueue(id, '•••111', Date.now(), AbortSignal.timeout(2000));
    for (let i = 0; i < 120; i++) await render({ state: 'paged', id });
    const html = await render({ state: 'paged', id, pos: '1' });
    expect(html).toContain('You were 1st when you joined — it may have changed');
  });
});
