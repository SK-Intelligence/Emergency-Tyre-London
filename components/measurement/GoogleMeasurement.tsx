"use client";

import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { usePathname } from 'next/navigation';
import { createPortal } from 'react-dom';
import { site } from '@/lib/config';
import { BANNER_ID, FOOTER_SLOT_ID, OPTOUT_COOKIE, OPTOUT_HASH, OPTOUT_MAX_AGE, onPrivateFieldsReleased, privateFieldsMounted, readStoredConsent, rejectSaved } from '@/lib/measurement-gate';
import { clearDeferredGaEvents, clearHeldContacts, ctaSource, deferGaEvent, deferLeadOnce, flushDeferredGaEvents, flushHeldContacts, gaEventForHref, holdContact, isContactEvent, isFreshCallbackSuccess, linkLocation, pageContext, setGaEventSink, trackGaEvent, type GbpLinks } from '@/lib/ga-events';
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

/** Google's own off switch: a tag already running sends nothing more, not even while the page reloads. */
function disableGoogle(ga4Id: string) {
  (window as unknown as Record<string, unknown>)[`ga-disable-${ga4Id}`] = true;
}

/** True when this browser can remember a choice. If not, an earlier Reject could be lost, so nothing is sent early. */
function canRememberChoice(): boolean {
  try { localStorage.getItem(CONSENT_KEY); return true; } catch { return false; }
}

function withdrawDocument(reloadRuntime: boolean) {
  clearMeasurementCookies();
  clearDeferredGaEvents();
  clearHeldContacts();
  const url = new URL(location.href);
  // The URL marker takes precedence over an old accepted value even if every storage write fails.
  url.hash = OPTOUT_HASH;
  try { document.cookie = `${OPTOUT_COOKIE}=1; Max-Age=${OPTOUT_MAX_AGE}; Path=/; SameSite=Lax`; } catch { /* The URL marker still denies this document. */ }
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
  const [detailsOpen, setDetailsOpen] = useState(false);
  const [footer, setFooter] = useState<HTMLElement | null>(null);
  const panelRef = useRef<HTMLElement | null>(null);
  // True once this document has seen an accepted choice: losing it later counts as a withdrawal.
  const wasAccepted = useRef(false);
  const focusAfter = useRef<'main' | 'panel' | null>(null);
  useLayoutEffect(() => { setFooter(document.getElementById(FOOTER_SLOT_ID)); }, []);
  // Keep the pre-paint hide rule in step with the stored choice (cleared storage must bring the banner back).
  useEffect(() => {
    // Read storage, not `choice`: on the first effect pass `choice` is still null, and clearing the flag the
    // head script set would flash the banner for returning visitors before the saved choice is applied.
    if (choice === null && readStoredConsent() === null) delete document.documentElement.dataset.consent;
    else document.documentElement.dataset.consent = 'set';
  }, [choice]);
  // Safari forgets a script-written choice after about a week, so the server sets the opt-out cookie too. Runs on every
  // page a rejecting visitor opens, which also covers the reload that follows Reject and renews the six months.
  useEffect(() => {
    if (choice !== 'rejected' || !rejectSaved()) return;
    const request = new AbortController();
    fetch('/api/measurement-optout', { method: 'POST', signal: request.signal }).catch(() => undefined);
    return () => request.abort();
  }, [choice]);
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
    const { ga4Id } = JSON.parse(settingsKey) as GoogleSettings;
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
    setGaEventSink((name, params) => {
      if (controller.current?.event(name, params)) return true;
      // Notice not answered yet: contact taps only, cookie-free. A stored Reject (or opt-out marker) sends nothing.
      if (!isContactEvent(name) || !canRememberChoice() || readStoredConsent() !== null || referrerBlocksLoad(document.referrer, location.origin, publicPathsKey.split('\n'))) return false;
      return controller.current?.signal(name, params) ?? false;
    });
    const gbpLinks = JSON.parse(gbpKey) as GbpLinks;
    const saved = readStoredConsent();
    setChoice(saved);
    if (saved) applyConsent.current(saved);
    // Capture phase so a handler that stops propagation still counts the tap. Passive and non-blocking: never touches
    // the link, so tel: and wa.me navigation proceed untouched.
    const contact = (event: MouseEvent) => {
      if (!(event.target instanceof Element)) return;
      const inChat = privateFieldsMounted();
      const link = event.target.closest('a[href]');
      const name = link ? gaEventForHref(link.getAttribute('href'), businessPhone, !inChat && Boolean(event.target.closest('form, [role="dialog"], dialog')), gbpLinks) : null;
      if (!link || !name) return;
      const params = { link_location: linkLocation(link), cta_source: ctaSource(link), ...pageContext(location.pathname) };
      // Call and WhatsApp taps inside the open chat also wait until it closes.
      if (inChat) { if (name === 'call_click' || name === 'whatsapp_click') holdContact(name, params); return; }
      // This tap opens the in-page chat, so before an answer it waits until the chat closes and Google may start.
      if (name === 'message_team_click' && readStoredConsent() === null && !browser.__etlGoogleLoaded) holdContact(name, params);
      else trackGaEvent(name, params);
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
    if (saved === 'accepted') wasAccepted.current = true;
    const reconcile = () => {
      const current = readStoredConsent();
      if (current === 'accepted') wasAccepted.current = true;
      // A tag started cookie-free may stay while the notice is unanswered; a lost or rejected choice removes it.
      const withdraw = browser.__etlGoogleLoaded && (current === 'rejected' || (current === null && wasAccepted.current));
      if (withdraw) disableGoogle(ga4Id); // before the consent update below, so the tag cannot answer it
      // Even an unmeasured private document must discard an earlier accepted controller state.
      applyConsent.current(current ?? 'rejected');
      setChoice(current);
      if (withdraw) withdrawDocument(true);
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
          if (browser.__etlGoogleLoaded) disableGoogle(ga4Id);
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
  }, [settingsKey, businessPhone, gbpKey, publicPathsKey]);
  useEffect(() => {
    // A #help URL stays unmeasured: sync waits for the sheet to close.
    const sync = () => {
      if (location.hash === '#help') return;
      const current = readStoredConsent();
      applyConsent.current(current ?? 'rejected');
      setChoice(current);
      controller.current?.page(publicMeasurementUrl(pathname, publicPaths, canonicalOrigin), location.search);
      flushDeferredGaEvents();
      flushHeldContacts();
    };
    sync();
    return onPrivateFieldsReleased(sync);
  }, [pathname, publicPathsKey, canonicalOrigin]); // eslint-disable-line react-hooks/exhaustive-deps -- publicPaths is read through its content key

  // The focused button unmounts on a choice: hand focus to the page, or to the panel when the footer link opens it.
  useEffect(() => {
    const target = focusAfter.current;
    if (!target) return;
    if (target === 'main') {
      const main = document.getElementById('main');
      if (main) { if (!main.hasAttribute('tabindex')) main.setAttribute('tabindex', '-1'); main.focus({ preventScroll: true }); }
    } else if (preferencesOpen) panelRef.current?.querySelector<HTMLElement>('h2')?.focus();
    else return;
    focusAfter.current = null;
  }, [choice, preferencesOpen]);

  const select = (next: ConsentChoice) => {
    focusAfter.current = 'main';
    if (next === 'rejected' && (window as GoogleWindow).__etlGoogleLoaded) disableGoogle(settingsProp.ga4Id);
    try { localStorage.setItem(CONSENT_KEY, next); } catch { /* Choice still applies for this page. */ }
    applyConsent.current(next);
    setChoice(next);
    setPreferencesOpen(false);
    if (next === 'rejected') { clearDeferredGaEvents(); consentChannel.current?.postMessage('withdraw'); withdrawDocument(Boolean((window as GoogleWindow).__etlGoogleLoaded)); }
    else if (next === 'accepted') {
      wasAccepted.current = true;
      document.cookie = `${OPTOUT_COOKIE}=; Max-Age=0; Path=/; SameSite=Lax`;
      if (location.hash === OPTOUT_HASH) history.replaceState(null, '', location.pathname + location.search);
    }
  };
  const buttonClass = 'min-h-12 min-w-0 rounded-lg border-2 border-white bg-white px-2 text-base font-extrabold leading-tight text-ink hover:bg-surface sm:px-5';

  // First visit on a public page: fixed to the bottom, directly above the phone call bar
  // (globals.css). Private form and dispatcher pages keep it in the page flow so it never covers a field or button.
  // Vercel's hourly rebuild of the home page renders it as `/index`: treat that as `/`, or the server HTML would carry
  // the in-flow notice and hydration would fail.
  const ask = site.analytics.askConsent;
  const docked = choice === null && publicPaths.includes(pathname === '/index' ? '/' : pathname);
  // Compact on a 390px phone so the hero's Call and Message actions stay clear of it:
  // title and a 48px details toggle share one row, Accept and Reject sit side by side, 8px between every target.
  // Blue is used nowhere else on the site, so it reads as a notice and not as page content.
  const panel = (
    <section ref={panelRef} id={choice === null ? BANNER_ID : undefined} aria-label="Measurement preferences" data-docked={docked || undefined} className={`dark-band border-ink bg-consent px-4 py-2 text-white md:px-6 md:py-3 ${docked ? 'consent-docked border-t-2' : 'border-b-2'}`}>
      <div className="mx-auto max-w-6xl">
        <div className="flex items-center justify-between gap-2">
          <div className="flex min-w-0 items-center gap-2">
            <svg viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="shrink-0">
              <path d="M12 2.5a9.5 9.5 0 1 0 9.5 9.5 4 4 0 0 1-4.5-4.5A4 4 0 0 1 12 2.5z" />
              <path d="M8.5 9h.01M8 14.5h.01M13 12.5h.01M14.5 17h.01" strokeWidth="3" />
            </svg>
            <h2 tabIndex={-1} className="m-0 text-[0.9375rem] font-extrabold leading-tight md:text-base">Cookies: OK to measure visits?</h2>
          </div>
          <button
            type="button"
            className="min-h-12 min-w-12 shrink-0 rounded-lg px-2 text-sm font-bold underline underline-offset-4"
            aria-expanded={detailsOpen}
            aria-controls="measurement-details"
            onClick={() => setDetailsOpen((open) => !open)}
          >
            {detailsOpen ? 'Hide details' : 'Details'}
          </button>
        </div>
        <div className="mt-2 grid grid-cols-[repeat(auto-fit,minmax(min(100%,9rem),1fr))] gap-2 sm:flex sm:flex-wrap">
          <button type="button" className={buttonClass} onClick={() => select('accepted')}>Accept cookies <span className="whitespace-nowrap text-sm">(recommended)</span></button>
          <button type="button" className={buttonClass} onClick={() => select('rejected')}>Reject cookies</button>
        </div>
        <div id="measurement-details" hidden={!detailsOpen} className="mt-2 max-w-[72ch] text-sm">
            <p className="m-0">{ask ? 'With your permission, ' : 'Unless you press Reject, '}Google Analytics and Google Ads use cookies and visit and ad-click data to measure how people use our site and which ads lead to enquiries. You can still call us, use WhatsApp or message the team.</p>
            {ask ? <p className="mb-0 mt-2">Until you choose, if you tap to call, WhatsApp, email or message us, Google’s tag loads on that page. It sets no cookies. It sends Google the tap, page views and other activity on that page, the page address (including the ad click ID if you came from an ad), the site you came from, and your browser and screen details. Google also sees your IP address, and may use cookies it has already set to check for spam and fraud. Press Reject and we send Google nothing more.</p> : null}
            <p className="mb-0 mt-2">We share visit and ad-click data, including online identifiers, with Google to measure public page visits, taps on phone, WhatsApp, message and Google links, use of prices, coverage, tyre-size and location-sharing links, FAQ openings, and whether a callback request was started or sent. We use this information for measurement without personalised advertising or sharing callback details with Google. You can change your choice through Cookie preferences in the footer. Read <a href="https://policies.google.com/privacy" className="underline underline-offset-4">Google’s privacy policy</a>, <a href="https://policies.google.com/technologies/partner-sites" className="underline underline-offset-4">how Google uses this data</a> and <a href="/privacy" className="underline underline-offset-4">our privacy notice</a>.</p>
        </div>
      </div>
    </section>
  );

  if (choice === null) return ask ? panel : null;

  if (!footer) return null;
  return createPortal(preferencesOpen ? panel : (
    <section aria-label="Measurement preferences">
      <button type="button" className="min-h-12 font-extrabold underline underline-offset-4" onClick={() => { focusAfter.current = 'panel'; setPreferencesOpen(true); }}>Cookie preferences</button>
    </section>
  ), footer);
}
