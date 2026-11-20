// Real :3000 server path (Redis shim + stub channels in paged mode). Only the status polls are mocked where the
// test needs a controllable clock: the client re-bases its clock from every poll's serverNow, so a fast-forwarded
// page clock needs a poll answer on the same fake timeline.
import { test, expect } from '../fixtures/test';
import { journeyToQueue, dialog, title } from '../helpers/chat';
import { advance, captureCallback, hhmm, mockStatusPolls, ring, setVisibility } from '../helpers/queue';
import { uniquePhone } from '../fixtures/env';

test.describe('queue screen (real server)', () => {
  test('a lone request shows "You\'re next", the ring and a server-matching deadline time', async ({ page }) => {
    const cb = captureCallback(page);
    await journeyToQueue(page, uniquePhone());
    await expect(dialog(page).getByText("You're next in line for a callback")).toBeVisible();
    await expect(ring(page)).toBeVisible();
    await expect(dialog(page).locator('.qh-ring__label')).toContainText('until we call you');
    expect(cb.body.mode).toBe('paged');
    await expect(dialog(page).getByText(`A dispatcher rings you by ${hhmm(cb.body.deadline)}`)).toBeVisible();
    await expect(dialog(page).getByText(/will ring 07•••\d{3}/)).toBeVisible();
  });

  test('refresh keeps the queue screen, the same deadline time and sends no new POST', async ({ page }) => {
    const cb = captureCallback(page);
    await journeyToQueue(page, uniquePhone());
    let posts = 0;
    page.on('request', (r) => r.method() === 'POST' && r.url().endsWith('/api/callback') && posts++);
    await page.reload();
    await expect(title(page)).toHaveText(/Callback requested/, { timeout: 15_000 });
    await expect(dialog(page).getByText(`A dispatcher rings you by ${hhmm(cb.body.deadline)}`)).toBeVisible();
    await expect(ring(page)).toBeVisible();
    expect(posts).toBe(0);
  });

  test('countdown ticks down, hits the soft zero state and never goes negative', async ({ page }) => {
    await page.clock.install();
    await mockStatusPolls(page);
    await journeyToQueue(page, uniquePhone());
    const mmss = async () => (await dialog(page).locator('.qh-ring__time').innerText()).trim();
    const first = await mmss();
    expect(first).toMatch(/^[12]:\d\d$/);
    await advance(page, 60_000);
    const later = await mmss();
    const secs = (s: string) => Number(s.split(':')[0]) * 60 + Number(s.split(':')[1]);
    expect(secs(first) - secs(later)).toBeGreaterThanOrEqual(57);
    expect(secs(first) - secs(later)).toBeLessThanOrEqual(62);
    await advance(page, secs(later) * 1000 + 3000);
    await expect(dialog(page).locator('.qh-ring__zero')).toHaveText('Any second now');
    await expect(ring(page)).not.toContainText('-');
    await expect(dialog(page).getByRole('link', { name: /Call us now/ })).toHaveClass(/qh-btn--primary/);
  });

  test('at deadline + 2 minutes the screen escalates to "call us now" with Call now primary', async ({ page }) => {
    await page.clock.install();
    await mockStatusPolls(page);
    await journeyToQueue(page, uniquePhone());
    await advance(page, 118_000, 2000);
    await expect(dialog(page).locator('.qh-ring__zero')).toBeVisible({ timeout: 4000 }).catch(() => undefined);
    await advance(page, 120_000, 2000);
    await expect(title(page)).toHaveText('Sorry, this is taking longer — call us now');
    await expect(dialog(page).locator('.qh-foot a.qh-btn--primary')).toHaveAttribute('href', 'tel:+447882375227');
    await expect(ring(page)).toHaveCount(0);
  });

  test('poll gap is 10 s before the deadline and 30 s after it', async ({ page }) => {
    await page.clock.install();
    const polls = await mockStatusPolls(page);
    await journeyToQueue(page, uniquePhone());
    await advance(page, 200_000);
    const gaps = polls.hits.slice(1).map((t, i) => Math.round((t - polls.hits[i]) / 1000));
    const before = gaps.slice(0, 8);
    expect(before.length).toBeGreaterThanOrEqual(5);
    for (const g of before) expect(g, `gaps ${gaps}`).toBeGreaterThanOrEqual(9);
    for (const g of before) expect(g, `gaps ${gaps}`).toBeLessThanOrEqual(12);
    const after = gaps.filter((g) => g >= 25);
    expect(after.length, `gaps ${gaps}`).toBeGreaterThanOrEqual(1);
    for (const g of after) expect(g).toBeLessThanOrEqual(32);
  });

  test('a hidden tab stops polling and becoming visible polls immediately', async ({ page }) => {
    await page.clock.install();
    const polls = await mockStatusPolls(page);
    await journeyToQueue(page, uniquePhone());
    await advance(page, 12_000);
    await setVisibility(page, 'hidden');
    await page.waitForTimeout(100);
    const frozen = polls.hits.length;
    await advance(page, 45_000);
    expect(polls.hits.length, 'polls while hidden').toBe(frozen);
    await setVisibility(page, 'visible');
    await expect.poll(() => polls.hits.length, { timeout: 3000 }).toBeGreaterThan(frozen);
  });

  test('tapping Call now sends the self-removal beacon and the request leaves the queue', async ({ page }) => {
    const cb = captureCallback(page);
    await journeyToQueue(page, uniquePhone());
    const beacon = page.waitForRequest((r) => /\/api\/queue\/[^/]+\/self$/.test(r.url()) && r.method() === 'POST');
    await dialog(page).getByRole('link', { name: /Call us now/ }).click({ noWaitAfter: true });
    await beacon;
    await expect
      .poll(async () => (await (await page.request.get(`/api/queue/${cb.body.requestId}`)).json()).status)
      .toBe('cancelled');
  });

  test('Cancel my request closes the request', async ({ page }) => {
    await journeyToQueue(page, uniquePhone());
    await dialog(page).getByRole('button', { name: 'Cancel my request' }).click();
    await expect(title(page)).toHaveText(/This request has closed/);
  });

  test('reduced motion removes the ring transition', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await journeyToQueue(page, uniquePhone());
    const d = await dialog(page).locator('.qh-ring__arc').evaluate((e) => getComputedStyle(e).transitionDuration);
    expect(parseFloat(d)).toBeLessThan(0.001);
  });
});
