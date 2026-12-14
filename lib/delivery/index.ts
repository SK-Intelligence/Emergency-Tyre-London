// Channel orchestration + mode mapping (plan §5 Lane C "Mode").
import type { CallbackMode } from '../callback-contract';
import { site, vercelEnv } from '../config';
import { type Deadline, stepSignal } from '../deadline';
import type { CallbackAlert } from './alert';
import { type EmailOutcome, emailConfig, sendCallbackEmail } from './email';
import { type WaOutcome, sendCallbackWhatsApp, waConfig } from './whatsapp';

export type { CallbackAlert } from './alert';
export const CHANNEL_TIMEOUT_MS = 5000;

export type Outcomes = { whatsapp: WaOutcome; email: EmailOutcome };

export const anyChannelConfigured = (): boolean => waConfig() !== null || emailConfig() !== null;

/** Dev mode: only when no channel is configured, never on Vercel production. */
export function devModeAllowed(): boolean {
  if (vercelEnv() === 'production') return false;
  return process.env.CALLBACK_DEV_MODE === '1' || process.env.NODE_ENV !== 'production';
}

export function resolveMode(o: Outcomes, channelsConfigured: boolean, devAllowed: boolean): CallbackMode {
  if (o.whatsapp === 'accepted') return 'paged';
  if (o.email === 'accepted') return 'email_only';
  if (!channelsConfigured && devAllowed) return 'dev';
  return 'failed';
}

/**
 * WhatsApp + email in parallel, each capped at 5 s and the request deadline.
 * page:false (paging circuit open) skips WhatsApp, so the request goes out by email only.
 */
export async function deliver(a: CallbackAlert, deadline: Deadline, opts: { page?: boolean } = {}): Promise<Outcomes> {
  const page = opts.page ?? true;
  const [wa, em] = await Promise.allSettled([
    page ? sendCallbackWhatsApp(a, stepSignal(deadline, CHANNEL_TIMEOUT_MS)) : Promise.resolve<WaOutcome>('suppressed'),
    sendCallbackEmail(a, stepSignal(deadline, CHANNEL_TIMEOUT_MS)),
  ]);
  return {
    whatsapp: wa.status === 'fulfilled' ? wa.value : 'failed',
    email: em.status === 'fulfilled' ? em.value : 'failed',
  };
}

/**
 * Base origin for the email's signed links. Production: the stable alias (same as the WhatsApp
 * buttons). Other Vercel envs: the deployment URL. Local only: the request's own origin.
 */
export function dispatcherLinkBase(requestOrigin: string): string {
  const env = vercelEnv();
  if (env === 'production') return site.templateBaseUrl;
  if (env && process.env.VERCEL_URL) return `https://${process.env.VERCEL_URL}`;
  if (env) return site.templateBaseUrl;
  return requestOrigin;
}

/**
 * Origin for the driver and customer tracking links. Production: the custom domain (the alias
 * would only 308 there). Elsewhere: the same base as the dispatcher links.
 */
export function publicLinkBase(requestOrigin: string): string {
  return vercelEnv() === 'production' ? site.domain : dispatcherLinkBase(requestOrigin);
}
