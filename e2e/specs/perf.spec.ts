// Runs on the pixel-7 project (Chromium). CLS on home; INP-style interaction timing under CDP CPU throttle
// (4x = Lighthouse default, 6x = Moto G Power) plus Slow 4G network emulation.
import type { Page } from '@playwright/test';
import { test, expect } from '../fixtures/test';
import { uniquePhone } from '../fixtures/env';
import { answerSafe, dialog, openChat, pickProblem, submitPhone, title, typeLocation } from '../helpers/chat';
import { mockCallback, respond502, respondPaged } from '../helpers/mock';

async function throttle(page: Page, cpu: number) {
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: cpu });
  // Lighthouse "Slow 4G": 150 ms RTT (x ~1.3 applied by devtools), 1.6 Mbps down, 750 Kbps up
  await cdp.send('Network.enable');
  await cdp.send('Network.emulateNetworkConditions', { offline: false, latency: 150, downloadThroughput: (1.6 * 1024 * 1024) / 8, uploadThroughput: (750 * 1024) / 8 });
  return cdp;
}

/** Collect Event Timing entries (the INP data source) for pointer/click/key interactions. */
const observeEvents = (page: Page) =>
  page.evaluate(() => {
    const w = window as any;
    w.__ev = [];
    new PerformanceObserver((list) => {
      for (const e of list.getEntries() as any[]) {
        if (['pointerup', 'pointerdown', 'click', 'keydown', 'keyup', 'mousedown', 'mouseup'].includes(e.name)) {
          w.__ev.push({ name: e.name, duration: e.duration, interactionId: e.interactionId });
        }
      }
    }).observe({ type: 'event', durationThreshold: 16, buffered: true } as PerformanceObserverInit);
    // tap -> user bubble/typing indicator painted
    w.__tap = [];
    document.addEventListener(
      'click',
      () => {
        const t0 = performance.now();
        const mo = new MutationObserver(() => {
          if (document.querySelector('dialog.qh[open] .qh-typing, dialog.qh[open] .qh-bubble--user:last-of-type')) {
            mo.disconnect();
            requestAnimationFrame(() => w.__tap.push(performance.now() - t0));
          }
        });
        mo.observe(document.body, { subtree: true, childList: true });
        setTimeout(() => mo.disconnect(), 1500);
      },
      true,
    );
  });

const maxEvent = (page: Page) =>
  page.evaluate(() => Math.max(0, ...((window as any).__ev as { duration: number }[]).map((e) => e.duration)));

test.describe('performance (pixel-7, Chromium)', () => {
  test('CLS stays <= 0.1 on home through open and close of the chat', async ({ page }) => {
    await page.addInitScript(() => {
      (window as any).__cls = 0;
      new PerformanceObserver((l) => {
        for (const e of l.getEntries() as any[]) if (!e.hadRecentInput) (window as any).__cls += e.value;
      }).observe({ type: 'layout-shift', buffered: true });
    });
    await page.goto('/');
    await page.waitForLoadState('networkidle');
    await page.getByRole('link', { name: /join the callback queue/i }).first().click();
    await expect(dialog(page)).toBeVisible();
    await answerSafe(page);
    await expect(dialog(page).getByText("Good. Where's the car?")).toBeVisible();
    await page.getByRole('button', { name: 'Close chat' }).click();
    await expect(dialog(page)).toHaveCount(0);
    await page.waitForTimeout(500);
    const cls = await page.evaluate(() => (window as any).__cls as number);
    expect(cls, `CLS ${cls}`).toBeLessThanOrEqual(0.1);
  });

  for (const cpu of [4, 6]) {
    test(`interactions stay <= 200 ms with ${cpu}x CPU throttle and Slow 4G (chat options, Call me, Retry)`, async ({ page }) => {
      test.setTimeout(90_000);
      await mockCallback(page, async (route, log) => (log.n <= 3 ? respond502(route) : respondPaged(route)));
      await openChat(page);
      await observeEvents(page);
      await throttle(page, cpu);

      await answerSafe(page);
      await expect(dialog(page).getByText("Good. Where's the car?")).toBeVisible();
      await typeLocation(page);
      await expect(dialog(page).getByText('Got it. What happened to the tyre?')).toBeVisible();
      await pickProblem(page);
      await expect(dialog(page).getByText(/Last thing/)).toBeVisible();
      await submitPhone(page, uniquePhone());
      await expect(title(page)).toHaveText("We couldn't send it — call us now", { timeout: 30_000 });
      await dialog(page).getByRole('button', { name: 'Retry' }).click();
      await expect(title(page)).toHaveText(/You're in the queue/, { timeout: 30_000 });

      const worst = await maxEvent(page);
      const taps: number[] = await page.evaluate(() => (window as any).__tap);
      test.info().annotations.push({ type: `inp-${cpu}x`, description: `worst Event Timing ${Math.round(worst)} ms; tap->paint ${taps.map(Math.round).join('/')} ms` });
      expect(taps.length, 'tap timings captured').toBeGreaterThanOrEqual(3);
      expect(Math.max(...taps), `tap -> typing dot/answer painted (ms): ${taps.map(Math.round)}`).toBeLessThan(200);
      expect(worst, `worst Event Timing duration ${Math.round(worst)} ms at ${cpu}x`).toBeLessThanOrEqual(200);
    });
  }
});
