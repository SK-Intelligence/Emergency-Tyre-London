// Client-side click counter beacon (plan L5). Fire-and-forget: sendBeacon never blocks navigation,
// sends a text/plain body (no CORS preflight) and carries no cookies of ours. Counts are indicative.
export type SiteEvent = 'call_click' | 'whatsapp_click' | 'callback_submit';

export function trackEvent(type: SiteEvent): void {
  try {
    const path = location.pathname;
    if (/^\/(?:q|drive|track)\//.test(path)) return; // private per-request pages are never reported
    navigator.sendBeacon('/api/event', JSON.stringify({ type, path }));
  } catch {
    /* measurement must never break the page */
  }
}
