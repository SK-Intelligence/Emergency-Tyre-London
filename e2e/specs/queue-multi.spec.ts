// Two browser contexts against the real :3000 server path (Redis shim + stub channels in paged mode, no route() mocks).
import { randomUUID } from 'node:crypto';
import { test, expect } from '../fixtures/test';
import { MAIN_URL, signLink, uniquePhone } from '../fixtures/env';
import { dialog, journeyToQueue, title } from '../helpers/chat';
import { captureCallback, hhmm } from '../helpers/queue';
import { markCalled, postCallback } from '../helpers/api';
import { redis, stub } from '../helpers/server';

test.describe('queue with two customers', () => {
  test('second customer is 2nd; dispatcher marks the first called; positions flip within one poll and B keeps its deadline', async ({ browser }) => {
    test.setTimeout(90_000);
    const ctxA = await browser.newContext({ baseURL: MAIN_URL });
    const ctxB = await browser.newContext({ baseURL: MAIN_URL });
    const a = await ctxA.newPage();
    const b = await ctxB.newPage();
    const cbA = captureCallback(a);
    const cbB = captureCallback(b);
    try {
      await journeyToQueue(a, uniquePhone());
      await expect(dialog(a).getByText("You're next in line for a callback")).toBeVisible();

      await journeyToQueue(b, uniquePhone());
      await expect(dialog(b).getByText("You're 2nd in line for a callback")).toBeVisible();
      expect(cbA.body.requestId).not.toBe(cbB.body.requestId);

      // The WhatsApp template for B carries the position in body parameter 7.
      const wa = (await stub.deliveries()).deliveries.filter((d) => d.channel === 'whatsapp');
      expect(wa.length).toBe(2);
      const paramsB = wa[1].body.template.components.find((c: any) => c.type === 'body').parameters.map((p: any) => p.text);
      expect(paramsB[6]).toMatch(/2nd/);

      // B's promised time is later than A's and is fixed by the server.
      expect(cbB.body.deadline).toBeGreaterThan(cbA.body.deadline);
      const deadlineB = hhmm(cbB.body.deadline);
      await expect(dialog(b).getByText(`A dispatcher rings you by ${deadlineB}`)).toBeVisible();

      // Dispatcher: GET only previews (no mutation), POST with the signed link marks called.
      const idA: string = cbA.body.requestId;
      const preview = await a.request.get(`${MAIN_URL}/api/queue/${idA}/called?sig=${signLink('called', idA)}`, { maxRedirects: 0 });
      expect(preview.status()).toBe(303);
      expect((await (await a.request.get(`${MAIN_URL}/api/queue/${idA}`)).json()).status).toBe('open');
      const mark = await markCalled(a.request, idA, signLink('called', idA));
      expect(mark.status()).toBe(303);

      await expect(title(a)).toHaveText('Dispatch is calling you now', { timeout: 15_000 });
      await expect(dialog(b).getByText("You're next in line for a callback")).toBeVisible({ timeout: 15_000 });
      // ...and B's promise was not shortened.
      await expect(dialog(b).getByText(`A dispatcher rings you by ${deadlineB}`)).toBeVisible();
    } finally {
      await ctxA.close();
      await ctxB.close();
    }
  });

  test('a link signed for another action or with a bad signature is refused', async ({ request }) => {
    const r = await postCallback(request);
    const { requestId } = await r.json();
    const bad = await request.get(`${MAIN_URL}/api/queue/${requestId}/called?sig=bad`, { maxRedirects: 0 });
    expect(bad.status()).toBe(403);
    const wrongAction = await request.get(`${MAIN_URL}/api/queue/${requestId}/cancel?sig=${signLink('called', requestId)}`, { maxRedirects: 0 });
    expect(wrongAction.status()).toBe(403);
    expect((await (await request.get(`${MAIN_URL}/api/queue/${requestId}`)).json()).status).toBe('open');
  });

  test('two concurrent POSTs with one idempotency key produce one delivery and one queue entry', async ({ request }) => {
    await stub.mode('slow', 1500);
    const key = randomUUID();
    const phone = uniquePhone();
    const before = Number(await redis.cmd('ZCARD', 'q:open'));
    const [r1, r2] = await Promise.all([postCallback(request, { idempotencyKey: key, phone }), postCallback(request, { idempotencyKey: key, phone })]);
    expect(r1.status()).toBe(200);
    expect(r2.status()).toBe(200);
    expect((await r1.json()).requestId).toBe((await r2.json()).requestId);
    const wa = (await stub.deliveries()).deliveries.filter((d) => d.channel === 'whatsapp');
    expect(wa.length).toBe(1);
    expect(Number(await redis.cmd('ZCARD', 'q:open'))).toBe(before + 1);
  });
});
