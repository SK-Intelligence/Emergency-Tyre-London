// Shared constants for the e2e run (plan §4 ":3000 webServer.env"). Imported by playwright.config.ts,
// the redis control server and every spec, so tests compute the same signatures as the server.
import { createHmac } from 'node:crypto';

export const MAIN_PORT = 3000;
export const NOREDIS_PORT = 3001;
export const STUB_PORT = 4010;
export const REDIS_REST_PORT = 8079;
export const REDIS_CTRL_PORT = 8078;

export const MAIN_URL = `http://localhost:${MAIN_PORT}`;
export const NOREDIS_URL = `http://localhost:${NOREDIS_PORT}`;
export const STUB_URL = `http://127.0.0.1:${STUB_PORT}`;
export const REDIS_CTRL_URL = `http://127.0.0.1:${REDIS_CTRL_PORT}`;

/** >= 32 bytes (lib/sign.ts MIN_SECRET_BYTES), fixed so tests can sign dispatcher links. */
export const QUEUE_SIGNING_SECRET = 'e2e-fixed-queue-signing-secret-0123456789abcdef';

export const ALLOWED_ORIGINS = `${MAIN_URL},${NOREDIS_URL}`;

/** Complete :3000 env (plan 3c). */
export const mainServerEnv: Record<string, string> = {
  NODE_ENV: 'production',
  CALLBACK_DEV_MODE: '1',
  WHATSAPP_API_BASE: `${STUB_URL}/wa`,
  RESEND_API_BASE: `${STUB_URL}/resend`,
  WHATSAPP_TOKEN: 'test',
  WHATSAPP_PHONE_NUMBER_ID: 'test',
  WHATSAPP_DISPATCH_TO: '447700900000',
  WHATSAPP_TEMPLATE_NAME: 'callback_alert',
  WHATSAPP_REVIEW_TEMPLATE_NAME: 'review_request',
  RESEND_API_KEY: 're_test',
  DISPATCH_EMAIL_TO: 'dispatch@example.test',
  DISPATCH_EMAIL_FROM: 'alerts@example.test',
  UPSTASH_REDIS_REST_URL: `http://127.0.0.1:${REDIS_REST_PORT}`,
  UPSTASH_REDIS_REST_TOKEN: 'test',
  QUEUE_SIGNING_SECRET,
  IP_HASH_SALT: 'e2e-ip-salt',
  CRON_SECRET: 'e2e-cron-secret',
  ALLOWED_ORIGINS,
};

/** :3001: no dev mode, no channels, no Redis. */
export const noRedisServerEnv: Record<string, string> = {
  NODE_ENV: 'production',
  ALLOWED_ORIGINS,
};

export const signLink = (action: 'called' | 'cancel', id: string): string =>
  createHmac('sha256', QUEUE_SIGNING_SECRET).update(`${action}:${id}`).digest('base64url');

/** Distinct valid UK mobile per call (07911 xxxxxx). */
export function uniquePhone(): string {
  const n = String(Math.floor(Math.random() * 1_000_000)).padStart(6, '0');
  return `07911 ${n}`;
}
