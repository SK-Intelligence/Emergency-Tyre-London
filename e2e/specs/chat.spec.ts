import { test, expect } from '../fixtures/test';
import { answerSafe, countPosts, dialog, journeyToQueue, openChat, pickProblem, runChat, submitPhone, typeLocation } from '../helpers/chat';
import { mockCallback, respondEmailOnly, respondPaged } from '../helpers/mock';
import { uniquePhone } from '../fixtures/env';
import { mockStatusPolls } from '../helpers/queue';
import { CONSENT_KEY } from '../../lib/google-measurement';

test.describe('chat: opening and conversation', () => {
  test('opens in place without changing the path and shows the dispatch header', async ({ page }) => {
    await openChat(page);
    expect(new URL(page.url()).pathname).toBe('/');
    await expect(dialog(page).getByRole('heading', { name: /Dispatch team/ })).toBeVisible();
    await expect(dialog(page).getByText('Online · replies in seconds')).toBeVisible();
    await expect(dialog(page).getByText(/Step 1 of 4/)).toBeVisible();
  });

  test('the sheet chunk is prefetched while idle: no script is fetched on click', async ({ page }) => {
    // Without Google on the page; with it, the chat opens through a reload instead.
    await page.addInitScript((key) => localStorage.setItem(key, 'rejected'), CONSENT_KEY);
    const scripts: string[] = [];
    page.on('request', (r) => r.resourceType() === 'script' && scripts.push(r.url()));
    await page.goto('/');
    await page.waitForLoadState('networkidle');
    await page.waitForTimeout(2500); // idle fallback is 2 s
    const before = scripts.length;
    await page.getByRole('link', { name: /message our 24\/7 team/i }).first().click();
    await expect(dialog(page)).toBeVisible();
    expect(scripts.length, `scripts fetched on click: ${scripts.slice(before).join(', ')}`).toBe(before);
  });

  test('with Google on the page, the tapped button says the chat is opening while the page reloads', async ({ page }) => {
    await page.addInitScript((key) => localStorage.setItem(key, 'accepted'), CONSENT_KEY);
    await page.goto('/');
    await page.waitForLoadState('networkidle');
    // The page cannot be queried while it reloads, so it notes its own button text for the next document.
    await page.evaluate(() => {
      const button = document.querySelector('main a[data-quick-help-variant]')!;
      new MutationObserver(() => sessionStorage.setItem('button-text', button.textContent ?? '')).observe(button, { childList: true, subtree: true, characterData: true });
    });
    await page.route((url) => url.pathname === '/', async (route) => { await new Promise((r) => setTimeout(r, 800)); await route.continue(); });
    await page.locator('main a[data-quick-help-variant]').first().click();
    await expect(dialog(page)).toBeVisible();
    expect(await page.evaluate(() => sessionStorage.getItem('button-text'))).toBe('Opening chat…');
  });

  test('typing dot appears within 600 ms of each answer and the reply follows', async ({ page }) => {
    await openChat(page);
    // timestamp inside the page: click -> typing dot, click -> next bot bubble
    await page.evaluate(() => {
      const w = window as any;
      w.__t = { click: 0, dot: 0, reply: 0 };
      document.addEventListener('click', () => (w.__t = { click: performance.now(), dot: 0, reply: 0 }), true);
      new MutationObserver(() => {
        const d = document.querySelector('dialog.qh[open]');
        if (!d || !w.__t.click) return;
        if (!w.__t.dot && d.querySelector('.qh-typing')) w.__t.dot = performance.now();
        if (w.__t.dot && !w.__t.reply && !d.querySelector('.qh-typing')) w.__t.reply = performance.now();
      }).observe(document.body, { subtree: true, childList: true });
    });
    await answerSafe(page);
    await expect(dialog(page).getByText("Good. Where's the car?")).toBeVisible();
    const t = await page.evaluate(() => (window as any).__t);
    expect(t.dot - t.click, 'typing dot delay').toBeLessThanOrEqual(600);
    expect(t.reply - t.click, 'reply delay').toBeLessThan(900);
  });

  test('no geolocation request is made until Share location is tapped', async ({ page }) => {
    await page.addInitScript(() => {
      (window as any).__geo = 0;
      const g = navigator.geolocation;
      if (g) {
        const orig = g.getCurrentPosition.bind(g);
        g.getCurrentPosition = (...a: Parameters<Geolocation['getCurrentPosition']>) => {
          (window as any).__geo++;
          return orig(...a);
        };
      }
    });
    await openChat(page);
    await answerSafe(page);
    await expect(dialog(page).getByRole('button', { name: 'Find me automatically' })).toBeVisible();
    expect(await page.evaluate(() => (window as any).__geo)).toBe(0);
    await dialog(page).getByRole('button', { name: 'Find me automatically' }).click();
    await expect.poll(() => page.evaluate(() => (window as any).__geo)).toBe(1);
  });

  test('granted location is shared and the chat moves to the problem step', async ({ page, context }) => {
    await context.grantPermissions(['geolocation']);
    await context.setGeolocation({ latitude: 51.5603, longitude: -0.2234, accuracy: 25 });
    const log = await mockCallback(page, (r) => respondPaged(r));
    await openChat(page);
    await answerSafe(page);
    await dialog(page).getByRole('button', { name: 'Find me automatically' }).click();
    await expect(dialog(page).getByText(/Location shared/)).toBeVisible();
    await expect(dialog(page).getByText('Got it. What happened to the tyre?')).toBeVisible();
    await pickProblem(page, 'Blowout');
    await submitPhone(page, uniquePhone());
    await expect(dialog(page).getByRole('heading', { name: /Message sent/ })).toBeVisible();
    expect(log.bodies[0].location).toMatchObject({ kind: 'geo', lat: 51.5603, lng: -0.2234 });
  });

  test('denied location shows a note and the manual field still works', async ({ page, context }) => {
    await context.clearPermissions();
    await page.addInitScript(() => {
      navigator.geolocation.getCurrentPosition = (_ok, err) => err?.({ code: 1, message: 'denied', PERMISSION_DENIED: 1, POSITION_UNAVAILABLE: 2, TIMEOUT: 3 } as GeolocationPositionError);
    });
    await openChat(page);
    await answerSafe(page);
    await dialog(page).getByRole('button', { name: 'Find me automatically' }).click();
    await expect(dialog(page).getByRole('alert').filter({ hasText: /Couldn.t get your location/ })).toBeVisible();
    await typeLocation(page, 'N3 1AB');
    await expect(dialog(page).getByText('Got it. What happened to the tyre?')).toBeVisible();
  });

  test('manual location needs at least 3 characters', async ({ page }) => {
    await openChat(page);
    await answerSafe(page);
    await dialog(page).getByLabel(/road or postcode/i).fill('N');
    await dialog(page).getByRole('button', { name: 'Next', exact: true }).click();
    await expect(dialog(page).getByText('Enter a road name or postcode')).toBeVisible();
  });

  test('"Not safe" shows safety advice, Call now, 999 and a way to continue', async ({ page }) => {
    await openChat(page);
    await dialog(page).getByRole('button', { name: 'Not safe' }).click();
    await expect(dialog(page).getByText(/If you're in danger, call 999/)).toBeVisible();
    await expect(dialog(page).getByRole('link', { name: /Call now/ }).first()).toHaveAttribute('href', 'tel:+447882375227');
    await expect(dialog(page).getByRole('link', { name: /Call 999/ })).toHaveAttribute('href', 'tel:999');
    await dialog(page).getByRole('button', { name: /safe now, continue/ }).click();
    await expect(dialog(page).getByText("Good. Where's the car?")).toBeVisible();
  });

  test('an invalid phone number shows an inline error and sends nothing', async ({ page }) => {
    const posts = countPosts(page);
    await openChat(page);
    await answerSafe(page);
    await expect(dialog(page).getByText("Good. Where's the car?")).toBeVisible();
    await typeLocation(page);
    await pickProblem(page);
    await submitPhone(page, '02079460123'); // landline
    await expect(dialog(page).getByRole('alert').filter({ hasText: /UK mobile number/ })).toBeVisible();
    expect(posts.n).toBe(0);
  });

  test('phone, location and problem fields carry the mobile input attributes and 16px+ text', async ({ page }) => {
    await openChat(page);
    await answerSafe(page);
    const loc = dialog(page).getByLabel(/road or postcode/i);
    await expect(loc).toHaveAttribute('autocomplete', 'street-address');
    await expect(loc).toHaveAttribute('enterkeyhint', 'next');
    expect(await loc.evaluate((e) => parseFloat(getComputedStyle(e).fontSize))).toBeGreaterThanOrEqual(16);
    await typeLocation(page);
    await pickProblem(page);
    const phone = dialog(page).getByLabel(/your mobile number/i);
    await expect(phone).toHaveAttribute('type', 'tel');
    await expect(phone).toHaveAttribute('inputmode', 'tel');
    await expect(phone).toHaveAttribute('autocomplete', 'tel');
    await expect(phone).toHaveAttribute('enterkeyhint', 'send');
    expect(await phone.evaluate((e) => parseFloat(getComputedStyle(e).fontSize))).toBeGreaterThanOrEqual(16);
  });

  test('prefers-reduced-motion skips the typing delay', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await openChat(page);
    await answerSafe(page);
    await expect(dialog(page).getByText("Good. Where's the car?")).toBeVisible({ timeout: 300 });
    await expect(dialog(page).locator('.qh-typing')).toHaveCount(0);
  });
});

test.describe('chat: submit outcomes (browser mocks)', () => {
  test('the sending state is visible immediately while the request is in flight', async ({ page }) => {
    await mockCallback(page, async (route) => {
      await new Promise((r) => setTimeout(r, 1500));
      await respondPaged(route);
    });
    await openChat(page);
    await runChat(page, uniquePhone());
    await expect(dialog(page).locator('#qh-title')).toHaveText('Sending your request…', { timeout: 400 });
    await expect(dialog(page).getByRole('heading', { name: /Message sent/ })).toBeVisible();
  });

  test('a paged 200 shows the countdown ring and a position line', async ({ page }) => {
    await mockCallback(page, (r) => respondPaged(r, { position: 1 }));
    await journeyToQueue(page, uniquePhone());
    await expect(dialog(page).locator('.qh-ring')).toBeVisible();
    await expect(dialog(page).getByText(/\d:\d\d/).first()).toBeVisible();
    await expect(dialog(page).getByText("You're next in the queue")).toBeVisible();
    await expect(dialog(page).getByText(/A dispatcher rings you by \d\d:\d\d/)).toBeVisible();
  });

  test('an email-only 200 shows no ring, no position and no promised time, with Call now primary', async ({ page }) => {
    await mockCallback(page, (r) => respondEmailOnly(r));
    await openChat(page);
    await runChat(page, uniquePhone());
    await expect(dialog(page).getByRole('heading', { name: 'Request sent' })).toBeVisible();
    await expect(dialog(page).locator('.qh-ring')).toHaveCount(0);
    await expect(dialog(page).locator('.qh-position')).toHaveCount(0);
    await expect(dialog(page).getByText(/rings you by \d\d:\d\d/)).toHaveCount(0);
    await expect(dialog(page).getByText('A dispatcher will ring you back')).toBeVisible();
    await expect(dialog(page).locator('.qh-foot a.qh-btn--primary')).toHaveAttribute('href', 'tel:+447882375227');
  });

  test('reload after success restores the queue screen and sends zero new POSTs', async ({ page }) => {
    await mockCallback(page, (r) => respondPaged(r, { position: 1, deadlineInSec: 600 }));
    // The POST is mocked, so the real server has never heard of this requestId: mock the status poll too,
    // otherwise the restored screen correctly closes on the server's "expired" answer.
    await mockStatusPolls(page, () => ({ position: 1 }));
    await journeyToQueue(page, uniquePhone());
    const posts = countPosts(page);
    await page.reload();
    await expect(dialog(page).getByRole('heading', { name: /Message sent/ })).toBeVisible({ timeout: 15_000 });
    expect(posts.n).toBe(0);
  });
});
