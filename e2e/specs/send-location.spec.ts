// PR-C: move the pin (drag / tap / keys) with the adjusted flag reaching dispatch, the sheet still
// scrolling and closing around the map, and the private /send-location page. Phone-first (390x844).
import { test, expect } from '../fixtures/test';
import type { Page } from '@playwright/test';
import { answerSafe, denyGeo, dialog, grantGeo, mockPlace, openChat, pickProblem, slowGeo, stubTiles, submitPhone } from '../helpers/chat';
import { stub } from '../helpers/server';
import { uniquePhone } from '../fixtures/env';

test.use({ viewport: { width: 390, height: 844 }, hasTouch: true });

const FIX = { lat: 51.55912, lng: 0.07114, accuracy: 20 };
const IG1 = { postcode: 'IG1 4DR', area: 'Redbridge' };
const SHOTS = process.env.E2E_SHOTS_DIR;
const shot = async (page: Page, name: string) => {
  if (SHOTS) await page.screenshot({ path: `${SHOTS}/${name}.png` });
};
const emailText = async () => (await stub.deliveries()).deliveries.find((d) => d.channel === 'email')?.body.text as string | undefined;
const coordHrefs = (page: Page) =>
  page.locator('a[href]').evaluateAll((as) => as.map((a) => a.getAttribute('href') ?? '').filter((h) => /\d+\.\d{4,}/.test(h)));

async function toCard(page: Page) {
  await openChat(page);
  await answerSafe(page);
  await dialog(page).getByRole('button', { name: 'Use my current location' }).click();
  await expect(dialog(page).getByText('Got it. What happened to the tyre?')).toBeVisible();
  const map = dialog(page).locator('.qh-loc-card .etl-minimap.is-live');
  await expect(map).toBeVisible();
  return map;
}

test.describe('move the pin (chat)', () => {
  test.beforeEach(async ({ page, context }) => {
    await grantGeo(context, FIX);
    await mockPlace(page, IG1);
    await stubTiles(page);
  });

  test('dragging the map moves the pin; dispatch is told "Pin moved by customer"', async ({ page }) => {
    const map = await toCard(page);
    const b = (await map.boundingBox())!;
    const cx = b.x + b.width / 2;
    const cy = b.y + b.height / 2;
    await page.mouse.move(cx, cy);
    await page.mouse.down();
    await page.mouse.move(cx - 30, cy - 20, { steps: 5 });
    await page.mouse.move(cx - 60, cy - 40, { steps: 5 });
    await page.mouse.up();
    await expect(dialog(page).getByText('Pin moved', { exact: true })).toBeVisible();
    await expect(dialog(page).getByText('Accurate to about 20 m')).toHaveCount(0);
    await shot(page, '06-pin-moved');
    await pickProblem(page, 'Blowout');
    await submitPhone(page, uniquePhone());
    await expect(dialog(page).getByRole('heading', { name: /Message sent|Request sent/ })).toBeVisible({ timeout: 15_000 });
    await expect.poll(emailText).toContain('Pin moved by customer');
    const m = /maps\.google\.com\/\?q=(-?\d+\.\d+),(-?\d+\.\d+)/.exec((await emailText())!);
    // Dragging the map up-left moves the pin down-right (south-east), ~90 m at zoom 16.
    expect(Number(m![1])).toBeLessThan(FIX.lat);
    expect(Number(m![2])).toBeGreaterThan(FIX.lng);
    expect(Number(m![1])).toBeGreaterThan(FIX.lat - 0.005);
  });

  test('tap on the map recentres the pin; arrow keys move it too', async ({ page }) => {
    const map = await toCard(page);
    const b = (await map.boundingBox())!;
    await page.touchscreen.tap(b.x + b.width / 2 + 50, b.y + b.height / 2);
    await expect(dialog(page).getByText('Pin moved', { exact: true })).toBeVisible();
    await map.focus();
    await page.keyboard.press('ArrowUp');
    await expect(dialog(page).getByText('Near IG1 4DR · Redbridge')).toBeVisible();
    expect(await coordHrefs(page)).toEqual([]);
  });

  test('touch-action:none on the map only; the thread still scrolls and the sheet still closes', async ({ page }) => {
    const map = await toCard(page);
    expect(await map.evaluate((e) => getComputedStyle(e).touchAction)).toBe('none');
    const body = dialog(page).locator('.qh-body');
    expect(await body.evaluate((e) => getComputedStyle(e).touchAction)).not.toBe('none');
    // A gesture inside the map, then the thread scrolls from outside it.
    const b = (await map.boundingBox())!;
    await page.mouse.move(b.x + 40, b.y + 40);
    await page.mouse.down();
    await page.mouse.move(b.x + 80, b.y + 60, { steps: 4 });
    await page.mouse.up();
    await body.evaluate((e) => e.scrollTo({ top: 0 }));
    const bubble = dialog(page).getByText("Good. Where's the car?");
    await bubble.scrollIntoViewIfNeeded();
    const bb = (await bubble.boundingBox())!;
    await page.mouse.move(bb.x + 10, bb.y + 10);
    await page.mouse.wheel(0, 400);
    await expect.poll(() => body.evaluate((e) => e.scrollTop)).toBeGreaterThan(0);
    await dialog(page).getByRole('button', { name: 'Close chat' }).click();
    await expect(page.locator('dialog.qh[open]')).toHaveCount(0);
  });
});

test.describe('/send-location (private)', () => {
  test('noindex, no GA, linked from the footer; share + safe + mobile goes to dispatch', async ({ page, context }) => {
    const google: string[] = [];
    const pageErrors: Error[] = [];
    page.on('pageerror', (error) => pageErrors.push(error));
    await grantGeo(context, FIX);
    await mockPlace(page, IG1);
    await stubTiles(page);

    await page.goto('/');
    await expect(page.locator('footer a[href="/send-location"]')).toHaveText('Send us your location');

    await page.evaluate(() => localStorage.setItem('etl-measurement-consent-v1', 'accepted'));
    page.on('request', (r) => /google-analytics\.com|googletagmanager\.com|googleadservices\.com|doubleclick\.net/.test(r.url()) && google.push(r.url()));
    const res = await page.goto('/send-location');
    expect(res!.headers()['x-robots-tag']).toContain('noindex');
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', /noindex/);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Send your location to the team');

    await page.getByRole('button', { name: 'Use my current location' }).click();
    await expect(page.getByText('Near IG1 4DR · Redbridge')).toBeVisible();
    await expect(page.getByText('Accurate to about 20 m')).toBeVisible();
    await page.getByRole('radio', { name: 'Yes', exact: true }).check();
    await page.getByLabel(/Your UK mobile number/).fill(uniquePhone());
    await shot(page, '07-send-location');
    expect(await coordHrefs(page)).toEqual([]);
    await page.getByRole('button', { name: 'Send my location to the team' }).click();
    await expect(page.getByText('Sent. The team has your location.')).toBeVisible({ timeout: 15_000 });
    await shot(page, '08-send-location-sent');

    const text = await emailText();
    expect(text).toContain('maps.google.com/?q=51.55912,0.07114 (±20 m');
    expect(text).toContain('Page: /send-location');
    expect(text).toContain('Safe location: Yes');
    expect(google).toEqual([]);
    expect(pageErrors).toEqual([]);
  });

  test('validates the mobile before sending; typed location works without GPS', async ({ page }) => {
    let posts = 0;
    page.on('request', (r) => r.method() === 'POST' && r.url().includes('/api/callback') && posts++);
    await page.goto('/send-location');
    await page.getByRole('button', { name: 'Send my location to the team' }).click();
    await expect(page.getByText('Tap Use my current location, or type a road or postcode')).toBeVisible();
    await expect(page.getByText('Tell us if you are somewhere safe')).toBeVisible();
    await page.getByLabel(/Or type a road or postcode/).fill('A406 Brent Cross');
    await page.getByRole('radio', { name: 'No', exact: true }).check();
    await expect(page.getByRole('link', { name: 'call 999' })).toHaveAttribute('href', 'tel:999');
    await page.getByLabel(/Your UK mobile number/).fill('02079460123');
    await page.getByRole('button', { name: 'Send my location to the team' }).click();
    await expect(page.getByText(/UK mobile number, like/)).toBeVisible();
    expect(posts).toBe(0);
    await page.getByLabel(/Your UK mobile number/).fill(uniquePhone());
    await page.getByLabel(/Or type a road or postcode/).fill('https://example.com');
    await page.getByRole('button', { name: 'Send my location to the team' }).click();
    await expect(page.getByText('Enter the road, junction or postcode without a link')).toBeVisible();
    expect(posts).toBe(0);
    await page.getByLabel(/Or type a road or postcode/).fill('A406 Brent Cross');
    await page.getByRole('button', { name: 'Send my location to the team' }).click();
    await expect(page.getByText('Sent. The team has your location.')).toBeVisible({ timeout: 15_000 });
    expect(posts).toBe(1);
    const text = await emailText();
    expect(text).toContain('Location: A406 Brent Cross');
    expect(text).toContain('Safe location: No');
  });

  test('reuses the request ID only when retrying the same location', async ({ page }) => {
    const ids: string[] = [];
    await page.route('**/api/callback', async (route) => {
      ids.push(route.request().postDataJSON().idempotencyKey);
      await route.fulfill({ status: 409, json: { ok: false, retryable: true } });
    });
    await page.goto('/send-location');
    const location = page.getByLabel(/Or type a road or postcode/);
    const send = page.getByRole('button', { name: 'Send my location to the team' });
    await location.fill('N3 1AB');
    await page.getByRole('radio', { name: 'Yes', exact: true }).check();
    await page.getByLabel(/Your UK mobile number/).fill(uniquePhone());
    await send.click();
    await expect(page.getByText('We may not have received it.')).toBeVisible();
    await send.click();
    await expect.poll(() => ids.length).toBe(2);
    await expect(page.getByText('We may not have received it.')).toBeVisible();
    await location.fill('N3 1AA');
    await send.click();
    await expect.poll(() => ids.length).toBe(3);
    expect(ids[0]).toBe(ids[1]);
    expect(ids[2]).not.toBe(ids[0]);
  });

  test('the honeypot sends nothing to dispatch', async ({ page }) => {
    await page.goto('/send-location');
    await page.getByLabel(/Or type a road or postcode/).fill('N3 1AB');
    await page.getByRole('radio', { name: 'Yes', exact: true }).check();
    await page.getByLabel(/Your UK mobile number/).fill(uniquePhone());
    await page.locator('input[name="website"]').evaluate((e: HTMLInputElement) => (e.value = 'http://spam.example'));
    await page.getByRole('button', { name: 'Send my location to the team' }).click();
    await expect(page.getByText('Sent. The team has your location.')).toBeVisible({ timeout: 15_000 });
    expect((await stub.deliveries()).deliveries).toEqual([]);
  });
});

test('plain form: share location, move on, and dispatch gets the pin; a refusal leaves typing', async ({ page, context }) => {
  await grantGeo(context, FIX);
  await stubTiles(page);
  await mockPlace(page, IG1);
  await page.goto('/call-me-back');
  await page.getByLabel('Yes', { exact: true }).check();
  await page.getByRole('button', { name: 'Use my current location' }).click();
  await expect(page.getByText('Near IG1 4DR')).toBeVisible();
  await expect(page.locator('#location')).toBeHidden();
  expect(await coordHrefs(page)).toEqual([]);
  await shot(page, 'form-location-shared');
  // Change brings the text box back; sharing again works.
  await page.getByRole('button', { name: 'Change' }).click();
  await expect(page.locator('#location')).toBeVisible();
  await page.getByRole('button', { name: 'Use my current location' }).click();
  await expect(page.getByText('Near IG1 4DR')).toBeVisible();
  await page.getByLabel('Puncture or flat').check();
  const phone = page.getByLabel(/UK mobile number/);
  await phone.fill(uniquePhone());
  await phone.press('Enter');
  await expect(page).toHaveURL(/\/call-me-back\/sent\?state=paged/);
  await expect.poll(emailText).toContain('51.55912,0.07114');
});

test('plain form: location refused', async ({ page }) => {
  await denyGeo(page);
  await page.goto('/call-me-back');
  await shot(page, 'form-start');
  await page.getByRole('button', { name: 'Use my current location' }).click();
  await expect(page.getByText(/location is off for this site/)).toBeVisible();
  await expect(page.locator('#location')).toBeFocused();
});

test('typing beats a GPS fix that arrives late: chat, form and Send location page', async ({ page, context }) => {
  await grantGeo(context, FIX);
  await slowGeo(page, 1500);
  const typed = 'A40 Hanger Lane';
  for (const path of ['/call-me-back', '/send-location']) {
    await page.goto(path);
    await page.getByRole('button', { name: 'Use my current location' }).click();
    const box = page.getByPlaceholder(/road|A406/i);
    await box.fill(typed);
    await expect(page.getByRole('button', { name: 'Use my current location' })).toBeEnabled();
    await page.waitForTimeout(2000);
    await expect(box).toHaveValue(typed);
    await expect(page.getByText('Location shared')).toHaveCount(0);
  }
  await openChat(page);
  await answerSafe(page);
  await dialog(page).getByRole('button', { name: 'Use my current location' }).click();
  await dialog(page).getByLabel(/road or postcode/i).fill(typed);
  await page.waitForTimeout(2000);
  await expect(dialog(page).getByLabel(/road or postcode/i)).toHaveValue(typed);
});
