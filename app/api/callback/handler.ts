// POST /api/callback pipeline (plan §5 Lane C), shared by the JSON (sheet) and form (no-JS) paths.
// Order: 4 KB cap -> origin -> parse -> honeypot -> zod -> IP rate limit -> idempotency claim ->
// phone rate limits -> requestId -> enqueue (<= 1.5 s) -> paging circuit -> WhatsApp ∥ email
// (<= 5 s each) -> store (200 only) / release.
// One request deadline (t0 + serverBudgetMs) bounds every step.
import { createHash } from 'node:crypto';
import type { CallbackResponse } from '@/lib/callback-contract';
import { type CallbackPayload, callbackSchema } from '@/lib/callback-schema';
import { site } from '@/lib/config';
import { createDeadline, stepSignal } from '@/lib/deadline';
import {
  type CallbackAlert,
  anyChannelConfigured,
  deliver,
  devModeAllowed,
  dispatcherLinkBase,
  resolveMode,
} from '@/lib/delivery';
import { countFormCallback } from '@/lib/form-count';
import { claim, complete, release } from '@/lib/idempotency';
import { errName, log } from '@/lib/log';
import { isOriginAllowed } from '@/lib/origin';
import { maskLast3, maskPhone, waRecipient } from '@/lib/phone';
import { nearText } from '@/lib/place';
import { computeDeadline, detachEntry, enqueue, newRequestId, removeEntry } from '@/lib/queue';
import { callbackIpBuckets, callbackPhoneBuckets, hit, pagingCircuitBuckets } from '@/lib/ratelimit';
import { waConfig } from '@/lib/delivery/whatsapp';
import { alertCircuitOpen } from '@/lib/delivery/circuit';
import { redisConfigured } from '@/lib/redis';
import { TooLargeError, clientIp, isForm, json, readCapped, requestOrigin, seeOther } from '../_lib/http';

export const MAX_BODY_BYTES = 4096;
const SOURCE_RE = /^\/[A-Za-z0-9\-_/]*$/;

const DECIMAL = /^-?\d{1,6}(?:\.\d{1,10})?$/;

/** A pin shared on the form (components/callback/LocationField.tsx) wins; otherwise the typed place. */
function formLocation(params: URLSearchParams): Record<string, unknown> {
  const n = (k: string): number | null => {
    const v = params.get(k) ?? '';
    return DECIMAL.test(v) ? Number(v) : null;
  };
  const lat = n('lat');
  const lng = n('lng');
  if (lat === null || lng === null) return { kind: 'text', text: params.get('location') ?? '' };
  if (params.get('adjusted') === '1') return { kind: 'geo', lat, lng, adjusted: true };
  const accuracy = n('accuracy');
  return { kind: 'geo', lat, lng, ...(accuracy !== null && accuracy >= 0 && accuracy <= 100_000 ? { accuracy } : {}) };
}

/** Form fields -> the same shape the sheet sends as JSON. */
export function formToInput(params: URLSearchParams): Record<string, unknown> {
  const out: Record<string, unknown> = {
    phone: params.get('phone') ?? '',
    safe: params.get('safe') === 'yes',
    location: formLocation(params),
    problem: params.get('problem') ?? '',
    source: params.get('source') || '/call-me-back',
    idempotencyKey: params.get('idempotencyKey') ?? '',
  };
  const hp = params.get('website');
  if (hp !== null) out.website = hp;
  return out;
}

const UTM_KEYS = ['utm_source', 'utm_medium', 'utm_campaign'] as const;
const UTM_VALUE = /^[A-Za-z0-9._-]{1,64}$/;
const PHONE_LIKE = /\d{7,}/;

/**
 * Campaign tags of the page the request was sent from (same-origin Referer; the site's
 * Referrer-Policy keeps the query string). Only short slug-like values that don't look like a
 * phone number: anything else is dropped, so free text can't reach the logs. Never throws: it
 * runs after delivery, where an exception would turn a delivered callback into a failure.
 */
export function utmFromReferer(referer: string | null, host: string | null): Partial<Record<(typeof UTM_KEYS)[number], string>> {
  const out: Partial<Record<(typeof UTM_KEYS)[number], string>> = {};
  try {
    if (!referer || !host) return out;
    const ref = new URL(referer);
    if (ref.host !== host.toLowerCase()) return out;
    for (const k of UTM_KEYS) {
      const v = ref.searchParams.get(k);
      if (v && UTM_VALUE.test(v) && !PHONE_LIKE.test(v.replace(/[._-]/g, ''))) out[k] = v;
    }
  } catch {
    return {};
  }
  return out;
}

/** Coarse location for logs: never coordinates or free text. */
function coarseLocation(loc: CallbackPayload['location']): string {
  if (loc.kind === 'geo') return 'geo';
  const m = loc.text.toUpperCase().match(/\b([A-Z]{1,2}\d[A-Z\d]?)\s*\d[A-Z]{2}\b/);
  return m ? `postcode:${m[1]}` : 'text';
}

const sentPath = (q: Record<string, string>) => `/call-me-back/sent?${new URLSearchParams(q).toString()}`;

function formOutcome(body: CallbackResponse): Response {
  if (!body.ok || body.mode === 'failed') return seeOther(sentPath({ state: 'failed' }));
  const state = body.mode === 'email_only' ? 'email' : body.mode;
  const q: Record<string, string> = { state, id: body.requestId };
  if (body.queue && state !== 'email') q.pos = String(body.queue.position);
  return seeOther(sentPath(q));
}

/**
 * Best-effort cleanup of a queue entry this request added. Never throws.
 * 'detach' (email_only): out of the live queue, record kept for the dispatcher's emailed links.
 * 'delete' (failed / error): no alert went out, so nothing will ever reference it.
 */
async function removeQueued(requestId: string, how: 'detach' | 'delete'): Promise<void> {
  try {
    const signal = AbortSignal.timeout(site.queue.redisTimeoutMs);
    await (how === 'detach' ? detachEntry(requestId, signal) : removeEntry(requestId, signal));
  } catch (e) {
    log('queue_remove_failed', { requestId, how, err: errName(e) });
  }
}

function rateLimited(form: boolean, retryAfterSec: number, masked: string): Response {
  log('callback_rate_limited', { phone: masked });
  if (form) return seeOther(sentPath({ state: 'failed', reason: 'busy' }));
  return json({ ok: false, error: 'rate_limited' }, 429, { 'retry-after': String(retryAfterSec) });
}

export async function handleCallback(req: Request): Promise<Response> {
  const t0 = Date.now();
  const deadline = createDeadline(site.queue.serverBudgetMs, t0);
  const form = isForm(req);

  // 1. Size cap
  let raw: string;
  try {
    raw = await readCapped(req, MAX_BODY_BYTES);
  } catch (e) {
    if (e instanceof TooLargeError) return json({ ok: false, error: 'too_large' }, 413);
    return json({ ok: false, error: 'bad_request' }, 400);
  }

  // 2. Origin allowlist
  if (!isOriginAllowed(req.headers, req.url)) {
    log('callback_forbidden_origin');
    return json({ ok: false, error: 'forbidden_origin' }, 403);
  }

  // 3. Parse JSON or form
  let input: unknown;
  if (form) {
    input = formToInput(new URLSearchParams(raw));
  } else {
    try {
      input = JSON.parse(raw);
    } catch {
      return json({ ok: false, error: 'invalid' }, 400);
    }
  }

  // 4. Honeypot: silent success-looking reply, nothing sent. email_only keeps Call now primary
  //    in case a real person's autofill tripped it.
  if (input && typeof input === 'object' && typeof (input as { website?: unknown }).website === 'string' && (input as { website: string }).website.trim() !== '') {
    log('callback_honeypot');
    const fake: CallbackResponse = {
      ok: true,
      requestId: newRequestId(),
      mode: 'email_only',
      deadline: null,
      serverNow: Date.now(),
      queue: null,
    };
    return form ? seeOther(sentPath({ state: 'email' })) : json(fake);
  }

  // 5. Validation
  const parsed = callbackSchema.safeParse(input);
  if (!parsed.success) {
    const fields = [...new Set(parsed.error.issues.map((i) => String(i.path[0] ?? '')))];
    if (form) {
      const src = input && typeof input === 'object' ? String((input as { source?: unknown }).source ?? '') : '';
      const q: Record<string, string> = { error: fields.includes('phone') ? 'phone' : 'invalid' };
      if (SOURCE_RE.test(src) && src.length <= 200) q.from = src;
      return seeOther(`/call-me-back?${new URLSearchParams(q).toString()}`);
    }
    return json({ ok: false, error: 'invalid', fields }, 400);
  }
  const p = parsed.data;
  const masked = maskPhone(p.phone);
  const ip = clientIp(req);

  // 6. IP ceiling, charged before the claim so duplicates/waiters can't multiply Redis calls freely.
  const ipLimit = await hit(callbackIpBuckets(ip), deadline);
  if (!ipLimit.ok) return rateLimited(form, ipLimit.retryAfterSec, masked);

  // 7. Idempotency, scoped to the phone so a replayed key only ever matches the same customer.
  //    Duplicates never deliver and are not charged the phone limits.
  const idemKey = createHash('sha256').update(`${p.idempotencyKey}|${p.phone}`).digest('base64url');
  const c = await claim(idemKey, deadline);
  if (c.kind === 'replay') {
    log(c.waited ? 'idem_wait' : 'idem_replay', { requestId: c.body.requestId });
    // Fresh serverNow: the stored one is stale, and the client derives its clock skew from it.
    const replay: CallbackResponse = { ...c.body, serverNow: Date.now() };
    return form ? formOutcome(replay) : json(replay);
  }
  if (c.kind === 'conflict') {
    log('idem_409');
    return form ? seeOther(sentPath({ state: 'failed' })) : json({ ok: false, retryable: true }, 409);
  }
  const backend = c.backend;
  // Hoisted so the catch can remove a queue entry that was already added.
  let requestId = '';
  let queue: { position: number } | null = null;

  try {
    // 8. Phone limits: IP+phone 3 and same phone from any IP 3 per 10 min
    const rl = await hit(callbackPhoneBuckets(ip, p.phone), deadline);
    if (!rl.ok) {
      await release(idemKey, backend);
      return rateLimited(form, rl.retryAfterSec, masked);
    }

    // Nearest postcode for a geo pin, from the place cache only (the chat's card looked it up);
    // never throws. Runs alongside the enqueue.
    const nearP = p.location.kind === 'geo' ? nearText(p.location.lat, p.location.lng) : Promise.resolve(null);

    // Enqueue first, so the WhatsApp position param is real
    requestId = newRequestId();
    const createdAt = Date.now();
    let queueDeadline: number | null = null;
    let queueOutcome = 'off';
    if (redisConfigured()) {
      try {
        // The full number is kept in the request record (same TTL) only for the job-done review
        // request; it is deleted on cancel / done and never logged.
        const r = await enqueue(
          requestId,
          maskLast3(p.phone),
          createdAt,
          stepSignal(deadline, site.queue.redisTimeoutMs),
          waRecipient(p.phone) ?? '',
        );
        queue = { position: r.position };
        queueDeadline = r.deadline;
        queueOutcome = 'ok';
      } catch (e) {
        queueOutcome = 'unavailable';
        log('queue_unavailable', { requestId, err: errName(e) });
      }
    }

    // 9. Global paging circuit breaker: over the limit, skip WhatsApp (no paging spend / flood)
    //    and deliver by email only. The customer then sees the honest email_only state.
    let page = true;
    let circuitAlert: Promise<unknown> = Promise.resolve();
    if (waConfig()) {
      const circuit = await hit(pagingCircuitBuckets(), deadline);
      if (!circuit.ok) {
        page = false;
        log('paging_circuit_open', { requestId });
        // Once per window, tell dispatch. Runs alongside delivery inside the same deadline.
        circuitAlert = alertCircuitOpen(deadline);
      }
    }

    // 10. Channels in parallel
    const alert: CallbackAlert = {
      requestId,
      problem: p.problem,
      safe: p.safe,
      phoneE164: p.phone,
      location: p.location,
      tyreSize: p.tyreSize ?? null,
      tyreSizeRaw: p.tyreSizeRaw ?? null,
      createdAt,
      source: p.source,
      position: queue?.position ?? null,
      linkBase: dispatcherLinkBase(requestOrigin(req)),
      near: await nearP,
    };
    const [outcomes] = await Promise.all([deliver(alert, deadline, { page }), circuitAlert]);
    const mode = resolveMode(outcomes, anyChannelConfigured(), devModeAllowed());

    const timedDeadline = queue ? queueDeadline : computeDeadline(createdAt, null);
    const body: CallbackResponse = {
      ok: mode !== 'failed',
      requestId,
      mode,
      deadline: mode === 'paged' || mode === 'dev' ? timedDeadline : null,
      serverNow: Date.now(),
      // email_only / failed: the customer is told to call and can't see or leave the queue, so
      // their entry must not sit ahead of others. email_only keeps the record (detach) so the
      // dispatcher's emailed links still work; failed deletes it (no alert was sent).
      queue: mode === 'paged' || mode === 'dev' ? queue : null,
    };

    if (queue && body.queue === null) await removeQueued(requestId, mode === 'email_only' ? 'detach' : 'delete');

    log('callback', {
      requestId,
      mode,
      wa: outcomes.whatsapp,
      email: outcomes.email,
      queue: queueOutcome,
      position: queue?.position ?? null,
      idem: backend === 'none' ? 'unavailable' : c.reclaimed ? 'reclaimed' : 'owner',
      problem: p.problem,
      phone: masked,
      loc: coarseLocation(p.location),
      ms: Date.now() - t0,
    });

    // Conversion measurement (cookieless, server-side): the page the callback came from and its
    // campaign tags. No phone, name or location.
    if (mode !== 'failed') log('callback_submit', { requestId, mode, source: p.source, ...utmFromReferer(req.headers.get('referer'), req.headers.get('host')) });

    if (mode === 'failed') {
      await release(idemKey, backend);
      return form ? formOutcome(body) : json(body, 502);
    }
    // The chat (JSON) counts its own submit in the browser; the plain form cannot.
    await Promise.all([complete(idemKey, backend, body, deadline), form ? countFormCallback(p.source, ip) : undefined]);
    return form ? formOutcome(body) : json(body);
  } catch (e) {
    await release(idemKey, backend);
    if (queue) await removeQueued(requestId, 'delete');
    log('callback_error', { err: errName(e), phone: masked });
    const body: CallbackResponse = {
      ok: false,
      requestId: '',
      mode: 'failed',
      deadline: null,
      serverNow: Date.now(),
      queue: null,
    };
    return form ? formOutcome(body) : json(body, 502);
  }
}
