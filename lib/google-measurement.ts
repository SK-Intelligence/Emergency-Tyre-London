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

const CLICK_ID = /^[A-Za-z0-9_-]{10,200}$/;
const UTM = /^[A-Za-z0-9 _.-]{1,100}$/;
/** Google Ads auto-tagging parameters (numeric ids): exempt from the digit-run rule. */
const ADS_NUMERIC: Record<string, RegExp> = { gad_source: /^[0-9]{1,3}$/, gad_campaignid: /^[0-9]{6,15}$/ };
const ALLOWED: Record<string, RegExp> = {
  gclid: CLICK_ID, gbraid: CLICK_ID, wbraid: CLICK_ID, utm_source: UTM, utm_medium: UTM, utm_campaign: UTM, ...ADS_NUMERIC,
};
/** Known click ids that carry no personal data: tolerated in a same-origin referrer, never forwarded. */
const BENIGN_REFERRER_KEYS = ['fbclid', 'msclkid'];

/** Plain-token values only: never a phone-like digit run, an email or anything percent-encoded. */
const looksPersonal = (value: string) => /\d{7,}|@|%/.test(value.replace(/[\s._-]/g, ''));

const validValue = (key: string, value: string) => ALLOWED[key].test(value) && (key in ADS_NUMERIC || !looksPersonal(value));

/**
 * The only query string Google may see, on a landing page: the ad click ids and auto-tagging ids (so Ads can
 * attribute) and utm_source/medium/campaign. Everything else is dropped.
 */
export function landingSearch(search: string): string {
  const kept = new URLSearchParams();
  const incoming = new URLSearchParams(search);
  for (const key of Object.keys(ALLOWED)) {
    const value = incoming.get(key);
    if (value && validValue(key, value)) kept.set(key, value);
  }
  const text = kept.toString();
  return text ? `?${text}` : '';
}

/**
 * Google's first page_view reads document.referrer. A same-origin referrer must not reach Google when it is a
 * non-public path (a private capability URL), carries a key outside the allow-list (plus benign fbclid/msclkid),
 * or carries an allowed key with a value that fails validation. Then gtag is not loaded on this document; the
 * next document load measures normally. Compared by key and value, so parameter order does not matter.
 */
export function referrerBlocksLoad(referrer: string, origin: string, publicPaths: readonly string[]): boolean {
  if (!referrer) return false;
  try {
    const url = new URL(referrer);
    if (url.origin !== origin) return false;
    if (!publicPaths.includes(url.pathname)) return true;
    return [...url.searchParams].some(([key, value]) => (key in ALLOWED ? !validValue(key, value) : !BENIGN_REFERRER_KEYS.includes(key)));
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
  let granted = false;
  let lastPage: string | null = null;
  const context = () => ({ page_location: activeUrl, page_referrer: '', send_to: destinations });
  const start = (url: string, cookies: boolean) => {
    ports.command('consent', 'default', deniedConsent);
    // Cookie-free signals keep the ad click id in the page address (told to visitors in the notice and /privacy).
    ports.command('set', 'ads_data_redaction', cookies);
    ports.command('set', 'url_passthrough', false);
    if (cookies) ports.command('consent', 'update', grantedConsent);
    ports.command('js', new Date());
    for (const id of destinations) ports.command('config', id, {
      send_page_view: false, allow_google_signals: false, allow_ad_personalization_signals: false,
      page_location: url + activeSearch, page_referrer: '',
    });
    // The stream's Enhanced Measurement sends its own first page_view from the document URL (verified: it ignores
    // send_page_view:false and page_location), so the adapter first cleans the URL and we send no explicit hit here.
    ports.load(destinations[0], url + activeSearch);
    loaded = true;
    granted = cookies;
    lastPage = url;
  };
  const begin = () => {
    if (consent !== 'accepted' || !activeUrl || !destinations.length) return;
    if (!loaded) start(activeUrl, true);
    else if (!granted) {
      // The page view sent before the choice had no cookies, so count this page (with its click ids) for the new session.
      ports.command('consent', 'update', grantedConsent);
      ports.command('event', 'page_view', { ...context(), page_location: activeUrl + activeSearch });
      granted = true;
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
        granted = false;
        return;
      }
      begin();
    },
    /** Consent-gated custom event for Google Ads import. Public pages only; params must already be PII-free. */
    event(name: string, params: Record<string, string> = {}): boolean {
      if (consent !== 'accepted' || !activeUrl || !loaded) return false;
      ports.command('event', name, { ...context(), ...params, transport_type: 'beacon' });
      return true;
    },
    /**
     * A contact tap by a visitor who has not answered the cookie notice: one cookie-free signal, every consent flag
     * denied. The caller must check that no choice is stored; an explicit Reject must never reach this.
     */
    signal(name: string, params: Record<string, string> = {}): boolean {
      if (consent === 'accepted' || !activeUrl || !destinations.length) return false;
      if (!loaded) start(activeUrl, false);
      ports.command('event', name, { ...context(), ...params, transport_type: 'beacon' });
      return true;
    },
  };
}
