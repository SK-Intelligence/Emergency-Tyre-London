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
    await page.getByRole('link', { name: /message our 24\/7 team/i }).first().click();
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
    test(`interactions stay <= 200 ms with ${cpu}x CPU throttle and Slow 4G (chat options, Send to the team, Retry)`, async ({ page }) => {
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
      await expect(title(page)).toHaveText(/Message sent/, { timeout: 30_000 });

      const worst = await maxEvent(page);
      const taps: number[] = await page.evaluate(() => (window as any).__tap);
      test.info().annotations.push({ type: `inp-${cpu}x`, description: `worst Event Timing ${Math.round(worst)} ms; tap->paint ${taps.map(Math.round).join('/')} ms` });
      expect(taps.length, 'tap timings captured').toBeGreaterThanOrEqual(3);
      expect(Math.max(...taps), `tap -> typing dot/answer painted (ms): ${taps.map(Math.round)}`).toBeLessThan(200);
      expect(worst, `worst Event Timing duration ${Math.round(worst)} ms at ${cpu}x`).toBeLessThanOrEqual(200);
    });
  }
});

// Home hero (plan T item 1): phones paint the inline data URI and fetch nothing from hero-van-bg; desktop fetches
// exactly one pre-encoded 1024w file, and that <img> is the LCP element with fetchpriority="high".
test.describe('home hero image requests', () => {
  const HERO = /\/images\/hero-van-bg/;

  test('390x844: no hero-van-bg request', async ({ browser }) => {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true });
    const page = await ctx.newPage();
    const hits: string[] = [];
    page.on('request', (r) => HERO.test(r.url()) && hits.push(r.url()));
    await page.goto('/');
    await page.waitForLoadState('networkidle');
    await expect(page.locator('#hero-h1')).toBeVisible();
    expect(hits, hits.join('\n')).toEqual([]);
    await ctx.close();
  });

  test('1440x900: exactly one hero-van-bg-1024 avif/webp request, and the LCP element is that image with fetchpriority=high', async ({ browser }) => {
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const page = await ctx.newPage();
    await page.addInitScript(() => {
      new PerformanceObserver((l) => {
        const e = l.getEntries().at(-1) as any;
        (window as any).__lcp = e?.element ? { tag: e.element.tagName, fp: e.element.getAttribute('fetchpriority'), url: e.url } : null;
      }).observe({ type: 'largest-contentful-paint', buffered: true });
    });
    const hits: string[] = [];
    page.on('request', (r) => HERO.test(r.url()) && hits.push(r.url()));
    await page.goto('/');
    await page.waitForLoadState('networkidle');
    expect(hits, hits.join('\n')).toHaveLength(1);
    expect(hits[0]).toMatch(/\/images\/hero-van-bg-1024\.(avif|webp)$/);
    const lcp = await page.evaluate(() => (window as any).__lcp);
    expect(lcp, JSON.stringify(lcp)).toMatchObject({ tag: 'IMG', fp: 'high' });
    expect(lcp.url).toMatch(/hero-van-bg-1024\.(avif|webp)$/);
    await ctx.close();
  });
});

test('390x844 @3x: home next/image photos request at most 768w (720w need on 3x)', async ({ browser }) => {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true });
  const page = await ctx.newPage();
  const widths: number[] = [];
  page.on('request', (r) => {
    const u = new URL(r.url());
    if (u.pathname === '/_next/image') widths.push(Number(u.searchParams.get('w')));
  });
  await page.goto('/');
  await page.evaluate(async () => {
    for (let y = 0; y < document.body.scrollHeight; y += 500) {
      window.scrollTo(0, y);
      await new Promise((r) => setTimeout(r, 50));
    }
  });
  await page.waitForLoadState('networkidle');
  expect(widths.length, 'photos requested').toBeGreaterThanOrEqual(8);
  expect(Math.max(...widths), widths.join(',')).toBeLessThanOrEqual(768);
  await ctx.close();
});

test('700x900 @1x (640-767px slot): home next/image photos request at most 320w', async ({ browser }) => {
  const ctx = await browser.newContext({ viewport: { width: 700, height: 900 }, deviceScaleFactor: 1 });
  const page = await ctx.newPage();
  const widths: number[] = [];
  page.on('request', (r) => {
    const u = new URL(r.url());
    if (u.pathname === '/_next/image') widths.push(Number(u.searchParams.get('w')));
  });
  await page.goto('/');
  await page.evaluate(async () => {
    for (let y = 0; y < document.body.scrollHeight; y += 500) {
      window.scrollTo(0, y);
      await new Promise((r) => setTimeout(r, 50));
    }
  });
  await page.waitForLoadState('networkidle');
  expect(widths.length, 'photos requested').toBeGreaterThanOrEqual(8);
  expect(Math.max(...widths), widths.join(',')).toBeLessThanOrEqual(320);
  await ctx.close();
});
