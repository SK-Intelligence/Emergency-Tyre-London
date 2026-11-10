// Control helpers for the Redis shim (:8078) and the stub channels (:4010).
import { REDIS_CTRL_URL, STUB_URL } from '../fixtures/env';

async function post(url: string, body?: unknown) {
  const r = await fetch(url, { method: 'POST', body: body === undefined ? undefined : JSON.stringify(body) });
  return r.json() as Promise<any>;
}

export const redis = {
  flush: () => post(`${REDIS_CTRL_URL}/flush`),
  down: () => post(`${REDIS_CTRL_URL}/down`),
  up: () => post(`${REDIS_CTRL_URL}/up`),
  cmd: async (...args: string[]) => (await post(`${REDIS_CTRL_URL}/cmd`, args)).result,
};

export type StubMode = 'paged' | 'email_only' | 'fail' | 'slow' | 'wa_auth';
export const stub = {
  reset: () => post(`${STUB_URL}/__reset`),
  mode: (mode: StubMode, slowMs?: number) => post(`${STUB_URL}/__mode`, { mode, slowMs }),
  deliveries: async () =>
    (await (await fetch(`${STUB_URL}/__deliveries`)).json()) as {
      mode: string;
      deliveries: { channel: 'whatsapp' | 'email'; path: string; body: any; at: number }[];
    },
};
