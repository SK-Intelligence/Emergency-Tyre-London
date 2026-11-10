import { randomUUID } from 'node:crypto';
import type { APIRequestContext } from '@playwright/test';
import { MAIN_URL, uniquePhone } from '../fixtures/env';

export type Payload = Partial<{ phone: string; idempotencyKey: string; problem: string; location: unknown }>;

/** POST /api/callback straight at the server (a customer who is not in a browser), with the allowed Origin. */
export function postCallback(request: APIRequestContext, p: Payload = {}) {
  return request.post(`${MAIN_URL}/api/callback`, {
    headers: { origin: MAIN_URL },
    data: {
      phone: p.phone ?? uniquePhone(),
      safe: true,
      problem: p.problem ?? 'puncture',
      location: p.location ?? { kind: 'text', text: 'A406 Brent Cross' },
      source: '/',
      idempotencyKey: p.idempotencyKey ?? randomUUID(),
    },
  });
}

/** Dispatcher confirms "called": the signed form POST behind the confirm page's button. */
export const markCalled = (request: APIRequestContext, id: string, sig: string) =>
  request.post(`${MAIN_URL}/api/queue/${id}/called`, { headers: { origin: MAIN_URL }, form: { sig }, maxRedirects: 0 });
