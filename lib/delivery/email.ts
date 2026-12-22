// Resend REST via plain fetch. Always sent in parallel with WhatsApp as the record.
import { site, vercelEnv } from '../config';
import { errName, log } from '../log';
import { TRACK_LINK_TTL_MS, actionUrl, trackDispatchUrl } from '../sign';
import {
  type CallbackAlert,
  PROBLEM_LABEL,
  formatReceived,
  locationText,
  mapsUrl,
  positionText,
  safeText,
  tyreSizeText,
  sourceText,
} from './alert';

const DEFAULT_BASE = 'https://api.resend.com';

export type EmailOutcome = 'accepted' | 'failed' | 'not_configured';

export function emailConfig() {
  const key = process.env.RESEND_API_KEY;
  const to = (process.env.DISPATCH_EMAIL_TO ?? '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
  const from = process.env.DISPATCH_EMAIL_FROM;
  if (!key || to.length === 0 || !from) return null;
  return { key, to, from };
}

/** Test seam: RESEND_API_BASE is ignored on any Vercel deployment (vercelEnv() set). */
export function resendApiBase(): string {
  const seam = process.env.RESEND_API_BASE;
  return !vercelEnv() && seam ? seam.replace(/\/$/, '') : DEFAULT_BASE;
}

const esc = (s: string) =>
  s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);

// Inline styles only (Gmail drops classes). A background makes it solid; without one it is outlined.
const button = (href: string, label: string, background?: string) =>
  `<p style="margin:0 0 10px"><a href="${esc(href)}" style="display:block;max-width:360px;box-sizing:border-box;padding:16px 18px;border:2px solid ${background ?? '#111111'};border-radius:12px;background:${background ?? '#ffffff'};color:${background ? '#ffffff' : '#111111'};font-size:18px;font-weight:800;line-height:1.3;text-align:center;text-decoration:none">${label}</a></p>`;

export function callbackEmail(a: CallbackAlert) {
  const called = actionUrl(a.linkBase, a.requestId, 'called');
  const cancel = actionUrl(a.linkBase, a.requestId, 'cancel');
  // The customer's number rides in the fragment: never sent to the server, read by the page's script.
  const track = `${trackDispatchUrl(a.linkBase, a.requestId, a.createdAt + TRACK_LINK_TTL_MS)}#to=${a.phoneE164.replace(/\D/g, '')}`;
  const rows: Array<[string, string]> = [
    ['Problem', PROBLEM_LABEL[a.problem]],
    ['Tyre size', tyreSizeText(a)],
    ['Safe location', safeText(a.safe)],
    ['Call', a.phoneE164],
    ['Location', locationText(a.location, a.near)],
    ['Received', formatReceived(a.createdAt)],
    ['Page', sourceText(a.source)],
    ['Queue position', positionText(a.position)],
  ];
  const maps = mapsUrl(a.location);
  const subject = `🚨 Callback request — ${PROBLEM_LABEL[a.problem]} — ${formatReceived(a.createdAt)}`;
  const text = [
    ...rows.map(([k, v]) => `${k}: ${v}`),
    ...(a.location.kind === 'text' && maps ? [`Maps search: ${maps}`] : []),
    '',
    'Please call the customer now and tap Mark as called.',
    `Mark as called: ${called}`,
    `No answer / cancel: ${cancel}`,
    `Start live tracking: ${track}`,
  ].join('\n');
  // rows hold only server-formatted or customerText()-sanitised values; HTML is escaped too.
  const html = `<div style="font-family:system-ui,sans-serif;font-size:16px;line-height:1.5">
<h2 style="margin:0 0 12px">Callback request — ${esc(PROBLEM_LABEL[a.problem])}</h2>
<p>Please call the customer now and tap Mark as called.</p>
${button(`tel:${a.phoneE164}`, 'Call customer', '#a30f14')}
${maps ? button(maps, 'Open their location in Maps', '#111111') : ''}
${button(called, 'Mark as called')}
${button(track, 'Start live tracking')}
<p style="margin:0 0 12px;font-size:14px;color:#5b6068">Driver link and customer map link.</p>
<p style="margin:0 0 16px"><a href="${esc(cancel)}" style="display:inline-block;padding:14px 0;color:#5b6068">No answer / cancel</a></p>
<table cellpadding="4">${rows.map(([k, v]) => `<tr><td><b>${esc(k)}</b></td><td>${k === 'Call' ? `<a href="tel:${esc(v)}">${esc(v)}</a>` : esc(v)}</td></tr>`).join('')}</table>
<p style="color:#5b6068;font-size:13px">${esc(site.name)} · request ${esc(a.requestId)}</p></div>`;
  return { subject, text, html };
}

export async function sendEmail(
  msg: { subject: string; text: string; html?: string },
  signal: AbortSignal,
): Promise<EmailOutcome> {
  const cfg = emailConfig();
  if (!cfg) return 'not_configured';
  try {
    const res = await fetch(`${resendApiBase()}/emails`, {
      method: 'POST',
      headers: { authorization: `Bearer ${cfg.key}`, 'content-type': 'application/json' },
      body: JSON.stringify({ from: cfg.from, to: cfg.to, ...msg }),
      signal,
      cache: 'no-store',
    });
    if (res.ok) return 'accepted';
    log('email_rejected', { status: res.status });
    return 'failed';
  } catch (e) {
    log('email_error', { err: errName(e) });
    return 'failed';
  }
}

export const sendCallbackEmail = (a: CallbackAlert, signal: AbortSignal) => sendEmail(callbackEmail(a), signal);
