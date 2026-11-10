import { test, expect } from '../fixtures/test';
import { dialog, openChat, runChat, title } from '../helpers/chat';
import { mockCallback, respond429, respond502, respondPaged } from '../helpers/mock';
import { uniquePhone } from '../fixtures/env';

test.describe('failure states', () => {
  test('a 502 shows the call-us failure state and Retry reuses the same idempotency key', async ({ page }) => {
    const log = await mockCallback(page, async (route, l) => (l.n <= 3 ? respond502(route) : respondPaged(route)));
    await openChat(page);
    await runChat(page, uniquePhone());
    await expect(title(page)).toHaveText("We couldn't send it — call us now", { timeout: 15_000 });
    expect(log.n, '1 try + 2 retries on 5xx').toBe(3);
    await expect(dialog(page).getByRole('link', { name: /Call us now/ })).toHaveAttribute('href', 'tel:+442079460123');
    await dialog(page).getByRole('button', { name: 'Retry' }).click();
    await expect(title(page)).toHaveText(/You're in the queue/);
    expect(log.n).toBe(4);
    expect(new Set(log.keys).size, `idempotency keys: ${log.keys}`).toBe(1);
  });

  test('network aborts are attempted three times, then the failure state shows', async ({ page }) => {
    const log = await mockCallback(page, (route) => route.abort('failed'));
    await openChat(page);
    await runChat(page, uniquePhone());
    await expect(title(page)).toHaveText("We couldn't send it — call us now", { timeout: 15_000 });
    expect(log.n).toBe(3);
    await expect(dialog(page).getByText(/signal may have dropped/)).toBeVisible();
  });

  test('a 429 goes straight to call-us with a Retry countdown and does not retry automatically', async ({ page }) => {
    const log = await mockCallback(page, (route) => respond429(route, 45));
    await openChat(page);
    await runChat(page, uniquePhone());
    await expect(title(page)).toHaveText("We couldn't send it — call us now", { timeout: 8_000 });
    await expect(dialog(page).getByText(/try again in \d+ s/)).toBeVisible();
    await expect(dialog(page).getByRole('button', { name: 'Retry' })).toHaveCount(0);
    await expect(dialog(page).getByRole('link', { name: /Call us now/ })).toBeVisible();
    expect(log.n).toBe(1);
  });

  test('Retry after a network failure sends the same idempotency key', async ({ page }) => {
    const log = await mockCallback(page, async (route, l) => (l.n <= 3 ? route.abort('failed') : respondPaged(route)));
    await openChat(page);
    await runChat(page, uniquePhone());
    await expect(title(page)).toHaveText("We couldn't send it — call us now", { timeout: 15_000 });
    await dialog(page).getByRole('button', { name: 'Retry' }).click();
    await expect(title(page)).toHaveText(/You're in the queue/);
    expect(new Set(log.keys).size).toBe(1);
  });
});
