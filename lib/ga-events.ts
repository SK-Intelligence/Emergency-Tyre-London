/**
 * Consent-gated GA4 contact events (call_click, whatsapp_click, callback_submit) for Google Ads import.
 * GoogleMeasurement registers the sink only while its controller exists; the controller itself drops events
 * unless consent is accepted, gtag is loaded and the page is public. Nothing is queued: no sink, no event.
 * Params are a fixed vocabulary: never a phone number, form field, postcode or URL.
 */
export type GaEventName = 'call_click' | 'whatsapp_click' | 'callback_submit';
type Sink = (name: GaEventName, params: Record<string, string>) => void;

const PRIVATE_PATH = /^\/(?:q|drive|track)\//;
const WHATSAPP = /^https?:\/\/(?:wa\.me|api\.whatsapp\.com)\//i;
const EMERGENCY = /^tel:\+?(?:999|112)$/i;
let sink: Sink | null = null;

export function setGaEventSink(next: Sink | null): void { sink = next; }

export function trackGaEvent(name: GaEventName, params: { link_location?: string } = {}): void {
  try {
    if (!sink || PRIVATE_PATH.test(location.pathname)) return;
    sink(name, params.link_location ? { link_location: params.link_location } : {});
  } catch { /* measurement must never break the page */ }
}

/** Maps a tapped link to a GA event name, or null (emergency numbers are not business calls). */
export function gaEventForHref(href: string | null): GaEventName | null {
  if (!href) return null;
  if (/^tel:/i.test(href)) return EMERGENCY.test(href) ? null : 'call_click';
  return WHATSAPP.test(href) ? 'whatsapp_click' : null;
}

/** Coarse page region of the tapped link (header, main, footer ...). Fixed labels only. */
export function linkLocation(link: Element): string | undefined {
  const region = link.closest('header, nav, footer, main, [role="dialog"], dialog');
  const name = region ? (region.getAttribute('role') ?? region.tagName.toLowerCase()) : '';
  return name === 'dialog' ? 'dialog' : name || undefined;
}
