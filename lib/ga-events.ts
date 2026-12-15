/**
 * Consent-gated GA4 contact events (call_click, whatsapp_click) for Google Ads import.
 * GoogleMeasurement registers the sink only while its controller exists; the controller itself drops events
 * unless consent is accepted, gtag is loaded and the page is public. Nothing is queued: no sink, no event.
 * Params are a fixed vocabulary: never a phone number, form field, postcode or URL.
 */
import { privateFieldsMounted } from './measurement-gate';

export type GaEventName = 'call_click' | 'whatsapp_click';
type Sink = (name: GaEventName, params: Record<string, string>) => void;

const PRIVATE_PATH = /^\/(?:q|drive|track)\//;
const WHATSAPP = /^https?:\/\/(?:wa\.me|api\.whatsapp\.com)\//i;
const REGIONS = ['header', 'nav', 'main', 'footer', 'dialog'];
let sink: Sink | null = null;

export function setGaEventSink(next: Sink | null): void { sink = next; }

export function trackGaEvent(name: GaEventName, params: { link_location?: string } = {}): void {
  try {
    if (!sink || privateFieldsMounted() || PRIVATE_PATH.test(location.pathname)) return;
    sink(name, params.link_location ? { link_location: params.link_location } : {});
  } catch { /* measurement must never break the page */ }
}

/** Maps a tapped link to a GA event name, or null. call_click is the business number only, never inside a form or dialog. */
export function gaEventForHref(href: string | null, businessPhone: string, privateContext: boolean): GaEventName | null {
  if (!href) return null;
  const compact = href.replace(/\s+/g, '').replace(/^tel:/i, 'tel:');
  if (compact.startsWith('tel:')) return !privateContext && compact === `tel:${businessPhone}` ? 'call_click' : null;
  return WHATSAPP.test(href.trim()) ? 'whatsapp_click' : null;
}

/** Coarse page region of the tapped link from a fixed allow-list (header, nav, main, footer, dialog), else undefined. */
export function linkLocation(link: Element): string | undefined {
  const region = link.closest('header, nav, footer, main, dialog, [role="dialog"]');
  if (!region) return undefined;
  const name = region.matches('dialog, [role="dialog"]') ? 'dialog' : region.tagName.toLowerCase();
  return REGIONS.includes(name) ? name : undefined;
}
