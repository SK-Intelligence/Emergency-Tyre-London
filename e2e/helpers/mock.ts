import type { Page, Route } from '@playwright/test';

export type PostLog = { n: number; keys: string[]; bodies: any[] };

/** Mock POST /api/callback for client-behaviour tests (chat/failure). Returns a log of what the browser sent. */
export async function mockCallback(page: Page, handler: (route: Route, log: PostLog) => Promise<void> | void): Promise<PostLog> {
  const log: PostLog = { n: 0, keys: [], bodies: [] };
  await page.route('**/api/callback', async (route) => {
    if (route.request().method() !== 'POST') return route.continue();
    const body = route.request().postDataJSON();
    log.n++;
    log.keys.push(body?.idempotencyKey);
    log.bodies.push(body);
    await handler(route, log);
  });
  return log;
}

const json = (route: Route, status: number, body: unknown, headers: Record<string, string> = {}) =>
  route.fulfill({ status, contentType: 'application/json', headers, body: JSON.stringify(body) });

export const pagedOk = (over: Partial<{ requestId: string; deadlineInSec: number; position: number | null }> = {}) => {
  const now = Date.now();
  return {
    ok: true,
    requestId: over.requestId ?? 'mockreq00000000000000a',
    mode: 'paged',
    deadline: now + (over.deadlineInSec ?? 120) * 1000,
    serverNow: now,
    queue: over.position === null ? null : { position: over.position ?? 1 },
  };
};
export const respondPaged = (route: Route, over?: Parameters<typeof pagedOk>[0]) => json(route, 200, pagedOk(over));
export const respondEmailOnly = (route: Route) =>
  json(route, 200, { ok: true, requestId: 'mockemail0000000000000a', mode: 'email_only', deadline: null, serverNow: Date.now(), queue: null });
export const respond502 = (route: Route) =>
  json(route, 502, { ok: false, requestId: 'x', mode: 'failed', deadline: null, serverNow: Date.now(), queue: null });
export const respond429 = (route: Route, retryAfter = 600) => json(route, 429, { ok: false, error: 'rate_limited' }, { 'retry-after': String(retryAfter) });
