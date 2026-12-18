"use client";

import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { usePathname } from 'next/navigation';
import { OPTOUT_COOKIE, OPTOUT_HASH, onPrivateFieldsReleased, privateFieldsMounted, readStoredConsent } from '@/lib/measurement-gate';
import { clearDeferredGaEvents, ctaSource, deferGaEvent, deferLeadOnce, flushDeferredGaEvents, gaEventForHref, isFreshCallbackSuccess, linkLocation, pageContext, setGaEventSink, trackGaEvent, type GbpLinks } from '@/lib/ga-events';
import { CONSENT_KEY, createGoogleMeasurement, publicMeasurementUrl, referrerBlocksLoad, type ConsentChoice, type GoogleCommand, type GoogleSettings } from '@/lib/google-measurement';

type GoogleWindow = Window & { dataLayer?: unknown[]; __etlGoogleLoaded?: boolean };
// Suppress the destination subtree before a client navigation can mount private form fields.
// All ordinary callback links already use document navigation; this fails closed for future SPA links.
export function MeasurementBoundary({ children, publicPaths }: { children: ReactNode; publicPaths: readonly string[] }) {
  const path = usePathname();
  const previousPath = useRef(path);
  const changedPrivacyBoundary = publicPaths.includes(previousPath.current) !== publicPaths.includes(path);
  const mustReload = changedPrivacyBoundary || (typeof window !== 'undefined' && Boolean((window as GoogleWindow).__etlGoogleLoaded) && !publicPaths.includes(path));
  useLayoutEffect(() => {
    if (mustReload) window.location.replace(window.location.href);
    else previousPath.current = path;
  }, [mustReload, path]);
  return mustReload ? null : children;
}

function clearMeasurementCookies() {
  try {
    for (const cookie of document.cookie.split(';')) {
      const name = cookie.split('=')[0].trim();
      if (!/^_(ga|gcl)(_|$)/.test(name)) continue;
      for (const domain of ['', location.hostname, `.${location.hostname}`]) {
        document.cookie = `${name}=; Max-Age=0; Path=/; SameSite=Lax${domain ? `; Domain=${domain}` : ''}`;
      }
    }
  } catch { /* Withdrawal navigation must still run if cookie access is blocked. */ }
}

function withdrawDocument(reloadRuntime: boolean) {
  clearMeasurementCookies();
  clearDeferredGaEvents();
  const url = new URL(location.href);
  // The URL marker takes precedence over an old accepted value even if every storage write fails.
  url.hash = OPTOUT_HASH;
  try { document.cookie = `${OPTOUT_COOKIE}=1; Max-Age=15552000; Path=/; SameSite=Lax`; } catch { /* The URL marker still denies this document. */ }
  history.replaceState(null, '', url.href);
  // Only an already loaded Google runtime needs a new document; untouched private forms stay in place.
  if (reloadRuntime) window.location.reload();
}

export function GoogleMeasurement({ settings: settingsProp, publicPaths, canonicalOrigin, businessPhone, gbp = null }: {
  settings: GoogleSettings; businessPhone: string; publicPaths: readonly string[]; canonicalOrigin: string; gbp?: GbpLinks;
}) {
  // A client navigation re-serialises the server props into new objects; a changed identity must not rebuild the
  // controller (that would re-run the whole tag init on an already loaded document), so key the effect on content.
  const settingsKey = JSON.stringify(settingsProp);
  const publicPathsKey = publicPaths.join('\n');
  const gbpKey = JSON.stringify(gbp);
  const pathname = usePathname();
  const [choice, setChoice] = useState<ConsentChoice | null>(null);
  const [preferencesOpen, setPreferencesOpen] = useState(false);
  const consentChannel = useRef<BroadcastChannel | null>(null);
  const controller = useRef<ReturnType<typeof createGoogleMeasurement> | null>(null);
  // Accepted consent is held back while private callback fields are mounted; release replays it.
  const applyConsent = useRef((choice: ConsentChoice) => { void choice; });
  applyConsent.current = (choice) => {
    if (choice === 'accepted' && (privateFieldsMounted() || referrerBlocksLoad(document.referrer, location.origin, publicPaths))) return;
    controller.current?.consent(choice);
  };
  useEffect(() => {
    const browser = window as GoogleWindow;
    controller.current = createGoogleMeasurement(JSON.parse(settingsKey) as GoogleSettings, {
      command(...args: GoogleCommand) {
        browser.dataLayer ??= [];
        // Google requires an Arguments object rather than a plain array in the dataLayer.
        // eslint-disable-next-line prefer-rest-params -- gtag's documented queue contract uses Arguments.
        function gtag() { browser.dataLayer!.push(arguments); }
        Reflect.apply(gtag, undefined, args);
      },
      load(id, landingUrl) {
        browser.__etlGoogleLoaded = true;
        // Enhanced Measurement reads the document URL for its first page_view: leave only click ids and utm_* there.
        const target = new URL(landingUrl);
        const clean = target.pathname + target.search + location.hash;
        // Latent risk: keeping Next's state means its router canonicalUrl still holds the pre-clean URL, so a later
        // router.refresh/replace or server action could write that URL back. No public page calls those
        // (tests/measurement-router-calls.test.ts guards it), so the cleaned URL cannot be undone.
        // Keep the existing state: this can run before Next patches replaceState, and a null state makes Next ignore Back to this entry.
        if (clean !== location.pathname + location.search + location.hash) history.replaceState(history.state, '', clean);
        const script = document.createElement('script');
        script.async = true;
        script.src = `https://www.googletagmanager.com/gtag/js?id=${id}`;
        script.referrerPolicy = 'origin';
        document.head.appendChild(script);
      },
    });
    setGaEventSink((name, params) => controller.current?.event(name, params) ?? false);
    const gbpLinks = JSON.parse(gbpKey) as GbpLinks;
    const saved = readStoredConsent();
    setChoice(saved);
    if (saved) applyConsent.current(saved);
    // Capture phase so a handler that stops propagation still counts the tap. Passive and non-blocking: never touches
    // the link, so tel: and wa.me navigation proceed untouched.
    const contact = (event: MouseEvent) => {
      if (privateFieldsMounted() || !(event.target instanceof Element)) return;
      const link = event.target.closest('a[href]');
      const name = link ? gaEventForHref(link.getAttribute('href'), businessPhone, Boolean(event.target.closest('form, [role="dialog"], dialog')), gbpLinks) : null;
      if (link && name) trackGaEvent(name, { link_location: linkLocation(link), cta_source: ctaSource(link), ...pageContext(location.pathname) });
    };
    const faqOpen = (event: Event) => {
      const el = event.target;
      if (!(el instanceof HTMLDetailsElement) || !el.open || !el.hasAttribute('data-ga-faq')) return;
      trackGaEvent('faq_open', { link_location: linkLocation(el), ...pageContext(location.pathname) });
    };
    // Call-back milestones on the private form pages: only the event name is remembered (never a field or value),
    // and only with consent already accepted; flushDeferredGaEvents sends it from the next public page.
    let formStarted = false;
    const formStart = (event: Event) => {
      if (formStarted || !(event.target instanceof Element) || !event.target.matches('input, select, textarea') || !event.target.closest('form[action="/api/callback"]')) return;
      formStarted = true;
      deferGaEvent('form_start');
    };
    const navigation = performance.getEntriesByType?.('navigation')[0] as PerformanceNavigationTiming | undefined;
    if (isFreshCallbackSuccess(location.pathname, location.search, document.referrer, navigation?.type, location.origin)) deferLeadOnce(location.search);
    const reconcile = () => {
      const current = readStoredConsent();
      // Even an unmeasured private document must discard an earlier accepted controller state.
      applyConsent.current(current ?? 'rejected');
      setChoice(current);
      if (browser.__etlGoogleLoaded && current !== 'accepted') withdrawDocument(true);
    };
    const storage = (event: StorageEvent) => { if (event.key === CONSENT_KEY || event.key === null) reconcile(); };
    const pageHide = () => { if (browser.__etlGoogleLoaded) controller.current?.consent('rejected'); };
    const pageShow = (event: PageTransitionEvent) => {
      if (event.persisted && browser.__etlGoogleLoaded) {
        if (readStoredConsent() === 'accepted') window.location.reload(); else { reconcile(); }
      } else reconcile();
    };
    if (typeof BroadcastChannel !== 'undefined') {
      consentChannel.current = new BroadcastChannel(CONSENT_KEY);
      consentChannel.current.onmessage = (event) => {
        if (event.data === 'withdraw') {
          controller.current?.consent('rejected');
          setChoice('rejected');
          setPreferencesOpen(false);
          withdrawDocument(Boolean(browser.__etlGoogleLoaded));
        }
      };
    }
    document.addEventListener('click', contact, { capture: true, passive: true });
    // Middle-click opens a link in a new tab without a click event.
    const auxContact = (event: MouseEvent) => { if (event.button === 1) contact(event); };
    document.addEventListener('auxclick', auxContact, { capture: true, passive: true });
    document.addEventListener('toggle', faqOpen, { capture: true, passive: true });
    document.addEventListener('focusin', formStart, { capture: true, passive: true });
    window.addEventListener('focus', reconcile);
    window.addEventListener('storage', storage);
    window.addEventListener('pagehide', pageHide);
    window.addEventListener('pageshow', pageShow);
    return () => {
      document.removeEventListener('click', contact, { capture: true });
      document.removeEventListener('auxclick', auxContact, { capture: true });
      document.removeEventListener('toggle', faqOpen, { capture: true });
      document.removeEventListener('focusin', formStart, { capture: true });
      setGaEventSink(null);
      consentChannel.current?.close();
      consentChannel.current = null;
      window.removeEventListener('focus', reconcile);
      window.removeEventListener('storage', storage);
      window.removeEventListener('pagehide', pageHide);
      window.removeEventListener('pageshow', pageShow);
      controller.current = null;
    };
  }, [settingsKey, businessPhone, gbpKey]);
  useEffect(() => {
    // A #help URL stays unmeasured: sync waits for the sheet or the callback redirect.
    const sync = () => {
      if (location.hash === '#help') return;
      const current = readStoredConsent();
      applyConsent.current(current ?? 'rejected');
      setChoice(current);
      controller.current?.page(publicMeasurementUrl(pathname, publicPaths, canonicalOrigin), location.search);
      flushDeferredGaEvents();
    };
    sync();
    return onPrivateFieldsReleased(sync);
  }, [pathname, publicPathsKey, canonicalOrigin]); // eslint-disable-line react-hooks/exhaustive-deps -- publicPaths is read through its content key

  const select = (next: ConsentChoice) => {
    try { localStorage.setItem(CONSENT_KEY, next); } catch { /* Choice still applies for this page. */ }
    applyConsent.current(next);
    setChoice(next);
    setPreferencesOpen(false);
    if (next === 'rejected') { clearDeferredGaEvents(); consentChannel.current?.postMessage('withdraw'); withdrawDocument(Boolean((window as GoogleWindow).__etlGoogleLoaded)); }
    else if (next === 'accepted') {
      document.cookie = `${OPTOUT_COOKIE}=; Max-Age=0; Path=/; SameSite=Lax`;
      if (location.hash === OPTOUT_HASH) history.replaceState(null, '', location.pathname + location.search);
    }
  };
  return (
    <section aria-label="Measurement preferences" className="mx-auto max-w-6xl px-4 py-5">
      {choice === null || preferencesOpen ? <>
        <h2 className="m-0 text-xl">Optional measurement cookies</h2>
        <p className="mb-3 mt-2 max-w-[65ch]">With your permission, Google Analytics and Google Ads set optional cookies and we share visit and ad-click data (such as online identifiers) with Google to measure public-page visits, taps on our phone, WhatsApp, message, Google review and Google profile links, clicks on prices, coverage, tyre-size and location-sharing links, and openings of FAQs, whether a call-back request was started or sent, and which Google ads led to them. This does not allow personalised advertising. The phone and callback service work without these cookies. We do not send callback details to Google. You can change your choice here at any time. Read <a href="https://policies.google.com/privacy" className="underline underline-offset-4">Google’s privacy policy</a> and <a href="https://policies.google.com/technologies/partner-sites" className="underline underline-offset-4">how Google uses this data</a>, or <a href="/privacy" className="underline underline-offset-4">our privacy notice</a>.</p>
        <div className="flex flex-wrap gap-3">
          <button type="button" className="min-h-12 rounded-lg border-2 border-ink bg-white px-5 font-extrabold text-ink" onClick={() => select('accepted')}>Accept measurement</button>
          <button type="button" className="min-h-12 rounded-lg border-2 border-ink bg-white px-5 font-extrabold text-ink" onClick={() => select('rejected')}>Reject measurement</button>
        </div>
      </> : <button type="button" className="min-h-12 font-extrabold underline underline-offset-4" onClick={() => setPreferencesOpen(true)}>Cookie preferences</button>}
    </section>
  );
}
