// Phone-first contract (plan §2a). Runs once per device project (iphone-13, iphone-15, pixel-7).
// iPhone projects run on Chromium with the iPhone descriptor when WebKit cannot launch (see .omc/artifacts/device-engines.json).
import { mkdirSync } from 'node:fs';
import { test, expect } from '../fixtures/test';
import { signLink, uniquePhone } from '../fixtures/env';
import { answerSafe, dialog, journeyToQueue, openChat, pickProblem, title, typeLocation } from '../helpers/chat';
import { advance, captureCallback } from '../helpers/queue';
import { markCalled } from '../helpers/api';
import { installVisualViewportStub, setKeyboard } from '../helpers/viewport';
import { sweepTargets } from '../helpers/targets';

const SHOTS = '.omc/artifacts/screens';
const hasHScroll = (page: import('@playwright/test').Page) =>
  page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth + 1);

test.beforeAll(() => mkdirSync(SHOTS, { recursive: true }));

test.describe('phone-first contract', () => {
  test('full journey: Call now link -> Can\'t talk -> 4 steps -> queue -> called', async ({ page }, info) => {
    await page.goto('/');
    await page.waitForLoadState('networkidle');
    await expect(page.locator('a[href="tel:+447882375227"]').filter({ visible: true }).first()).toBeVisible();
    const cb = captureCallback(page);
    await journeyToQueue(page, uniquePhone());
    await page.waitForTimeout(700); // let the sheet fade-in settle
    await page.screenshot({ path: `${SHOTS}/device-${info.project.name}-queue.png` });
    await markCalled(page.request, cb.body.requestId, signLink('called', cb.body.requestId));
    await expect(title(page)).toHaveText('Dispatch is calling you now', { timeout: 15_000 });
    await page.waitForTimeout(700); // let the sheet fade-in settle
    await page.screenshot({ path: `${SHOTS}/device-${info.project.name}-called.png` });
  });

  for (const w of [360, 390, 430]) {
    test(`home and chat have no horizontal scroll at ${w}px portrait`, async ({ page }, info) => {
      await page.setViewportSize({ width: w, height: 800 });
      await page.goto('/');
      await page.waitForLoadState('networkidle');
      expect(await hasHScroll(page), 'home hscroll').toBe(false);
      await page.waitForTimeout(700); // let the sheet fade-in settle
    await page.screenshot({ path: `${SHOTS}/device-${info.project.name}-home-${w}.png` });
      await page.getByRole('link', { name: /message our 24\/7 team/i }).first().click();
      await expect(dialog(page)).toBeVisible();
      await page.waitForTimeout(700); // let the sheet fade-in settle
    await page.screenshot({ path: `${SHOTS}/device-${info.project.name}-chat-${w}.png` });
      const box = await dialog(page).boundingBox();
      expect(box!.width).toBeLessThanOrEqual(w + 1);
    });
  }

  test('landscape: home and chat fit with no horizontal scroll and the primary action reachable', async ({ page }, info) => {
    await page.setViewportSize({ width: 844, height: 390 });
    await page.goto('/');
    await page.waitForLoadState('networkidle');
    expect(await hasHScroll(page)).toBe(false);
    await page.waitForTimeout(700); // let the sheet fade-in settle
    await page.screenshot({ path: `${SHOTS}/device-${info.project.name}-landscape-home.png` });
    await page.getByRole('link', { name: /message our 24\/7 team/i }).first().click();
    await expect(dialog(page)).toBeVisible();
    await page.waitForTimeout(700); // let the sheet fade-in settle
    await page.screenshot({ path: `${SHOTS}/device-${info.project.name}-landscape-chat.png` });
    const yes = dialog(page).getByRole('button', { name: "Yes, I'm safe" });
    await yes.scrollIntoViewIfNeeded();
    const b = await yes.boundingBox();
    expect(b!.y + b!.height).toBeLessThanOrEqual(390 + 1);
    expect(b!.y).toBeGreaterThanOrEqual(0);
  });

  test('thumb reach: the home call bar and every chat footer action sit in the lower half', async ({ page }) => {
    const vh = () => page.evaluate(() => window.innerHeight);
    await page.goto('/');
    await page.waitForLoadState('networkidle');
    const bar = await page.locator('.sticky-call a').boundingBox();
    expect(bar!.y, 'sticky Call now bar').toBeGreaterThanOrEqual(0.5 * (await vh()));

    await page.getByRole('link', { name: /message our 24\/7 team/i }).first().click();
    await expect(dialog(page)).toBeVisible();
    const lowerHalf = async (what: string) => {
      const acts = dialog(page).locator('.qh-foot').locator('button, a[href], input').filter({ visible: true });
      const n = await acts.count();
      expect(n, `${what}: footer actions`).toBeGreaterThan(0);
      for (let i = 0; i < n; i++) {
        const b = await acts.nth(i).boundingBox();
        expect(b!.y, `${what}: ${await acts.nth(i).innerText().catch(() => '')}`).toBeGreaterThanOrEqual(0.5 * (await vh()) - 1);
      }
    };
    await lowerHalf('step 1');
    await answerSafe(page);
    await expect(dialog(page).getByText("Good. Where's the car?")).toBeVisible();
    await expect(dialog(page).getByRole('button', { name: 'Find me automatically' })).toBeVisible();
    const share = await dialog(page).getByRole('button', { name: 'Find me automatically' }).boundingBox();
    expect(share!.y, 'Share location').toBeGreaterThanOrEqual(0.5 * (await vh()) - 1);
    await typeLocation(page);
    await expect(dialog(page).getByRole('button', { name: 'Blowout' })).toBeVisible();
    await lowerHalf('step 3');
    await pickProblem(page);
    await expect(dialog(page).getByRole('button', { name: 'Send to the team' })).toBeVisible();
    await lowerHalf('step 4 (Send to the team)');
  });

  test('tap targets are >= 48x48 with >= 8px spacing: home and every chat step', async ({ page }) => {
    await page.goto('/');
    await page.waitForLoadState('networkidle');
    const problems: string[] = [];
    for (const v of await sweepTargets(page)) problems.push(`home: ${v}`);
    await page.getByRole('link', { name: /message our 24\/7 team/i }).first().click();
    await expect(dialog(page).getByText(/Are you somewhere safe/)).toBeVisible();
    for (const v of await sweepTargets(page, 'dialog.qh[open]')) problems.push(`chat 1: ${v}`);
    await answerSafe(page);
    await expect(dialog(page).getByRole('button', { name: 'Find me automatically' })).toBeVisible();
    for (const v of await sweepTargets(page, 'dialog.qh[open]')) problems.push(`chat 2: ${v}`);
    await typeLocation(page);
    await expect(dialog(page).getByRole('button', { name: 'Blowout' })).toBeVisible();
    for (const v of await sweepTargets(page, 'dialog.qh[open]')) problems.push(`chat 3: ${v}`);
    await pickProblem(page);
    await expect(dialog(page).getByRole('button', { name: 'Send to the team' })).toBeVisible();
    for (const v of await sweepTargets(page, 'dialog.qh[open]')) problems.push(`chat 4: ${v}`);
    expect(problems).toEqual([]);
  });

  test('on-screen keyboard (visualViewport stub): --kb-offset follows the formula and Send to the team stays visible and tappable', async ({ page }, info) => {
    await installVisualViewportStub(page);
    await page.goto('/');
    await page.waitForLoadState('networkidle');
    await expect(page.locator('meta[name="viewport"]')).toHaveAttribute('content', /interactive-widget=resizes-content/);
    await page.getByRole('link', { name: /message our 24\/7 team/i }).first().click();
    await answerSafe(page);
    await expect(dialog(page).getByText("Good. Where's the car?")).toBeVisible();
    await typeLocation(page);
    await pickProblem(page);
    const phone = dialog(page).getByLabel(/your mobile number/i);
    await expect(phone).toBeVisible();
    expect(await phone.evaluate((e) => parseFloat(getComputedStyle(e).fontSize))).toBeGreaterThanOrEqual(16);
    await phone.focus();

    const KB = 300;
    await setKeyboard(page, KB);
    const expected = await page.evaluate(() => Math.max(0, window.innerHeight - ((window as any).visualViewport.height + (window as any).visualViewport.offsetTop)));
    expect(expected).toBe(KB);
    await expect.poll(() => dialog(page).evaluate((d) => (d as HTMLElement).style.getPropertyValue('--kb-offset'))).toBe(`${KB}px`);
    await page.waitForTimeout(700); // let the sheet fade-in settle
    await page.screenshot({ path: `${SHOTS}/device-${info.project.name}-keyboard.png` });

    // Visible = inside the visual viewport (above the keyboard) and nothing else is on top of it.
    const res = await page.evaluate(() => {
      const btn = [...document.querySelectorAll('dialog.qh[open] button')].find((b) => /Send to the team/.test(b.textContent ?? '')) as HTMLElement;
      const r = btn.getBoundingClientRect();
      const vv = (window as any).visualViewport;
      const top = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
      return { bottom: r.bottom, visibleBottom: vv.height + vv.offsetTop, top: r.top, onTop: btn.contains(top) };
    });
    expect(res.top).toBeGreaterThanOrEqual(0);
    expect(res.bottom, 'Send to the team must end above the keyboard').toBeLessThanOrEqual(res.visibleBottom + 1);
    expect(res.onTop).toBe(true);

    await setKeyboard(page, 0);
    await expect.poll(() => dialog(page).evaluate((d) => (d as HTMLElement).style.getPropertyValue('--kb-offset'))).toBe('0px');
  });

  test('on-screen keyboard (layout viewport shrinks, Android behaviour): Send to the team stays fully visible', async ({ page }) => {
    await page.goto('/');
    await page.waitForLoadState('networkidle');
    await page.getByRole('link', { name: /message our 24\/7 team/i }).first().click();
    await answerSafe(page);
    await expect(dialog(page).getByText("Good. Where's the car?")).toBeVisible();
    await typeLocation(page);
    await pickProblem(page);
    const phone = dialog(page).getByLabel(/your mobile number/i);
    await phone.focus();
    const h = (await page.viewportSize())!.height;
    await page.setViewportSize({ width: (await page.viewportSize())!.width, height: h - 300 });
    const b = await dialog(page).getByRole('button', { name: 'Send to the team' }).boundingBox();
    expect(b!.y).toBeGreaterThanOrEqual(0);
    expect(b!.y + b!.height).toBeLessThanOrEqual(h - 300 + 1);
    await dialog(page).getByRole('button', { name: 'Send to the team' }).click();
    await expect(dialog(page).getByRole('alert').filter({ hasText: /UK mobile/ })).toBeVisible(); // tappable: it reacted
  });

  test('safe-area insets lift the sticky bar and the sheet footer clear of the home indicator', async ({ page }, info) => {
    await page.goto('/');
    await page.waitForLoadState('networkidle');
    await page.addStyleTag({ content: ':root{--test-safe-b:34px;--test-safe-t:47px}' });
    const bar = page.locator('.sticky-call');
    expect(await bar.evaluate((e) => parseFloat(getComputedStyle(e).paddingBottom))).toBeGreaterThanOrEqual(34);
    const link = await page.locator('.sticky-call a').boundingBox();
    const vh = await page.evaluate(() => window.innerHeight);
    expect(link!.y + link!.height, 'call bar link ends above the home indicator').toBeLessThanOrEqual(vh - 34 + 1);
    expect(await page.locator('.site-header').evaluate((e) => parseFloat(getComputedStyle(e).paddingTop))).toBeGreaterThanOrEqual(47);

    await page.getByRole('link', { name: /message our 24\/7 team/i }).first().click();
    await expect(dialog(page)).toBeVisible();
    await page.addStyleTag({ content: ':root{--test-safe-b:34px;--test-safe-t:47px}' }); // opening the chat reloaded the page
    expect(await dialog(page).locator('.qh-foot').evaluate((e) => parseFloat(getComputedStyle(e).paddingBottom))).toBeGreaterThanOrEqual(34 + 14 - 1);
    const act = await dialog(page).getByRole('button', { name: "Yes, I'm safe" }).boundingBox();
    expect(act!.y + act!.height).toBeLessThanOrEqual(vh - 34 + 1);
    await page.waitForTimeout(700); // let the sheet fade-in settle
    await page.screenshot({ path: `${SHOTS}/device-${info.project.name}-safearea.png` });
  });

  test('200% text zoom: no horizontal scroll and the CTAs are not clipped', async ({ page }, info) => {
    await page.goto('/');
    await page.waitForLoadState('networkidle');
    await page.addStyleTag({ content: 'html{font-size:200% !important}' });
    expect(await hasHScroll(page), 'home').toBe(false);
    const vw = await page.evaluate(() => window.innerWidth);
    for (const el of await page.locator('main a[href^="tel:"], .sticky-call a').all()) {
      if (!(await el.isVisible())) continue;
      const b = await el.boundingBox();
      expect(b!.x).toBeGreaterThanOrEqual(0);
      expect(b!.x + b!.width).toBeLessThanOrEqual(vw + 1);
      const clipped = await el.evaluate((e) => e.scrollWidth > e.clientWidth + 1);
      expect(clipped, 'CTA text clipped').toBe(false);
    }
    await page.waitForTimeout(700); // let the sheet fade-in settle
    await page.screenshot({ path: `${SHOTS}/device-${info.project.name}-zoom200-home.png` });
    await page.getByRole('link', { name: /message our 24\/7 team/i }).first().click();
    await expect(dialog(page)).toBeVisible();
    expect(await hasHScroll(page), 'chat').toBe(false);
    await page.waitForTimeout(700); // let the sheet fade-in settle
    await page.screenshot({ path: `${SHOTS}/device-${info.project.name}-zoom200-chat.png` });
    const act = await dialog(page).getByRole('button', { name: "Yes, I'm safe" }).boundingBox();
    expect(act!.x + act!.width).toBeLessThanOrEqual(vw + 1);
  });

  test('offline during the queue shows Reconnecting, then "Live position unavailable", and recovers when back online', async ({ page, context }, info) => {
    test.setTimeout(120_000);
    await page.clock.install();
    await journeyToQueue(page, uniquePhone());
    await expect(dialog(page).getByText("You're next in the queue")).toBeVisible();

    await context.setOffline(true);
    await advance(page, 12_000);
    await expect(dialog(page).getByText('Reconnecting…')).toBeVisible();
    await expect(dialog(page).getByText("You're next in the queue")).toBeVisible(); // last state stays, never blank
    await page.waitForTimeout(700); // let the sheet fade-in settle
    await page.screenshot({ path: `${SHOTS}/device-${info.project.name}-offline-reconnecting.png` });

    await advance(page, 70_000);
    await expect(dialog(page).getByText('Live position unavailable — call us if urgent')).toBeVisible();
    await expect(dialog(page).getByText("You're next in the queue")).toHaveCount(0);
    await expect(dialog(page).getByRole('link', { name: /Call us now/ })).toBeVisible();
    await page.waitForTimeout(700); // let the sheet fade-in settle
    await page.screenshot({ path: `${SHOTS}/device-${info.project.name}-offline-unavailable.png` });

    await context.setOffline(false);
    await expect(dialog(page).getByText(/in the queue/)).toBeVisible({ timeout: 8000 });
    await expect(dialog(page).getByText('Live position unavailable — call us if urgent')).toHaveCount(0);
  });

  test('no geolocation request is made before the Share location tap', async ({ page }) => {
    await page.addInitScript(() => {
      (window as any).__geo = 0;
      const g = navigator.geolocation;
      if (g) {
        const orig = g.getCurrentPosition.bind(g);
        g.getCurrentPosition = (...a: Parameters<Geolocation['getCurrentPosition']>) => ((window as any).__geo++, orig(...a));
      }
    });
    await openChat(page);
    await answerSafe(page);
    await expect(dialog(page).getByRole('button', { name: 'Find me automatically' })).toBeVisible();
    expect(await page.evaluate(() => (window as any).__geo)).toBe(0);
  });
});
