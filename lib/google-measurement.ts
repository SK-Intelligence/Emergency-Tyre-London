/** Public-page measurement only. Never accept query strings, form values or private route URLs. */
export const CONSENT_KEY = 'etl-measurement-consent-v1';
export type ConsentChoice = 'accepted' | 'rejected';
export type GoogleSettings = { enabled: boolean; accountReviewed: boolean; ga4Id: string; adsId: string };
export type GoogleCommand = [string, ...unknown[]];
export const deniedConsent = {
  ad_storage: 'denied', analytics_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied',
} as const;
const grantedConsent = {
  ad_storage: 'granted', analytics_storage: 'granted', ad_user_data: 'denied', ad_personalization: 'denied',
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

export function parseConsent(value: string | null): ConsentChoice | null {
  return value === 'accepted' || value === 'rejected' ? value : null;
}

/** A small state machine keeps consent and route eligibility ahead of every Google command. */
export function createGoogleMeasurement(settings: GoogleSettings, ports: {
  command: (...args: GoogleCommand) => void;
  load: (id: string) => void;
}) {
  const destinations = googleDestinations(settings);
  let consent: ConsentChoice | null = null;
  let activeUrl: string | null = null;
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
        page_location: activeUrl, page_referrer: '',
      });
      ports.load(destinations[0]);
      loaded = true;
    }
    if (lastPage !== activeUrl) {
      ports.command('event', 'page_view', context());
      lastPage = activeUrl;
    }
  };
  return {
    page(url: string | null) { activeUrl = url; begin(); },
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
    telephoneTap() {
      if (consent === 'accepted' && activeUrl && loaded) ports.command('event', 'tel_click', context());
    },
  };
}

export function isBusinessTelephoneTap(href: string | null, businessPhone: string, privateContext: boolean): boolean {
  return !privateContext && href === `tel:${businessPhone}`;
}
