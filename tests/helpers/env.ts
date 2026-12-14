// Snapshot/restore process.env around tests (all Lane C modules read env lazily at call time).
const ORIGINAL = { ...process.env };

const LANE_C_VARS = [
  'VERCEL_ENV', 'VERCEL_URL', 'VERCEL_BRANCH_URL', 'VERCEL_PROJECT_PRODUCTION_URL', 'ALLOWED_ORIGINS',
  'WHATSAPP_TOKEN', 'WHATSAPP_PHONE_NUMBER_ID', 'WHATSAPP_DISPATCH_TO', 'WHATSAPP_TEMPLATE_NAME',
  'WHATSAPP_TEMPLATE_LANG', 'WHATSAPP_ALERT_TEMPLATE_NAME', 'WHATSAPP_REVIEW_TEMPLATE_NAME', 'WHATSAPP_API_BASE',
  'RESEND_API_KEY', 'DISPATCH_EMAIL_TO', 'DISPATCH_EMAIL_FROM', 'RESEND_API_BASE',
  'UPSTASH_REDIS_REST_URL', 'UPSTASH_REDIS_REST_TOKEN', 'KV_REST_API_URL', 'KV_REST_API_TOKEN',
  'QUEUE_SIGNING_SECRET', 'IP_HASH_SALT', 'CRON_SECRET', 'CALLBACK_DEV_MODE',
];

export function resetEnv(extra: Record<string, string> = {}): void {
  for (const k of Object.keys(process.env)) if (!(k in ORIGINAL)) delete process.env[k];
  for (const [k, v] of Object.entries(ORIGINAL)) process.env[k] = v;
  for (const k of LANE_C_VARS) delete process.env[k];
  Object.assign(process.env, extra);
}

export const TEST_SECRET = 'test-signing-secret-0123456789abcdef0123456789';

/** Channel env pointing at a stub-channels server. */
export function channelEnv(stubUrl: string): Record<string, string> {
  return {
    WHATSAPP_API_BASE: `${stubUrl}/wa`,
    RESEND_API_BASE: `${stubUrl}/resend`,
    WHATSAPP_TOKEN: 'test',
    WHATSAPP_PHONE_NUMBER_ID: 'test',
    WHATSAPP_DISPATCH_TO: '447700900000',
    WHATSAPP_TEMPLATE_NAME: 'callback_request',
    WHATSAPP_ALERT_TEMPLATE_NAME: 'channel_alert',
    RESEND_API_KEY: 're_test',
    DISPATCH_EMAIL_TO: 'dispatch@example.test',
    DISPATCH_EMAIL_FROM: 'alerts@example.test',
    QUEUE_SIGNING_SECRET: TEST_SECRET,
  };
}
