import type { Page } from '@playwright/test';
import { dialog } from './chat';

const hhmm = (ms: number) =>
  new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit', hour12: false, timeZone: 'Europe/London' }).format(ms);
export { hhmm };

/** Capture the POST /api/callback response body (server deadline etc.). */
export function captureCallback(page: Page) {
  const out: { body: any } = { body: null };
  page.on('response', async (r) => {
    if (r.request().method() === 'POST' && r.url().endsWith('/api/callback') && r.status() === 200) {
      out.body = await r.json().catch(() => null);
    }
  });
  return out;
}

/**
 * Advance the fake page clock in 1 s steps with a short real pause so in-flight fetches settle
 * (a single big runFor would fire the poll timer once and starve the reschedule that follows the response).
 */
export async function advance(page: Page, totalMs: number, stepMs = 1000) {
  for (let done = 0; done < totalMs; done += stepMs) {
    await page.clock.runFor(Math.min(stepMs, totalMs - done));
    await page.waitForTimeout(25);
  }
}

/**
 * Mock GET /api/queue/{id} (not /self, not /called) with the page's own fake clock as serverNow, so a
 * fast-forwarded client clock and the "server" stay consistent. Returns timestamps (fake ms) of each poll.
 */
export async function mockStatusPolls(page: Page, reply: () => { status?: string; position: number | null } = () => ({ position: 1 })) {
  const hits: number[] = [];
  let fail = false;
  await page.route('**/api/queue/*', async (route) => {
    if (route.request().method() !== 'GET') return route.continue();
    const now = await page.evaluate(() => Date.now());
    hits.push(now);
    if (fail) return route.abort('failed');
    const r = reply();
    return route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({ status: r.status ?? 'open', position: r.position, serverNow: now }),
    });
  });
  return { hits, setFail: (v: boolean) => (fail = v) };
}

export const setVisibility = (page: Page, state: 'hidden' | 'visible') =>
  page.evaluate((s) => {
    Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => s });
    Object.defineProperty(document, 'hidden', { configurable: true, get: () => s === 'hidden' });
    document.dispatchEvent(new Event('visibilitychange'));
  }, state);

export const ring = (page: Page) => dialog(page).locator('.qh-ring');
