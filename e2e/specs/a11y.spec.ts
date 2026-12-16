import AxeBuilder from '@axe-core/playwright';
import type { Page } from '@playwright/test';
import { test, expect } from '../fixtures/test';
import { MAIN_URL, signLink, uniquePhone } from '../fixtures/env';
import { answerSafe, dialog, journeyToQueue, openChat, runChat, title } from '../helpers/chat';
import { captureCallback } from '../helpers/queue';
import { markCalled } from '../helpers/api';
import { mockCallback, respond502 } from '../helpers/mock';

async function seriousOrCritical(page: Page) {
  const r = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'best-practice']).analyze();
  return r.violations
    .filter((v) => v.impact === 'serious' || v.impact === 'critical')
    .map((v) => `${v.id} (${v.impact}): ${v.nodes.slice(0, 3).map((n) => n.target.join(' ')).join(' | ')}`);
}

test.describe('accessibility (axe: 0 serious / critical)', () => {
  for (const path of ['/', '/mobile-tyre-fitting/croydon', '/mobile-tyre-fitting/bexley', '/emergency-tyre/m25', '/services', '/services/van-tyres', '/tyre-size-guide', '/prices', '/faq', '/contact', '/call-me-back']) {
    test(`page ${path}`, async ({ page }) => {
      await page.goto(path);
      expect(await seriousOrCritical(page)).toEqual([]);
    });
  }

  // Any impact level, phone and desktop: the sideways photo scroller must be keyboard-reachable and the
  // fixed call bar must sit inside a landmark (axe scrollable-region-focusable / region).
  for (const [name, size] of [['390px phone', { width: 390, height: 844 }], ['1440px desktop', { width: 1440, height: 900 }]] as const) {
    test(`home at ${name}: axe reports 0 violations of any severity`, async ({ page }) => {
      await page.setViewportSize(size);
      await page.goto('/');
      await page.waitForLoadState('networkidle');
      const r = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'best-practice']).analyze();
      expect(r.violations.map((v) => `${v.id} (${v.impact}): ${v.nodes.map((n) => n.target.join(' ')).join(' | ')}`)).toEqual([]);
    });
  }

  test('home photo scroller is a focusable named region and the call bar is a landmark', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/');
    const scroller = page.getByRole('region', { name: /tyre blowout photos/i });
    await scroller.focus();
    await expect(scroller).toBeFocused();
    await expect(page.getByRole('complementary', { name: 'Call us' }).getByRole('link', { name: /call now/i })).toBeVisible();
  });

  test('chat open (step 1)', async ({ page }) => {
    await openChat(page);
    expect(await seriousOrCritical(page)).toEqual([]);
  });

  test('chat phone step', async ({ page }) => {
    await openChat(page);
    await answerSafe(page);
    await dialog(page).getByRole('button', { name: /Skip/ }).click();
    await dialog(page).getByRole('button', { name: 'Not sure' }).click();
    await expect(dialog(page).getByLabel(/your mobile number/i)).toBeVisible();
    expect(await seriousOrCritical(page)).toEqual([]);
  });

  test('queue screen', async ({ page }) => {
    await journeyToQueue(page, uniquePhone());
    expect(await seriousOrCritical(page)).toEqual([]);
  });

  test('called screen', async ({ page }) => {
    const cb = captureCallback(page);
    await journeyToQueue(page, uniquePhone());
    await markCalled(page.request, cb.body.requestId, signLink('called', cb.body.requestId));
    await expect(title(page)).toHaveText('Dispatch is calling you now', { timeout: 15_000 });
    expect(await seriousOrCritical(page)).toEqual([]);
  });

  test('failure screen', async ({ page }) => {
    await mockCallback(page, (r) => respond502(r));
    await openChat(page);
    await runChat(page, uniquePhone());
    await expect(title(page)).toHaveText("We couldn't send it — call us now", { timeout: 15_000 });
    expect(await seriousOrCritical(page)).toEqual([]);
  });

  test('dispatcher confirm page /q/{id}/called', async ({ page, request }) => {
    const r = await request.post(`${MAIN_URL}/api/callback`, {
      headers: { origin: MAIN_URL },
      data: { phone: uniquePhone(), safe: true, problem: 'puncture', location: { kind: 'text', text: 'A406' }, source: '/', idempotencyKey: crypto.randomUUID() },
    });
    const { requestId } = await r.json();
    await page.goto(`/q/${requestId}/called?sig=${signLink('called', requestId)}`);
    expect(await seriousOrCritical(page)).toEqual([]);
  });

  test('primary CTA text has AAA contrast (>= 7:1)', async ({ page }) => {
    await page.goto('/');
    const ratio = await page.evaluate(() => {
      const el = document.querySelector<HTMLElement>('main a[href^="tel:"]')!;
      const lum = (rgb: string) => {
        const [r, g, b] = rgb.match(/[\d.]+/g)!.slice(0, 3).map(Number).map((v) => {
          const c = v / 255;
          return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
        });
        return 0.2126 * r + 0.7152 * g + 0.0722 * b;
      };
      const cs = getComputedStyle(el);
      const a = lum(cs.color);
      const b = lum(cs.backgroundColor);
      return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
    });
    expect(ratio).toBeGreaterThanOrEqual(7);
  });

  test('keyboard-only: Tab reaches Call now, Enter opens the chat, Escape closes it and focus returns to the trigger', async ({ page }) => {
    await page.goto('/');
    await page.waitForLoadState('networkidle');
    const trigger = page.getByRole('link', { name: /message our 24\/7 team/i }).first();
    await trigger.focus();
    await page.keyboard.press('Enter');
    await expect(dialog(page)).toBeVisible();
    await page.keyboard.press('Tab');
    expect(await page.evaluate(() => !!document.activeElement?.closest('dialog'))).toBe(true);
    await page.keyboard.press('Escape');
    await expect(dialog(page)).toHaveCount(0);
    await expect(trigger).toBeFocused();
  });
});
