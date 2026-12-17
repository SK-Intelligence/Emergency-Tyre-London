// PR-B: the tyre-size finder (/find-my-tyre-size + the chat disclosure) and the optional size field.
// Phone-first: everything here runs at 390x844 with touch. The size is optional: ignoring it must leave the
// payload, the tap count and the Call link exactly as they were.
import { test, expect } from '../fixtures/test';
import { answerSafe, dialog, openChat, pickProblem, runChat, submitPhone, typeLocation } from '../helpers/chat';
import { mockCallback, respondPaged } from '../helpers/mock';
import { uniquePhone } from '../fixtures/env';
import { mockStatusPolls } from '../helpers/queue';
import { site } from '../../lib/config';

test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 3 });

const BASE_KEYS = ['idempotencyKey', 'location', 'phone', 'problem', 'safe', 'source'];

/** Counts taps (pointer clicks) the customer makes inside the sheet. */
const countTaps = (page: import('@playwright/test').Page) =>
  page.evaluate(() => {
    (window as any).__taps = 0;
    document.addEventListener('click', (e) => (e.target as Element).closest?.('dialog.qh') && (window as any).__taps++, true);
  });

test.describe('chat: optional tyre size', () => {
  test('ignoring the size: same payload keys and the same number of taps as before', async ({ page }) => {
    const log = await mockCallback(page, (route) => respondPaged(route));
    await mockStatusPolls(page);
    await openChat(page);
    await countTaps(page);
    await runChat(page, uniquePhone());
    await expect.poll(() => log.n).toBe(1);
    expect(Object.keys(log.bodies[0]).sort()).toEqual(BASE_KEYS);
    // Safe, Next (location), problem pill, Send: the baseline four taps (typing is not a tap).
    expect(await page.evaluate(() => (window as any).__taps)).toBe(4);
  });

  test('the size field is closed by default and never required', async ({ page }) => {
    await openChat(page);
    await answerSafe(page);
    await typeLocation(page);
    await expect(dialog(page).getByText('Got it. What happened to the tyre?')).toBeVisible();
    const toggle = dialog(page).getByRole('button', { name: /Add tyre size \(optional\)/ });
    await expect(toggle).toBeVisible();
    await expect(toggle).toHaveAttribute('aria-expanded', 'false');
    await expect(dialog(page).getByLabel(/Tyre size \(optional\)/)).toHaveCount(0);
    // Opening it and leaving it empty still moves straight on with one tap.
    await toggle.click();
    await expect(dialog(page).getByLabel(/Tyre size \(optional\)/)).toBeVisible();
    await expect(dialog(page).getByLabel(/Tyre size \(optional\)/)).toBeFocused();
    await expect(dialog(page).getByLabel(/Tyre size \(optional\)/)).toHaveAttribute('maxlength', '20');
    await pickProblem(page);
    await expect(dialog(page).getByText(/Last thing: your mobile number/)).toBeVisible();
    await expect(dialog(page).locator('.qh-bubble--user').last()).toHaveText('Flat or slow puncture');
  });

  test('a typed size is normalised and sent with the call-back', async ({ page }) => {
    const log = await mockCallback(page, (route) => respondPaged(route));
    await mockStatusPolls(page);
    await openChat(page);
    await answerSafe(page);
    await typeLocation(page);
    await dialog(page).getByRole('button', { name: /Add tyre size/ }).click();
    const field = dialog(page).getByLabel(/Tyre size \(optional\)/);
    await field.fill('215/65r16c');
    await expect(dialog(page).getByText('Reads as 215/65 R16C')).toBeVisible();
    await pickProblem(page);
    await expect(dialog(page).locator('.qh-bubble--user').last()).toHaveText('Flat or slow puncture · 215/65 R16C');
    await submitPhone(page, uniquePhone());
    await expect.poll(() => log.n).toBe(1);
    expect(log.bodies[0].tyreSize).toBe('215/65 R16C');
    expect(log.bodies[0]).not.toHaveProperty('tyreSizeRaw');
  });

  test('anything else short is passed on as typed (tyreSizeRaw), never rejected', async ({ page }) => {
    const log = await mockCallback(page, (route) => respondPaged(route));
    await mockStatusPolls(page);
    await openChat(page);
    await answerSafe(page);
    await typeLocation(page);
    await dialog(page).getByRole('button', { name: /Add tyre size/ }).click();
    await dialog(page).getByLabel(/Tyre size \(optional\)/).fill('16 inch alloys');
    await expect(dialog(page).getByText("We'll pass it on as you typed it")).toBeVisible();
    await pickProblem(page, 'Blowout');
    await submitPhone(page, uniquePhone());
    await expect.poll(() => log.n).toBe(1);
    expect(log.bodies[0].tyreSizeRaw).toBe('16 inch alloys');
    expect(log.bodies[0]).not.toHaveProperty('tyreSize');
  });

  test('"Where do I find it?" opens and closes the 3 steps; the Call link does not move', async ({ page }) => {
    await openChat(page);
    await answerSafe(page);
    await typeLocation(page);
    const call = dialog(page).locator('.qh-chat-head a[href^="tel:"]');
    const before = await call.boundingBox();
    await dialog(page).getByRole('button', { name: /Add tyre size/ }).click();
    const summary = dialog(page).getByText('Where do I find it?');
    await summary.click();
    const steps = dialog(page).locator('[data-tyre-size-steps="compact"]');
    await expect(steps).toBeVisible();
    await expect(steps.getByRole('heading', { level: 3 })).toHaveText([
      'On the side of the tyre',
      "Can't read it? Driver's door frame or the handbook",
      'Still stuck? Send us a photo',
    ]);
    // Leaving the chat would lose the customer's place: the guide opens in a new tab.
    await expect(steps.getByRole('link', { name: /Full guide to tyre sizes/ })).toHaveAttribute('target', '_blank');
    if (site.whatsappWaMe) {
      await expect(steps.getByRole('link', { name: 'WhatsApp a photo' })).toHaveAttribute('href', `https://wa.me/${site.whatsappWaMe}?text=${encodeURIComponent("Here's my tyre wall:")}`);
    }
    await expect(steps.getByRole('link', { name: /Just call/ })).toHaveAttribute('href', `tel:${site.phone.e164}`);
    expect(await call.boundingBox()).toEqual(before);
    await summary.click();
    await expect(steps).toBeHidden();
    // The pills are still one tap away.
    await pickProblem(page);
    await expect(dialog(page).getByText(/Last thing: your mobile number/)).toBeVisible();
  });
});

test.describe('/find-my-tyre-size', () => {
  test('its own first section: one h1, the 3 steps, a real photo and Call straight after', async ({ page }) => {
    const res = await page.goto('/find-my-tyre-size');
    expect(res?.status()).toBe(200);
    await expect(page.locator('h1')).toHaveCount(1);
    await expect(page.locator('h1')).toHaveText('Find your tyre size');
    const hero = page.locator('section[data-cta="hero"]');
    await expect(hero.locator('[data-tyre-size-steps="page"]')).toBeVisible();
    await expect(hero.getByRole('heading', { level: 2 })).toHaveText([
      'On the side of the tyre',
      "Can't read it? Driver's door frame or the handbook",
      'Still stuck? Send us a photo',
    ]);
    // Not a copy of the guide's sidewall decoder or the home van.
    await expect(page.locator('#guide-svg-title')).toHaveCount(0);
    await expect(page.locator('img[alt*="mobile tyre fitting van"]')).toHaveCount(0);

    const photo = hero.locator('img[src*="sidewall-size-row"]');
    await expect(photo).toHaveAttribute('loading', 'eager');
    await expect(photo).toHaveAttribute('width', '480');
    await expect(photo).toHaveAttribute('height', '300');
    await expect.poll(() => photo.evaluate((i: HTMLImageElement) => i.complete && i.naturalWidth)).toBeGreaterThan(0);
    for (const img of await page.locator('main img').all()) expect(await img.getAttribute('alt')).toBeTruthy();

    await expect(hero.locator('a.call-now')).toBeVisible();
    await expect(hero.getByRole('link', { name: /Full guide to tyre sizes/ })).toHaveAttribute('href', '/tyre-size-guide');
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    expect(overflow).toBeLessThanOrEqual(0);
  });

  test('the guide links to the finder, and its quick disclosure opens with the steps', async ({ page }) => {
    await page.goto('/tyre-size-guide');
    await expect(page.locator('main a[href="/find-my-tyre-size"]').first()).toBeVisible();
    await page.getByText("Can't find the size on your tyre? 3 quick ways").click();
    await expect(page.locator('[data-tyre-size-steps="compact"]')).toBeVisible();
  });

  test('is in the sitemap', async ({ request }) => {
    const xml = await (await request.get('/sitemap.xml')).text();
    expect(xml).toContain(`${site.domain}/find-my-tyre-size</loc>`);
  });
});
