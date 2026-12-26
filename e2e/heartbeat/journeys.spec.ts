// Monthly heartbeat, browser journeys on the live site at 390x844 (phone first).
// Read-only: the chat is walked to its last step but never sent (guard.ts aborts and fails on any
// POST /api/callback), action beacons are answered locally, and Google tags are stubbed.
import { test, expect, BUSINESS_TEL, SITE } from './guard';
import type { Page } from '@playwright/test';

const dialog = (page: Page) => page.locator('dialog.qh[open]');
const PNG_1PX = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=', 'base64');
// Redbridge, inside the UK bounding box /api/place accepts.
const FIX = { latitude: 51.55912, longitude: 0.07114, accuracy: 20 };

// React attaches its props to an element when it hydrates; until then a click would follow the plain link.
const hydrated = (el: Element) => Object.keys(el).some((k) => k.startsWith('__reactProps'));
const waitHydrated = async (locator: import('@playwright/test').Locator) => {
  await expect(locator).toBeVisible();
  await expect.poll(() => locator.evaluate(hydrated)).toBe(true);
};

async function openChat(page: Page) {
  await page.goto('/');
  const link = page.getByRole('link', { name: /message our 24\/7 team/i }).first();
  await waitHydrated(link);
  await link.click();
  await expect(dialog(page)).toBeVisible();
  await expect(dialog(page).getByText('Are you somewhere safe?')).toBeVisible();
}

test.describe('heartbeat: phone journeys', () => {
  test('the Call button is on screen at 390x844 without scrolling and dials the business', async ({ page }) => {
    await page.goto('/');
    const inView = await page.locator(`a[href="${BUSINESS_TEL}"]`).evaluateAll((links) =>
      links.some((a) => {
        const r = a.getBoundingClientRect();
        const s = getComputedStyle(a);
        return r.width > 0 && r.height > 0 && r.top >= 0 && r.bottom <= window.innerHeight && s.visibility !== 'hidden' && s.display !== 'none';
      }),
    );
    expect(inView, `a visible ${BUSINESS_TEL} link inside the first screen`).toBe(true);
  });

  test('the chat opens and walks safe -> location -> problem -> phone step without sending', async ({ page }) => {
    await openChat(page);
    await dialog(page).getByRole('button', { name: "Yes, I'm safe" }).click();
    await expect(dialog(page).getByText("Good. Where's the car?")).toBeVisible();
    await dialog(page).getByLabel(/road or postcode/i).fill('A406 Brent Cross');
    await dialog(page).getByRole('button', { name: 'Next', exact: true }).click();
    await expect(dialog(page).getByText('Got it. What happened to the tyre?')).toBeVisible();
    await dialog(page).getByRole('button', { name: 'Flat or slow puncture' }).click();
    await expect(dialog(page).getByText(/Last thing: your mobile number/)).toBeVisible();
    await expect(dialog(page).getByLabel(/your mobile number/i)).toBeVisible();
    await expect(dialog(page).getByRole('button', { name: 'Send to the team' })).toBeVisible();
    // Stop here: the send step is exercised by the monthly dispatch self-test, never by the heartbeat.
  });

  test('sharing location shows the location card with the nearest postcode from /api/place', async ({ page, context }) => {
    await context.grantPermissions(['geolocation']);
    await context.setGeolocation(FIX);
    await context.route('https://*.tile.openstreetmap.org/**', (r) => r.fulfill({ status: 200, contentType: 'image/png', body: PNG_1PX }));
    await context.route('https://tile.openstreetmap.org/**', (r) => r.fulfill({ status: 200, contentType: 'image/png', body: PNG_1PX }));
    await openChat(page);
    await dialog(page).getByRole('button', { name: "Yes, I'm safe" }).click();
    const place = page.waitForResponse((r) => r.url().endsWith('/api/place') && r.request().method() === 'POST');
    await dialog(page).getByRole('button', { name: 'Find me automatically' }).click();
    const res = await place;
    expect(res.status()).toBe(200);
    const body = await res.json();
    expect(body.postcode).toMatch(/^[A-Z]{1,2}\d[A-Z\d]? \d[A-Z]{2}$/);
    const card = dialog(page).locator('.qh-loc-card').last();
    await expect(card.getByText('Location shared')).toBeVisible();
    await expect(card.getByText(new RegExp(`Near ${body.postcode}`))).toBeVisible();
    await expect(dialog(page).getByText('Got it. What happened to the tyre?')).toBeVisible();
  });

  test('the tyre-size finder renders its steps and links back to the guide', async ({ page }) => {
    await page.goto('/find-my-tyre-size');
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    await expect(page.locator('[data-tyre-size-steps="page"]')).toBeVisible();
    await expect(page.locator('main a[href="/tyre-size-guide"]').first()).toBeVisible();
    const broken = await page.locator('main img').evaluateAll((imgs) =>
      (imgs as HTMLImageElement[]).filter((i) => i.loading !== 'lazy' && i.complete && i.naturalWidth === 0).map((i) => i.src),
    );
    expect(broken).toEqual([]);
  });

  test('the tyre size guide opens its quick "find the size" disclosure', async ({ page }) => {
    await page.goto('/tyre-size-guide');
    await expect(page.locator('main a[href="/find-my-tyre-size"]').first()).toBeVisible();
    await page.getByText("Can't find the size on your tyre? 3 quick ways").click();
    await expect(page.locator('[data-tyre-size-steps="compact"]')).toBeVisible();
  });
});

test.describe('heartbeat: consent', () => {
  test.skip(!SITE.analytics.enabled, 'Google measurement is switched off in lib/config.ts');

  test('question switched off: no notice, the Google tag loads (stubbed), and Cookie preferences turns it off', async ({ page, guard }) => {
    test.skip(SITE.analytics.askConsent, 'The cookie question is on: the two checks below cover it');
    await page.goto('/');
    const preferences = page.getByRole('button', { name: 'Cookie preferences', exact: true });
    await waitHydrated(preferences);
    await expect(page.locator('#measurement-banner')).toHaveCount(0);
    await expect.poll(() => guard.googleRequests.some((u) => u.includes('/gtag/js?id='))).toBe(true);
    await preferences.click();
    await page.getByRole('button', { name: 'Reject cookies', exact: true }).click();
    await expect(page).toHaveURL(/#measurement-opt-out$/);
    guard.googleRequests.length = 0;
    await page.goto('/prices');
    await waitHydrated(preferences);
    expect(guard.googleRequests, 'Google requested after turning it off').toEqual([]);
  });

  test('Google tags do not load before a choice, and Reject keeps them off', async ({ page, guard }) => {
    test.skip(!SITE.analytics.askConsent, 'The cookie question is switched off in lib/config.ts');
    await page.goto('/');
    const banner = page.getByRole('region', { name: 'Measurement preferences' });
    await waitHydrated(banner.getByRole('button', { name: 'Accept cookies (recommended)', exact: true }));
    expect(guard.googleRequests, 'Google requested before consent').toEqual([]);
    await banner.getByRole('button', { name: 'Reject cookies', exact: true }).click();
    await expect(banner.getByRole('button', { name: 'Cookie preferences' })).toBeVisible();
    await page.reload();
    // The stored choice is read on the client, so this button only appears once the banner has hydrated.
    await waitHydrated(page.getByRole('region', { name: 'Measurement preferences' }).getByRole('button', { name: 'Cookie preferences' }));
    expect(guard.googleRequests, 'Google requested after Reject').toEqual([]);
    expect(await page.evaluate(() => localStorage.length > 0)).toBe(true);
  });

  test('Accept loads the Google tag (stubbed here, so no visit is recorded)', async ({ page, guard }) => {
    test.skip(!SITE.analytics.askConsent, 'The cookie question is switched off in lib/config.ts');
    await page.goto('/');
    const accept = page.getByRole('button', { name: 'Accept cookies (recommended)', exact: true });
    await waitHydrated(accept);
    expect(guard.googleRequests).toEqual([]);
    await accept.click();
    await expect.poll(() => guard.googleRequests.some((u) => u.includes('/gtag/js?id='))).toBe(true);
  });
});
