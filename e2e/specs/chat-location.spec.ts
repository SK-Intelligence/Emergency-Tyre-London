// Location step: pin card, nearest postcode, accuracy wording, failures, Change, WhatsApp seam.
// Phone-first (390x844). /api/place is always mocked and OSM tiles are served locally.
import { test, expect } from '../fixtures/test';
import {
  answerSafe,
  countTaps,
  denyGeo,
  dialog,
  failGeo,
  grantGeo,
  mockPlace,
  openChat,
  pickProblem,
  spyNavigate,
  stubTiles,
  submitPhone,
  typeLocation,
} from '../helpers/chat';
import { mockCallback, respondPaged } from '../helpers/mock';
import { uniquePhone } from '../fixtures/env';

test.use({ viewport: { width: 390, height: 844 } });

const FIX = { lat: 51.55912, lng: 0.07114, accuracy: 20 };
const IG1 = { postcode: 'IG1 4DR', area: 'Redbridge' };
const SHOTS = process.env.E2E_SHOTS_DIR;
const shot = async (page: import('@playwright/test').Page, name: string) => {
  if (SHOTS) await page.screenshot({ path: `${SHOTS}/${name}.png` });
};

const card = (page: import('@playwright/test').Page) => dialog(page).locator('.qh-loc-card').last();
const share = (page: import('@playwright/test').Page) => dialog(page).getByRole('button', { name: 'Find me automatically' }).click();

test.describe('chat location: pin card', () => {
  test('success: map, pin, attribution, postcode hint, accuracy; auto-advances; payload carries the fix', async ({ page, context }) => {
    await grantGeo(context, FIX);
    await mockPlace(page, IG1);
    const referers = await stubTiles(page);
    const log = await mockCallback(page, (r) => respondPaged(r));
    await openChat(page);
    await answerSafe(page);
    await share(page);
    await expect(card(page).getByText('Location shared')).toBeVisible();
    await expect(card(page).getByText('Near IG1 4DR · Redbridge')).toBeVisible();
    await expect(card(page).getByText('Accurate to about 20 m')).toBeVisible();
    await expect(card(page).locator('.etl-minimap__pin')).toBeVisible();
    await expect(card(page).getByRole('link', { name: '© OpenStreetMap' })).toBeVisible();
    await expect(dialog(page).getByText('Got it. What happened to the tyre?')).toBeVisible();
    await expect(card(page).locator('.qh-loc-card__rough')).toHaveCount(0);

    // Tiles: referrerpolicy=origin, and the Referer that reaches OSM is the bare origin.
    const imgs = card(page).locator('.etl-minimap img');
    expect(await imgs.count()).toBeGreaterThan(0);
    for (const p of await imgs.evaluateAll((els) => els.map((e) => e.getAttribute('referrerpolicy')))) expect(p).toBe('origin');
    await expect.poll(() => referers.length).toBeGreaterThan(0);
    for (const r of referers) expect(r ?? '').toMatch(/^https?:\/\/[^/]+\/$/);

    // No coordinate in any rendered href.
    const hrefs = await page.locator('a[href]').evaluateAll((as) => as.map((a) => a.getAttribute('href') ?? ''));
    for (const h of hrefs) expect(h).not.toMatch(/\d+\.\d{4,}/);
    await shot(page, '01-card-success');

    await pickProblem(page, 'Blowout');
    await submitPhone(page, uniquePhone());
    await expect(dialog(page).getByRole('heading', { name: /Message sent/ })).toBeVisible();
    expect(log.bodies[0].location).toMatchObject({ kind: 'geo', lat: FIX.lat, lng: FIX.lng, accuracy: 20 });
  });

  test('slow postcode lookup (3.3 s): moves on at ~2.5 s, fills the postcode in late', async ({ page, context }) => {
    await grantGeo(context, FIX);
    await mockPlace(page, IG1, 3300);
    await stubTiles(page);
    await openChat(page);
    await answerSafe(page);
    // Time from the card appearing to the next bot line, measured in the page.
    await page.evaluate(() => {
      const w = window as unknown as { __pin: { card: number; next: number } };
      w.__pin = { card: 0, next: 0 };
      new MutationObserver(() => {
        const d = document.querySelector('dialog.qh[open]');
        if (!w.__pin.card && d?.querySelector('.qh-loc-card')) w.__pin.card = performance.now();
        if (!w.__pin.next && d?.textContent?.includes('What happened to the tyre?')) w.__pin.next = performance.now();
      }).observe(document.body, { subtree: true, childList: true, characterData: true });
    });
    await share(page);
    await expect(card(page).getByText('Finding the nearest postcode…')).toBeVisible();
    await expect(dialog(page).getByText('Got it. What happened to the tyre?')).toBeVisible({ timeout: 4000 });
    const t = await page.evaluate(() => (window as unknown as { __pin: { card: number; next: number } }).__pin);
    expect(t.next - t.card).toBeGreaterThanOrEqual(2400);
    expect(t.next - t.card).toBeLessThan(3100);
    await expect(dialog(page).getByRole('button', { name: 'Blowout' })).toBeVisible();
    await expect(card(page).getByText('Near IG1 4DR · Redbridge')).toBeVisible({ timeout: 4000 });
    await expect(dialog(page).locator('.qh-body')).not.toContainText('within');
  });

  test('a failing lookup shows "Pinned on the map" and the flow still completes', async ({ page, context }) => {
    await grantGeo(context, FIX);
    await mockPlace(page, 500);
    await stubTiles(page);
    const log = await mockCallback(page, (r) => respondPaged(r));
    await openChat(page);
    await answerSafe(page);
    await share(page);
    await expect(card(page).getByText('Pinned on the map')).toBeVisible();
    await pickProblem(page);
    await submitPhone(page, uniquePhone());
    await expect(dialog(page).getByRole('heading', { name: /Message sent/ })).toBeVisible();
    expect(log.bodies[0].location.kind).toBe('geo');
  });

  test('low accuracy (450 m) shows the amber line and still moves on', async ({ page, context }) => {
    await grantGeo(context, { ...FIX, accuracy: 450 });
    await mockPlace(page, IG1);
    await stubTiles(page);
    await openChat(page);
    await answerSafe(page);
    await share(page);
    await expect(card(page).getByText(/location is rough \(about 450 m\)/)).toBeVisible();
    await expect(dialog(page).getByText('Got it. What happened to the tyre?')).toBeVisible();
    await shot(page, '02-card-rough');
  });

  test('offline tiles: the card falls back to the coordinates as text', async ({ page, context }) => {
    await grantGeo(context, FIX);
    await mockPlace(page, IG1);
    await page.route('https://tile.openstreetmap.org/**', (r) => r.abort());
    await openChat(page);
    await answerSafe(page);
    await share(page);
    await expect(card(page).getByText('Pinned at 51.55912, 0.07114')).toBeVisible();
  });

  test('Change reopens the location step and typed text replaces the pin', async ({ page, context }) => {
    await grantGeo(context, FIX);
    await mockPlace(page, IG1);
    await stubTiles(page);
    const log = await mockCallback(page, (r) => respondPaged(r));
    await openChat(page);
    await answerSafe(page);
    await share(page);
    await expect(dialog(page).getByText('Got it. What happened to the tyre?')).toBeVisible();
    await card(page).getByRole('button', { name: 'Change' }).click();
    await expect(dialog(page).getByText(/No problem. Where's the car\?/)).toBeVisible();
    await expect(dialog(page).locator('.qh-loc-card.is-old')).toHaveCount(1);
    await typeLocation(page, 'A406 Brent Cross');
    await pickProblem(page);
    await submitPhone(page, uniquePhone());
    await expect(dialog(page).getByRole('heading', { name: /Message sent/ })).toBeVisible();
    expect(log.bodies[0].location).toEqual({ kind: 'text', text: 'A406 Brent Cross' });
  });

  test('WhatsApp us and Open in Maps go through the navigate seam; no sms: anywhere', async ({ page, context }) => {
    await spyNavigate(page);
    await grantGeo(context, FIX);
    await mockPlace(page, IG1);
    await stubTiles(page);
    await openChat(page);
    await answerSafe(page);
    await share(page);
    await expect(card(page).getByText('Near IG1 4DR · Redbridge')).toBeVisible();
    await card(page).getByRole('button', { name: 'WhatsApp us' }).click();
    await card(page).getByRole('button', { name: 'Open in Maps' }).click();
    const nav = await page.evaluate(() => (window as unknown as { __etlNav: string[] }).__etlNav);
    expect(nav).toHaveLength(2);
    expect(nav[0]).toMatch(/^https:\/\/wa\.me\/447882375227\?text=/);
    expect(decodeURIComponent(nav[0].split('?text=')[1])).toBe(
      'My location for tyre help: https://maps.google.com/?q=51.55912,0.07114 (near IG1 4DR, about 20 m)',
    );
    expect(nav[1]).toBe('https://maps.google.com/?q=51.55912,0.07114');
    expect(await page.locator('a[href^="sms:"]').count()).toBe(0);
  });
});

test.describe('chat location: failures', () => {
  test('denied: the denied copy shows and focus moves to the field', async ({ page }) => {
    await denyGeo(page);
    await openChat(page);
    await answerSafe(page);
    await share(page);
    await expect(dialog(page).getByRole('alert').filter({ hasText: /location is off for this site/ })).toBeVisible();
    await expect(dialog(page).getByLabel(/road or postcode/i)).toBeFocused();
    await shot(page, '03-denied');
  });

  test('the first GPS try fails: one tap still finds them, no error shown', async ({ page, context }) => {
    await page.addInitScript(() => {
      const g = navigator.geolocation;
      const orig = g.getCurrentPosition.bind(g);
      g.getCurrentPosition = (ok, err, o) =>
        o?.enableHighAccuracy ? err?.({ code: 3, message: 'x' } as GeolocationPositionError) : orig(ok, err, o);
    });
    await grantGeo(context, FIX);
    await mockPlace(page, IG1);
    await stubTiles(page);
    await openChat(page);
    await answerSafe(page);
    await share(page);
    await expect(card(page)).toBeVisible();
    await expect(dialog(page).getByRole('button', { name: 'Try again' })).toHaveCount(0);
  });

  test('the smallest phones: nothing on the location step runs off the screen', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 568 });
    await openChat(page);
    await answerSafe(page);
    for (const name of ['Find me automatically', 'Next']) {
      const box = await dialog(page).getByRole('button', { name }).boundingBox();
      expect(box!.x + box!.width, name).toBeLessThanOrEqual(320);
    }
  });

  test('while it searches, screen readers hear it too', async ({ page }) => {
    await page.addInitScript(() => {
      navigator.geolocation.getCurrentPosition = () => undefined;
    });
    await openChat(page);
    await answerSafe(page);
    await share(page);
    await expect(dialog(page).getByRole('status').filter({ hasText: 'Finding you… Tap Allow when your phone asks.' })).toHaveCount(1);
  });

  test('timeout: Try again shows', async ({ page }) => {
    await failGeo(page, 3);
    await openChat(page);
    await answerSafe(page);
    await share(page);
    await expect(dialog(page).getByRole('alert').filter({ hasText: /Try again, or type where you are/ })).toBeVisible();
    await expect(dialog(page).getByRole('button', { name: 'Try again' })).toBeVisible();
  });
});

test.describe('chat location: calls stay first', () => {
  test('geolocation is not requested before the tap, exactly once after', async ({ page, context }) => {
    await page.addInitScript(() => {
      const w = window as unknown as { __geo: number };
      w.__geo = 0;
      const g = navigator.geolocation;
      const orig = g.getCurrentPosition.bind(g);
      g.getCurrentPosition = (...a: Parameters<Geolocation['getCurrentPosition']>) => {
        w.__geo++;
        return orig(...a);
      };
    });
    await grantGeo(context, FIX);
    await mockPlace(page, IG1);
    await stubTiles(page);
    await openChat(page);
    await answerSafe(page);
    await expect(dialog(page).getByRole('button', { name: 'Find me automatically' })).toBeVisible();
    expect(await page.evaluate(() => (window as unknown as { __geo: number }).__geo)).toBe(0);
    await share(page);
    await expect(card(page)).toBeVisible();
    expect(await page.evaluate(() => (window as unknown as { __geo: number }).__geo)).toBe(1);
  });

  // Today's typed-location path: Yes I'm safe, Next, problem, Send to the team.
  const BASELINE_TAPS = 4;
  const taps = (page: import('@playwright/test').Page) => page.evaluate(() => (window as unknown as { __taps: number }).__taps);
  const callBox = (page: import('@playwright/test').Page) => dialog(page).getByRole('link', { name: /Call now/ }).first().boundingBox();

  test('baseline: the typed-location path takes BASELINE_TAPS taps', async ({ page }) => {
    await countTaps(page);
    await mockCallback(page, (r) => respondPaged(r));
    await openChat(page);
    const t0 = await taps(page);
    await answerSafe(page);
    await typeLocation(page);
    await pickProblem(page);
    await submitPhone(page, uniquePhone());
    await expect(dialog(page).getByRole('heading', { name: /Message sent/ })).toBeVisible();
    expect((await taps(page)) - t0).toBe(BASELINE_TAPS);
  });

  test('shared location: the Call button does not move and taps-to-submit equal the baseline', async ({ page, context }) => {
    await countTaps(page);
    await grantGeo(context, FIX);
    await mockPlace(page, IG1);
    await stubTiles(page);
    await mockCallback(page, (r) => respondPaged(r));
    await openChat(page);
    const t0 = await taps(page);
    await answerSafe(page);
    await expect(dialog(page).getByText("Good. Where's the car?")).toBeVisible();
    await page.waitForTimeout(300); // sheet open animation settles
    const before = await callBox(page);
    await share(page);
    await expect(card(page).getByText('Near IG1 4DR · Redbridge')).toBeVisible();
    expect(await callBox(page)).toEqual(before);
    await shot(page, '04-call-button');
    await pickProblem(page);
    await submitPhone(page, uniquePhone());
    await expect(dialog(page).getByRole('heading', { name: /Message sent/ })).toBeVisible();
    expect((await taps(page)) - t0).toBe(BASELINE_TAPS);
  });
});
