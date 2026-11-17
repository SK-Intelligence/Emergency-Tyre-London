// Serial, runs LAST (config: depends on every other project). Stops Redis mid-test and restores it in afterEach.
import { test, expect } from '../fixtures/test';
import { MAIN_URL, uniquePhone } from '../fixtures/env';
import { dialog, journeyToQueue } from '../helpers/chat';
import { advance, ring } from '../helpers/queue';
import { postCallback } from '../helpers/api';
import { redis } from '../helpers/server';

test.describe.configure({ mode: 'serial' });
test.afterEach(async () => {
  await redis.up();
});

test.describe('Redis outage', () => {
  test('B shows "Live position unavailable" after failed polls, the ring keeps running, and a new submit still succeeds without a position', async ({ page, request }) => {
    test.setTimeout(120_000);
    // A is already waiting, so B is 2nd and gets a long (300 s) countdown to watch the position line in.
    expect((await postCallback(request)).status()).toBe(200);
    await page.clock.install();
    await journeyToQueue(page, uniquePhone());
    await expect(dialog(page).getByText("You're 2nd in line for a callback")).toBeVisible();

    await redis.down();
    await advance(page, 100_000);
    await expect(dialog(page).getByText('Live position unavailable — call us if urgent')).toBeVisible();
    await expect(dialog(page).getByText(/You're (next|2nd)/)).toHaveCount(0); // no stale position
    await expect(ring(page)).toBeVisible(); // never a blank screen: countdown + call-us stay
    await expect(dialog(page).getByRole('link', { name: /Call us now/ })).toBeVisible();

    // New customer while Redis is down: 200, no position (queue:null), email/whatsapp still go out.
    const r = await postCallback(request);
    expect(r.status()).toBe(200);
    const body = await r.json();
    expect(body.queue).toBeNull();
    expect(['paged', 'email_only']).toContain(body.mode);
  });

  test('when Redis returns, a new request gets a position again', async ({ request }) => {
    await redis.down();
    expect((await (await postCallback(request)).json()).queue).toBeNull();
    await redis.up();
    const body = await (await postCallback(request)).json();
    expect(body.queue).not.toBeNull();
    expect(body.queue.position).toBeGreaterThanOrEqual(1);
  });

  test('the no-JS result page degrades to a queue line without a live number when Redis is down', async ({ page }) => {
    const sent = await postCallback(page.request);
    const { requestId } = await sent.json();
    await redis.down();
    await page.goto(`${MAIN_URL}/call-me-back/sent?state=paged&id=${requestId}`);
    await expect(page.getByText(/in line — the next available dispatcher|next in line for a callback|th in line for a callback/).first()).toBeVisible();
    await expect(page.locator('a[href^="tel:"]').filter({ visible: true }).first()).toBeVisible();
  });
});
