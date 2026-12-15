/** Public-page measurement only. Never accept query strings, form values or private route URLs. */
export const CONSENT_KEY = 'etl-measurement-consent-v1';
export type ConsentChoice = 'accepted' | 'rejected';
export type GoogleSettings = { enabled: boolean; accountReviewed: boolean; ga4Id: string; adsId: string };
export type GoogleCommand = [string, ...unknown[]];
export const deniedConsent = {
  ad_storage: 'denied', analytics_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied',
} as const;
const grantedConsent = {
  ad_storage: 'granted', analytics_storage: 'granted', ad_user_data: 'granted', ad_personalization: 'denied',
} as const;

export function googleDestinations(settings: GoogleSettings): string[] {
  if (!settings.enabled || !settings.accountReviewed) return [];
  return [
    ...(/^G-[A-Z0-9]{5,20}$/.test(settings.ga4Id) ? [settings.ga4Id] : []),
    ...(/^AW-[0-9]{5,20}$/.test(settings.adsId) ? [settings.adsId] : []),
  ];
}

export function publicMeasurementUrl(pathname: string, publicPaths: readonly string[], canonicalOrigin: string): string | null {
  if (!publicPaths.includes(pathname) || /[?#]/.test(pathname)) return null;
  return new URL(pathname, canonicalOrigin).href;
}

const CLICK_IDS = ['gclid', 'gbraid', 'wbraid'];
const UTMS = ['utm_source', 'utm_medium', 'utm_campaign'];

/** Plain-token values only: never a phone-like digit run, an email or anything percent-encoded. */
const looksPersonal = (value: string) => /\d{7,}|@|%/.test(value.replace(/[\s.-]/g, ''));

/**
 * The only query string Google may see, on a landing page: the ad click ids (so Ads can attribute) and
 * utm_source/medium/campaign. Everything else is dropped.
 */
export function landingSearch(search: string): string {
  const kept = new URLSearchParams();
  const incoming = new URLSearchParams(search);
  for (const [keys, valid] of [[CLICK_IDS, /^[A-Za-z0-9_-]{10,200}$/], [UTMS, /^[A-Za-z0-9 _.-]{1,100}$/]] as const) {
    for (const key of keys) {
      const value = incoming.get(key);
      if (value && valid.test(value) && !looksPersonal(value)) kept.set(key, value);
    }
  }
  const text = kept.toString();
  return text ? `?${text}` : '';
}

/**
 * Google's first page_view reads document.referrer. A same-origin referrer that is not a clean public path
 * (a private capability URL, or a query string beyond the landing allow-list) must never reach Google, so gtag is not loaded
 * on this document; the next document load measures normally.
 */
export function referrerBlocksLoad(referrer: string, origin: string, publicPaths: readonly string[]): boolean {
  if (!referrer) return false;
  try {
    const url = new URL(referrer);
    // A script-initiated reload makes the page its own referrer: already-cleaned landing URLs are fine.
    return url.origin === origin && (!publicPaths.includes(url.pathname) || url.search !== landingSearch(url.search));
  } catch { return true; }
}

export function parseConsent(value: string | null): ConsentChoice | null {
  return value === 'accepted' || value === 'rejected' ? value : null;
}

/** A small state machine keeps consent and route eligibility ahead of every Google command. */
export function createGoogleMeasurement(settings: GoogleSettings, ports: {
  command: (...args: GoogleCommand) => void;
  /** `landingUrl` is the one URL the tag may see on first load (click ids kept, other params dropped). */
  load: (id: string, landingUrl: string) => void;
}) {
  const destinations = googleDestinations(settings);
  let consent: ConsentChoice | null = null;
  let activeUrl: string | null = null;
  let activeSearch = '';
  let loaded = false;
  let lastPage: string | null = null;
  const context = () => ({ page_location: activeUrl, page_referrer: '', send_to: destinations });
  const begin = () => {
    if (consent !== 'accepted' || !activeUrl || !destinations.length) return;
    if (!loaded) {
      ports.command('consent', 'default', deniedConsent);
      ports.command('set', 'ads_data_redaction', true);
      ports.command('set', 'url_passthrough', false);
      ports.command('consent', 'update', grantedConsent);
      ports.command('js', new Date());
      for (const id of destinations) ports.command('config', id, {
        send_page_view: false, allow_google_signals: false, allow_ad_personalization_signals: false,
        page_location: activeUrl + activeSearch, page_referrer: '',
      });
      // The stream's Enhanced Measurement sends its own first page_view from the document URL (verified: it ignores
      // send_page_view:false and page_location), so the adapter first cleans the URL and we send no explicit hit here.
      ports.load(destinations[0], activeUrl + activeSearch);
      loaded = true;
      lastPage = activeUrl;
    }
    if (lastPage !== activeUrl) {
      ports.command('event', 'page_view', context());
      lastPage = activeUrl;
    }
  };
  return {
    page(url: string | null, search = '') { activeUrl = url; activeSearch = url ? landingSearch(search) : ''; begin(); },
    consent(choice: ConsentChoice) {
      consent = choice;
      if (choice === 'rejected') {
        // The browser adapter reloads after withdrawal to remove the already loaded tag runtime.
        if (loaded) ports.command('consent', 'update', deniedConsent);
        return;
      }
      begin();
    },
    /** Consent-gated custom event for Google Ads import. Public pages only; params must already be PII-free. */
    event(name: string, params: Record<string, string> = {}) {
      if (consent === 'accepted' && activeUrl && loaded) ports.command('event', name, { ...context(), ...params, transport_type: 'beacon' });
    },
  };
}
