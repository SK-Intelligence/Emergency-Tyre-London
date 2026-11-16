"use client";

import { useEffect, useRef, useState } from 'react';
import { usePathname } from 'next/navigation';
import { CONSENT_KEY, createGoogleMeasurement, parseConsent, publicMeasurementUrl, type ConsentChoice, type GoogleCommand, type GoogleSettings } from '@/lib/google-measurement';

type GoogleWindow = Window & { dataLayer?: unknown[] };

export function GoogleMeasurement({ settings, publicPaths, canonicalOrigin }: {
  settings: GoogleSettings; publicPaths: readonly string[]; canonicalOrigin: string;
}) {
  const pathname = usePathname();
  const [choice, setChoice] = useState<ConsentChoice | null>(null);
  const [preferencesOpen, setPreferencesOpen] = useState(false);
  const controller = useRef<ReturnType<typeof createGoogleMeasurement> | null>(null);
  useEffect(() => {
    const browser = window as GoogleWindow;
    controller.current = createGoogleMeasurement(settings, {
      command(...args: GoogleCommand) {
        browser.dataLayer ??= [];
        // Google requires an Arguments object rather than a plain array in the dataLayer.
        // eslint-disable-next-line prefer-rest-params -- gtag's documented queue contract uses Arguments.
        function gtag() { browser.dataLayer!.push(arguments); }
        Reflect.apply(gtag, undefined, args);
      },
      load(id) {
        const script = document.createElement('script');
        script.async = true;
        script.src = `https://www.googletagmanager.com/gtag/js?id=${id}`;
        script.referrerPolicy = 'origin';
        document.head.appendChild(script);
      },
    });
    let saved: ConsentChoice | null = null;
    try { saved = parseConsent(localStorage.getItem(CONSENT_KEY)); } catch { /* Blocked storage means no consent. */ }
    setChoice(saved);
    if (saved) controller.current.consent(saved);
    const telephone = (event: MouseEvent) => {
      if (event.target instanceof Element && event.target.closest('a[href^="tel:"]')) controller.current?.telephoneTap();
    };
    document.addEventListener('click', telephone);
    return () => { document.removeEventListener('click', telephone); controller.current = null; };
  }, [settings]);
  useEffect(() => {
    controller.current?.page(publicMeasurementUrl(pathname, publicPaths, canonicalOrigin));
  }, [pathname, publicPaths, canonicalOrigin]);

  const select = (next: ConsentChoice) => {
    try { localStorage.setItem(CONSENT_KEY, next); } catch { /* Choice still applies for this page. */ }
    const withdrawing = choice === 'accepted' && next === 'rejected';
    controller.current?.consent(next);
    setChoice(next);
    setPreferencesOpen(false);
    if (withdrawing) {
      for (const cookie of document.cookie.split(';')) {
        const name = cookie.split('=')[0].trim();
        if (!/^_(ga|gcl)(_|$)/.test(name)) continue;
        for (const domain of ['', location.hostname, `.${location.hostname}`]) {
          document.cookie = `${name}=; Max-Age=0; Path=/; SameSite=Lax${domain ? `; Domain=${domain}` : ''}`;
        }
      }
      window.location.reload();
    }
  };
  return (
    <section aria-label="Measurement preferences" className="mx-auto max-w-6xl px-4 py-5">
      {choice === null || preferencesOpen ? <>
        <h2 className="m-0 text-xl">Optional measurement cookies</h2>
        <p className="mb-3 mt-2 max-w-[65ch]">With your permission, Google helps us measure visits and telephone button taps on public service pages. The phone and callback service work without these cookies. We do not send callback details to Google. You can change your choice here at any time. Read <a href="https://policies.google.com/privacy" className="underline underline-offset-4">Google’s privacy policy</a>.</p>
        <div className="flex flex-wrap gap-3">
          <button type="button" className="min-h-12 rounded-lg border-2 border-ink bg-white px-5 font-extrabold text-ink" onClick={() => select('accepted')}>Accept measurement</button>
          <button type="button" className="min-h-12 rounded-lg border-2 border-ink bg-white px-5 font-extrabold text-ink" onClick={() => select('rejected')}>Reject measurement</button>
        </div>
      </> : <button type="button" className="min-h-12 font-extrabold underline underline-offset-4" onClick={() => setPreferencesOpen(true)}>Cookie preferences</button>}
    </section>
  );
}
