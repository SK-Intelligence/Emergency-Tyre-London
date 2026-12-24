/**
 * Website events for GA4 reporting.
 * GoogleMeasurement registers the sink only while its controller exists. With consent accepted every event is sent.
 * Before the visitor answers the notice only the CONTACT events are sent, cookie-free (consent denied); after
 * Reject nothing is sent.
 * Params are a fixed vocabulary of short slug tokens: never a phone number, form field, postcode, free text or URL.
 *
 * form_start and generate_lead happen on the private call-back pages, where Google is never loaded. With consent
 * already accepted, only the event name is kept in sessionStorage and sent from the next public page in this tab.
 */
import { privateFieldsMounted, readStoredConsent } from './measurement-gate';

export type ClickEventName = 'call_click' | 'whatsapp_click' | 'email_click' | 'message_team_click' | 'review_link_click' | 'gbp_click'
  | 'view_prices_click' | 'check_coverage_click' | 'tyre_size_guide_click' | 'send_location_click';
export type DeferredEventName = 'form_start' | 'generate_lead';
/** Help opened on a public page (the "Where do I find my tyre size?" disclosure). Never carries what was typed. */
export type HelpEventName = 'tyre_size_help_open' | 'faq_open';
export type GaEventName = ClickEventName | DeferredEventName | HelpEventName;
export type GaParams = { link_location?: string; cta_source?: string; page_type?: string; content_slug?: string; form_name?: string };
/** Returns true when the event reached the tag (consent accepted, tag loaded, public page). */
type Sink = (name: GaEventName, params: Record<string, string>) => boolean | void;

const PRIVATE_PATH = /^\/(?:(?:q|drive|track)\/|send-location(?:\/|$))/;
const WHATSAPP = /^https?:\/\/(?:wa\.me|api\.whatsapp\.com)\//i;
const MAPS = /^https:\/\/(?:(?:www|maps)\.google\.[a-z.]{2,6}\/maps|maps\.app\.goo\.gl\/|goo\.gl\/maps\/)/i;
const REGIONS = ['header', 'nav', 'main', 'footer', 'dialog'];
const CTA_SOURCES = ['header', 'hero', 'sticky', 'page_cta', 'footer', 'body', 'dialog'];
const PARAM_KEYS: ReadonlyArray<keyof GaParams> = ['link_location', 'cta_source', 'page_type', 'content_slug', 'form_name'];
const TOKEN = /^[a-z][a-z0-9_-]{0,79}$/;
const PENDING_KEY = 'etl-ga-pending-v1';
const LEAD_KEY = 'etl-ga-lead-v1';
const DEFERRED: ReadonlyArray<DeferredEventName> = ['form_start', 'generate_lead'];
let sink: Sink | null = null;

/** Ways a customer gets in touch: the only events sent before the cookie notice is answered. */
const CONTACT: ReadonlySet<GaEventName> = new Set<GaEventName>(['call_click', 'whatsapp_click', 'email_click', 'message_team_click', 'generate_lead']);
export const isContactEvent = (name: GaEventName): boolean => CONTACT.has(name);

// Chat contacts wait here (this page's memory only, never storage) because Google must not start beside the chat fields.
type Held = { name: GaEventName; params: Record<string, string> };
let held: Held[] = [];
export function holdContact(name: GaEventName, params: GaParams = {}): void {
  if (isContactEvent(name) && !held.some((h) => h.name === name) && readStoredConsent() !== 'rejected') held.push({ name, params: scrubParams(params) });
}
export function clearHeldContacts(): void { held = []; }
/** Sends chat contacts once the chat has closed; each is offered once. */
export function flushHeldContacts(): void {
  if (!held.length || privateFieldsMounted()) return;
  const ready = held;
  clearHeldContacts();
  ready.forEach((h) => trackGaEvent(h.name, h.params));
}

export function setGaEventSink(next: Sink | null): void { sink = next; }

/** Keeps only allow-listed keys with short lowercase slug values (a digit run or anything else is dropped). */
export function scrubParams(params: GaParams): Record<string, string> {
  const out: Record<string, string> = {};
  for (const key of PARAM_KEYS) {
    const value = params[key];
    if (typeof value === 'string' && TOKEN.test(value) && !/\d{5,}/.test(value)) out[key] = value;
  }
  return out;
}

export function trackGaEvent(name: GaEventName, params: GaParams = {}): boolean {
  try {
    if (!sink || privateFieldsMounted() || PRIVATE_PATH.test(location.pathname)) return false;
    return sink(name, scrubParams(params)) === true;
  } catch { return false; /* measurement must never break the page */ }
}

/** Page type and content slug of a public path, from the site's fixed route shapes. */
export function pageContext(pathname: string): Pick<GaParams, 'page_type' | 'content_slug'> {
  if (pathname === '/') return { page_type: 'home' };
  const nested: Array<[string, string, string]> = [
    ['/mobile-tyre-fitting', 'areas_index', 'area'],
    ['/emergency-tyre/m25', 'm25_index', 'm25'],
    ['/services', 'services_index', 'service'],
  ];
  for (const [base, index, item] of nested) {
    if (pathname === base) return { page_type: index };
    const rest = pathname.startsWith(`${base}/`) ? pathname.slice(base.length + 1) : null;
    if (rest && /^[a-z0-9-]{1,80}$/.test(rest)) return { page_type: item, content_slug: rest };
  }
  const single = /^\/([a-z0-9-]{1,60})$/.exec(pathname);
  return { page_type: single ? single[1].replace(/-/g, '_') : 'other' };
}

export type GbpLinks = { profileUrl: string; reviewUrl: string } | null;

/** Maps a tapped link to a GA event name, or null. call_click is the business number only, never inside a form or dialog. */
export function gaEventForHref(href: string | null, businessPhone: string, privateContext: boolean, gbp: GbpLinks = null): ClickEventName | null {
  if (!href) return null;
  const trimmed = href.trim();
  const compact = trimmed.replace(/\s+/g, '').replace(/^tel:/i, 'tel:');
  if (compact.startsWith('tel:')) return !privateContext && compact === `tel:${businessPhone}` ? 'call_click' : null;
  if (WHATSAPP.test(trimmed)) return 'whatsapp_click';
  if (privateContext) return null;
  if (/^mailto:/i.test(trimmed)) return 'email_click';
  if (/^\/call-me-back(?:[?#]|$)/.test(trimmed)) return 'message_team_click';
  if (gbp && trimmed === gbp.reviewUrl) return 'review_link_click';
  if (trimmed === gbp?.profileUrl || MAPS.test(trimmed)) return 'gbp_click';
  // Match exact destinations and send only fixed event names, never the link or its parameters.
  switch (trimmed.split(/[?#]/, 1)[0]) {
    case '/prices': return 'view_prices_click';
    case '/mobile-tyre-fitting': return 'check_coverage_click';
    case '/find-my-tyre-size': return 'tyre_size_guide_click';
    case '/send-location': return 'send_location_click';
    default: return null;
  }
}

/** Coarse page region of the tapped link from a fixed allow-list (header, nav, main, footer, dialog), else undefined. */
export function linkLocation(link: Element): string | undefined {
  const region = link.closest('header, nav, footer, main, dialog, [role="dialog"]');
  if (!region) return undefined;
  const name = region.matches('dialog, [role="dialog"]') ? 'dialog' : region.tagName.toLowerCase();
  return REGIONS.includes(name) ? name : undefined;
}

/** Which call-to-action block the link sits in: an explicit data-cta marker (hero, sticky, page_cta), else the region. */
export function ctaSource(link: Element): string {
  const marked = link.closest('[data-cta]')?.getAttribute('data-cta');
  if (marked && CTA_SOURCES.includes(marked)) return marked;
  const region = linkLocation(link);
  if (region === 'nav') return link.closest('header') ? 'header' : 'body';
  return region === 'header' || region === 'footer' || region === 'dialog' ? region : 'body';
}

function readPending(): DeferredEventName[] {
  try {
    const raw: unknown = JSON.parse(sessionStorage.getItem(PENDING_KEY) ?? '[]');
    return Array.isArray(raw) ? DEFERRED.filter((name) => raw.includes(name)) : [];
  } catch { return []; }
}

function writePending(names: DeferredEventName[]): void {
  try {
    if (names.length) sessionStorage.setItem(PENDING_KEY, JSON.stringify(names));
    else sessionStorage.removeItem(PENDING_KEY);
  } catch { /* storage blocked: the event is simply not measured */ }
}

/** Remembers a call-back form milestone for the next public page. Only when measurement consent is already accepted. */
export function deferGaEvent(name: DeferredEventName): void {
  if (readStoredConsent() !== 'accepted') return;
  const pending = readPending();
  if (!pending.includes(name)) writePending([...pending, name]);
}

/** Sends remembered milestones once the tag is live on a public page; each is sent at most once. */
export function flushDeferredGaEvents(): void {
  const pending = readPending();
  if (!pending.length) return;
  if (readStoredConsent() !== 'accepted') { writePending([]); return; }
  writePending(pending.filter((name) => !trackGaEvent(name, { form_name: 'callback' })));
}

/** Forgets every remembered milestone (consent withdrawn). */
export function clearDeferredGaEvents(): void {
  writePending([]);
  try { sessionStorage.removeItem(LEAD_KEY); } catch { /* storage blocked: nothing was kept */ }
}

/** True for a fresh arrival on the success page straight from this site's call-back form (not a reload or Back). */
export function isFreshCallbackSuccess(pathname: string, search: string, referrer: string, navigationType: string | undefined, origin: string): boolean {
  if (pathname !== '/call-me-back/sent' || navigationType !== 'navigate') return false;
  const state = new URLSearchParams(search).get('state');
  if (state !== 'paged' && state !== 'email') return false;
  try {
    const ref = new URL(referrer);
    return ref.origin === origin && ref.pathname === '/call-me-back';
  } catch { return false; }
}

/**
 * Remembers generate_lead at most once per submission: keyed by state and request id. The email state has no id,
 * so it is counted once per tab session.
 */
export function deferLeadOnce(search: string): void {
  if (readStoredConsent() !== 'accepted') return;
  const params = new URLSearchParams(search);
  const key = `${params.get('state') ?? ''}:${params.get('id') ?? ''}`;
  try {
    if (sessionStorage.getItem(LEAD_KEY) === key) return;
    sessionStorage.setItem(LEAD_KEY, key);
  } catch { return; /* without a dedupe marker, do not count */ }
  deferGaEvent('generate_lead');
}
