// WhatsApp Cloud API (Meta) via plain fetch (plan D3). Templates must be approved as below.
import { site, vercelEnv } from '../config';
import { errName, log } from '../log';
import { actionSuffix } from '../sign';
import {
  type CallbackAlert,
  PROBLEM_LABEL,
  formatReceived,
  locationText,
  positionText,
  safeText,
  sourceText,
  tyreSizeText,
} from './alert';

export const GRAPH_VERSION = 'v23.0';
const DEFAULT_BASE = 'https://graph.facebook.com';

/** Ready-to-submit template text (plan D3). The body never ends on a variable. */
export const CALLBACK_TEMPLATE_BODY = [
  '🚨 Callback request — {{1}}',
  'Safe location: {{2}}',
  'Call: {{3}}',
  'Location: {{4}}',
  'Received: {{5}}',
  'Page: {{6}}',
  'Queue position: {{7}}',
  'Please call the customer now and tap Mark as called.',
].join('\n');
export const CALLBACK_TEMPLATE_BUTTONS = [
  { text: 'Mark as called', url: `${site.templateBaseUrl}/api/queue/{{1}}` },
  { text: 'No answer / cancel', url: `${site.templateBaseUrl}/api/queue/{{1}}` },
] as const;
export const ALERT_TEMPLATE_BODY = [
  '⚠️ Emergency Tyre London alert: {{1}} failed its daily self-test at {{2}}.',
  'Leads still arrive on the working channel. Please check the setup today.',
].join('\n');

/**
 * review_request (customer, job done): no body variables, one static URL button
 * "Leave a review" -> REVIEW_LINK. Submitted as-is, so the payload sends no parameters at all.
 */
export const REVIEW_TEMPLATE_BODY =
  'Thanks for choosing 247 Emergency Tyres today. If you have a minute, an honest Google review would really help us.';
/** Static review link (redirects to the Google review form via next.config.ts /review). */
export const REVIEW_LINK = 'https://emergencytyrelondon.co.uk/review';
export const REVIEW_TEMPLATE_BUTTONS = [{ text: 'Leave a review', url: REVIEW_LINK }] as const;

/**
 * suppressed = not attempted because the global paging circuit breaker is open.
 * unknown = no clear answer (timeout, network error, 5xx, odd 200), so it may have been delivered; only
 * sendReviewWhatsApp returns it (fanOut reports it as failed).
 */
export type WaOutcome = 'accepted' | 'failed' | 'unknown' | 'auth_failed' | 'not_configured' | 'suppressed';

export function waConfig() {
  const token = process.env.WHATSAPP_TOKEN;
  const phoneNumberId = process.env.WHATSAPP_PHONE_NUMBER_ID;
  const to = (process.env.WHATSAPP_DISPATCH_TO ?? '')
    .split(',')
    .map((s) => s.trim().replace(/^\+/, ''))
    .filter((s) => /^\d{8,15}$/.test(s));
  const template = process.env.WHATSAPP_TEMPLATE_NAME;
  if (!token || !phoneNumberId || to.length === 0 || !template) return null;
  return {
    token,
    phoneNumberId,
    to,
    template,
    alertTemplate: process.env.WHATSAPP_ALERT_TEMPLATE_NAME || null,
    lang: process.env.WHATSAPP_TEMPLATE_LANG || 'en_GB',
  };
}

/** Review request config: needs the sender and WHATSAPP_REVIEW_TEMPLATE_NAME, not the dispatch numbers. */
export function reviewConfig() {
  const token = process.env.WHATSAPP_TOKEN;
  const phoneNumberId = process.env.WHATSAPP_PHONE_NUMBER_ID;
  const template = process.env.WHATSAPP_REVIEW_TEMPLATE_NAME;
  if (!token || !phoneNumberId || !template) return null;
  return { token, phoneNumberId, template, lang: process.env.WHATSAPP_TEMPLATE_LANG || 'en_GB' };
}

/** Test seam: WHATSAPP_API_BASE is ignored on any Vercel deployment (vercelEnv() set). */
export function waApiBase(): string {
  const seam = process.env.WHATSAPP_API_BASE;
  return !vercelEnv() && seam ? seam.replace(/\/$/, '') : DEFAULT_BASE;
}

/** Template params can't hold newlines/tabs or > 4 consecutive spaces; never empty. */
export function cleanParam(s: string, max = 200): string {
  const v = s.replace(/[\p{Cc}\p{Cf}]+/gu, ' ').replace(/ {2,}/g, ' ').trim().slice(0, max);
  return v || '—';
}

/**
 * The approved template has no tyre-size slot, so a size the customer gave rides on the problem line
 * ("Puncture · tyre 205/55 R16 91V"). Without one the message is exactly as before.
 */
export function problemLine(a: CallbackAlert): string {
  const given = a.tyreSize || a.tyreSizeRaw;
  return given ? `${PROBLEM_LABEL[a.problem]} · tyre ${tyreSizeText(a)}` : PROBLEM_LABEL[a.problem];
}

export function callbackBodyParams(a: CallbackAlert): string[] {
  return [
    problemLine(a),
    safeText(a.safe),
    a.phoneE164,
    locationText(a.location, a.near),
    formatReceived(a.createdAt),
    sourceText(a.source),
    positionText(a.position),
  ].map((p) => cleanParam(p));
}

const text = (t: string) => ({ type: 'text', text: t });

export function callbackTemplatePayload(to: string, a: CallbackAlert, cfg: NonNullable<ReturnType<typeof waConfig>>) {
  return {
    messaging_product: 'whatsapp',
    to,
    type: 'template',
    template: {
      name: cfg.template,
      language: { code: cfg.lang },
      components: [
        { type: 'body', parameters: callbackBodyParams(a).map(text) },
        { type: 'button', sub_type: 'url', index: '0', parameters: [text(actionSuffix(a.requestId, 'called'))] },
        { type: 'button', sub_type: 'url', index: '1', parameters: [text(actionSuffix(a.requestId, 'cancel'))] },
      ],
    },
  };
}

type Sender = { token: string; phoneNumberId: string };

/**
 * Meta bills each send to a Messaging account. When the sender's token can reach more than one, Meta needs
 * messaging_account_id or rejects the send with "(#10) Viewer cannot access the provided Paid Message Account".
 * Optional: unset means Meta picks the account itself, as before.
 */
export function withMessagingAccount(body: unknown): unknown {
  const id = (process.env.WHATSAPP_MESSAGING_ACCOUNT_ID ?? '').trim();
  if (!/^\d{6,20}$/.test(id) || !body || typeof body !== 'object') return body;
  return { ...(body as Record<string, unknown>), messaging_account_id: id };
}

async function post(body: unknown, cfg: Sender, signal: AbortSignal): Promise<WaOutcome> {
  try {
    const res = await fetch(`${waApiBase()}/${GRAPH_VERSION}/${cfg.phoneNumberId}/messages`, {
      method: 'POST',
      headers: { authorization: `Bearer ${cfg.token}`, 'content-type': 'application/json' },
      body: JSON.stringify(withMessagingAccount(body)),
      signal,
      cache: 'no-store',
    });
    if (res.ok) {
      const j = (await res.json().catch(() => null)) as { messages?: unknown[] } | null;
      return j && Array.isArray(j.messages) && j.messages.length > 0 ? 'accepted' : 'unknown';
    }
    const j = (await res.json().catch(() => null)) as {
      error?: { code?: number; error_subcode?: number; type?: string; message?: string; error_data?: { details?: string } };
    } | null;
    if (res.status === 401 || j?.error?.code === 190) return 'auth_failed';
    // Meta's own error text (never the token) so a rejection can be diagnosed from the logs.
    // Mask anything phone-length (<= 13 digits); Meta's own 15+ digit account IDs stay readable for diagnosis.
    const detail = (s?: string) =>
      typeof s === 'string'
        ? s.replace(/\+?\d[\d\s-]{6,}\d/g, (m) => (m.replace(/\D/g, '').length <= 13 ? '[num]' : m)).slice(0, 200)
        : null;
    log('whatsapp_rejected', {
      status: res.status,
      code: j?.error?.code ?? null,
      subcode: j?.error?.error_subcode ?? null,
      type: detail(j?.error?.type),
      message: detail(j?.error?.message),
      details: detail(j?.error?.error_data?.details),
    });
    return res.status >= 500 ? 'unknown' : 'failed';
  } catch (e) {
    log('whatsapp_error', { err: errName(e) });
    return 'unknown';
  }
}

/** Sends to every dispatcher number; accepted if any accepted. */
async function fanOut(build: (to: string) => unknown, cfg: NonNullable<ReturnType<typeof waConfig>>, signal: AbortSignal): Promise<WaOutcome> {
  const results = await Promise.all(cfg.to.map((to) => post(build(to), cfg, signal)));
  if (results.includes('accepted')) return 'accepted';
  if (results.includes('auth_failed')) {
    log('whatsapp_auth_failed');
    return 'auth_failed';
  }
  return 'failed';
}

export async function sendCallbackWhatsApp(a: CallbackAlert, signal: AbortSignal): Promise<WaOutcome> {
  const cfg = waConfig();
  if (!cfg) return 'not_configured';
  return fanOut((to) => callbackTemplatePayload(to, a, cfg), cfg, signal);
}

/** channel_alert template (self-test reporting a dead email channel). */
export async function sendChannelAlertWhatsApp(channel: string, at: number, signal: AbortSignal): Promise<WaOutcome> {
  const cfg = waConfig();
  if (!cfg || !cfg.alertTemplate) return 'not_configured';
  const name = cfg.alertTemplate;
  return fanOut(
    (to) => ({
      messaging_product: 'whatsapp',
      to,
      type: 'template',
      template: {
        name,
        language: { code: cfg.lang },
        components: [{ type: 'body', parameters: [text(cleanParam(channel)), text(formatReceived(at))] }],
      },
    }),
    cfg,
    signal,
  );
}

export function reviewTemplatePayload(to: string, cfg: NonNullable<ReturnType<typeof reviewConfig>>) {
  return {
    messaging_product: 'whatsapp',
    to,
    type: 'template',
    template: { name: cfg.template, language: { code: cfg.lang } },
  };
}

/** One review_request to the customer (`to` = E.164 digits without "+"). Never logs the number. */
export async function sendReviewWhatsApp(to: string, signal: AbortSignal): Promise<WaOutcome> {
  const cfg = reviewConfig();
  if (!cfg) return 'not_configured';
  const r = await post(reviewTemplatePayload(to, cfg), cfg, signal);
  if (r === 'auth_failed') log('whatsapp_auth_failed');
  return r;
}
