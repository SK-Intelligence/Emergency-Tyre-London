// Live driver tracking, end to end on the real :3000 server (Redis shim, stub channels):
// callback -> dispatcher email's "Start live tracking" link -> driver shares (mocked geolocation)
// -> customer sees the van dot move -> driver ends the job -> customer sees "finished".
// OSM tiles are answered locally so the run never depends on the network.
import type { BrowserContext, Page } from '@playwright/test';
import { test, expect } from '../fixtures/test';
import { postCallback } from '../helpers/api';
import { signLink } from '../fixtures/env';
import { redis, stub } from '../helpers/server';
import { MAIN_URL } from '../fixtures/env';

const PNG_1PX = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=', 'base64');
const RICHMOND = { latitude: 51.4613, longitude: -0.3037 };
const KEW = { latitude: 51.4787, longitude: -0.2956 };
const CUSTOMER = { latitude: 51.5072, longitude: -0.1276 };

async function geoContext(page: Page, at: { latitude: number; longitude: number }): Promise<BrowserContext> {
  const ctx = await page.context().browser()!.newContext({
    baseURL: MAIN_URL,
    geolocation: at,
    permissions: ['geolocation'],
    viewport: { width: 390, height: 844 },
  });
  await ctx.route('https://tile.openstreetmap.org/**', (r) => r.fulfill({ status: 200, contentType: 'image/png', body: PNG_1PX }));
  return ctx;
}

const local = (url: string) => {
  const u = new URL(url);
  return `${u.pathname}${u.search}${u.hash}`;
};

test.describe('live driver tracking', () => {
  test('dispatcher link -> driver shares -> customer sees the van move -> job ends', async ({ page, request }) => {
    test.setTimeout(90_000);
    const r = await postCallback(request, { phone: '07700 900456' });
    expect(r.ok()).toBeTruthy();
    const { requestId } = await r.json();

    // The dispatcher email carries the signed tracking link, with the customer's number in the fragment.
    const email = (await stub.deliveries()).deliveries.find((d) => d.channel === 'email');
    const m = /Start live tracking: (\S+)/.exec(email!.body.text);
    expect(m).not.toBeNull();
    const dispatchUrl = m![1];
    expect(dispatchUrl).toContain(`/q/${requestId}/track?e=`);
    expect(dispatchUrl).toMatch(/#to=447700900456$/);

    // Dispatcher page: noindex + no-store, driver link, WhatsApp share prefilled to the customer.
    const res = await page.goto(local(dispatchUrl));
    expect(res!.headers()['x-robots-tag']).toContain('noindex');
    expect(res!.headers()['cache-control']).toContain('no-store');
    await expect(page.getByRole('heading', { name: 'Live tracking' })).toBeVisible();
    const driverUrl = (await page.getByTestId('driver-url').textContent())!;
    const viewUrl = (await page.getByTestId('view-url').textContent())!;
    expect(driverUrl).toContain(`/drive/${requestId}?e=`);
    expect(viewUrl).toContain(`/track/${requestId}?e=`);
    const wa = await page.getByRole('link', { name: 'Send on WhatsApp' }).getAttribute('href');
    expect(wa).toMatch(/^https:\/\/wa\.me\/447700900456\?text=/);
    expect(decodeURIComponent(wa!.split('text=')[1])).toContain(viewUrl);
    await expect(page.getByRole('link', { name: 'Open as driver' })).toHaveAttribute('href', driverUrl);

    // Customer opens the link before the driver starts.
    const customerCtx = await geoContext(page, CUSTOMER);
    const customer = await customerCtx.newPage();
    const tr = await customer.goto(local(viewUrl));
    expect(tr!.headers()['x-robots-tag']).toContain('noindex');
    expect(tr!.headers()['cache-control']).toContain('no-store');
    await expect(customer.getByTestId('track-state')).toHaveAttribute('data-state', 'waiting');
    await expect(customer.getByRole('link', { name: /Call us/ })).toBeVisible();
    await expect(customer.getByText('Location is shared only during your job and deleted when it ends.', { exact: false })).toBeVisible();

    // Driver starts sharing.
    const driverCtx = await geoContext(page, RICHMOND);
    const driver = await driverCtx.newPage();
    const dr = await driver.goto(local(driverUrl));
    expect(dr!.headers()['x-robots-tag']).toContain('noindex');
    await driver.getByRole('button', { name: 'Start sharing location' }).click();
    await expect(driver.getByTestId('driver-status')).toContainText('Sharing live', { timeout: 15_000 });

    // Customer: live, the van dot on the map, OSM attribution.
    await expect(customer.getByTestId('track-state')).toHaveAttribute('data-state', 'live', { timeout: 15_000 });
    const van = customer.locator('path.etl-van');
    await expect(van).toBeVisible();
    await expect(customer.locator('.leaflet-control-attribution')).toContainText('OpenStreetMap');
    await expect(customer.getByTestId('track-updated')).toContainText(/Last updated \d+s ago/);

    // Customer's own location stays in the browser: no request carries it.
    const sent: string[] = [];
    customer.on('request', (q) => sent.push(`${q.url()} ${q.postData() ?? ''}`));
    await customer.getByRole('button', { name: 'Show my location' }).click();
    await expect(customer.getByTestId('track-distance')).toContainText(/about \d+(\.\d)? miles away/);
    expect(sent.join('\n')).not.toContain(String(CUSTOMER.latitude));

    // The van moves: the next ping carries the new fix and the dot follows.
    // Baseline AFTER the fit-to-both-dots zoom has settled, so only the van's own move can change it.
    let before: string | null = null;
    await expect
      .poll(async () => {
        const a = await van.getAttribute('d');
        await customer.waitForTimeout(400);
        const b = await van.getAttribute('d');
        before = b;
        return a === b;
      })
      .toBe(true);
    const moved = customer.waitForResponse(
      async (r) => r.url().includes(`/api/track/${requestId}?`) && Math.abs(((await r.json().catch(() => ({}))) as { lat?: number }).lat! - KEW.latitude) < 1e-4,
      { timeout: 25_000 },
    );
    await driverCtx.setGeolocation(KEW);
    await expect
      .poll(async () => Number(await redis.cmd('HGET', `trk:${requestId}`, 'lat')), { timeout: 20_000 })
      .toBeCloseTo(KEW.latitude, 4);
    await moved;
    await expect.poll(() => van.getAttribute('d'), { timeout: 5_000 }).not.toBe(before);

    // Job done: position deleted, customer sees "finished".
    await driver.getByRole('button', { name: 'Stop sharing only' }).click();
    await expect(driver.getByText('Job finished.', { exact: false })).toBeVisible();
    expect(await redis.cmd('HGET', `trk:${requestId}`, 'lat')).toBeNull();
    await expect(customer.getByTestId('track-state')).toHaveAttribute('data-state', 'ended', { timeout: 15_000 });
    await expect(customer.getByTestId('track-map')).toBeHidden();

    // Dispatcher's own Stop tracking (idempotent after the driver ended).
    await page.getByRole('button', { name: 'Stop tracking' }).click();
    await expect(page.getByText('Tracking stopped.', { exact: false })).toBeVisible();

    // Driver: Job done ends the job; the review request is the dispatcher's.
    await driver.getByRole('button', { name: 'Job done' }).click();
    await expect(driver).toHaveURL(new RegExp(`/q/${requestId}/done\\?e=\\d+&sig=`));
    await expect(driver.getByTestId('job-done')).toContainText('nothing else to do');
    await expect(driver.getByRole('button', { name: /review request/i })).toHaveCount(0);

    // Dispatcher: the button redirects to WhatsApp on the customer, message ready (not followed: no real WhatsApp here).
    await page.goto(`/q/${requestId}/called?sig=${signLink('called', requestId)}`);
    const send = page.locator('form[action="/api/review-request"]');
    await expect(send.getByRole('button', { name: 'Send review request' })).toBeVisible();
    const form = await send.evaluate((f) => Object.fromEntries(new FormData(f as HTMLFormElement)) as Record<string, string>);
    const redirect = await page.request.post('/api/review-request', { form, headers: { origin: MAIN_URL }, maxRedirects: 0 });
    expect(redirect.status()).toBe(303);
    expect(redirect.headers().location).toMatch(/^https:\/\/wa\.me\/447700900456\?text=Hi/);
    await page.reload();
    await expect(page.getByRole('button', { name: 'Open the review request again' })).toBeVisible();

    await customerCtx.close();
    await driverCtx.close();
  });

  test('a tampered or view-only link cannot drive, and a bad view link shows expired', async ({ page }) => {
    const id = 'AbCdEfGhIjKlMnOpQrStUv';
    await page.goto(`/track/${id}?e=${Date.now() + 60_000}&sig=nope`);
    await expect(page.getByTestId('track-state')).toHaveAttribute('data-state', 'expired');
    await page.goto(`/drive/${id}?e=${Date.now() + 60_000}&sig=nope`);
    await expect(page.getByText("This link isn't valid or has expired.")).toBeVisible();
    await expect(page.getByRole('button', { name: 'Start sharing location' })).toHaveCount(0);
  });
});
