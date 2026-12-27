// /privacy: registered, linked, names the controller and the ICO, and never carries the street address or a secret.
import { describe, expect, it } from 'vitest';
import * as React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { site } from '@/lib/config';
import { registeredOffice } from '@/lib/registered-office';
import { allPages, privacyMeta } from '@/lib/routes';
import sitemap from '@/app/sitemap';

// Vitest compiles JSX with the classic runtime; give it React without touching vitest.config.ts.
(globalThis as unknown as { React: typeof React }).React = React;

async function html(): Promise<string> {
  const { default: Page } = await import('@/app/privacy/page');
  return renderToStaticMarkup(Page()).replace(/&#x27;/g, "'");
}

describe('/privacy', () => {
  it('is a registered page, in the sitemap, with the agreed title and canonical', async () => {
    expect(allPages.some((p) => p.path === '/privacy')).toBe(true);
    expect(sitemap().some((s) => s.url.endsWith('/privacy'))).toBe(true);
    expect(privacyMeta.title).toBe('Privacy notice | 247 Emergency Tyres London');
    const { metadata } = await import('@/app/privacy/page');
    expect(metadata.alternates?.canonical).toBe('/privacy');
  });

  it('names the controller, the data-request email, the ICO and the update date', async () => {
    const h = await html();
    expect(h).toContain(site.legalName!);
    expect(h).toContain(site.companyNo!);
    expect(h).toContain('help@emergencytyrelondon.co.uk');
    expect(h).toContain(site.phone.display);
    expect(h).toContain('https://ico.org.uk');
    expect(h).toContain('0303 123 1113');
    expect(h).toContain('Last updated 27 December 2026');
    expect(h).toContain('Cookie preferences');
    expect(h).toContain('reply STOP');
    expect(h).toContain('user-level data for up to 14 months');
    expect(h).not.toContain('OWNER TO CONFIRM');
    expect(h).toContain('etl-measurement-consent-v1');
    expect(h).toContain(`company-information.service.gov.uk/company/${site.companyNo}`);
  });

  it('explains shared location: postcodes.io, map tiles and the dispatch alert', async () => {
    const h = await html();
    expect(h).toContain('Your location when you share it');
    expect(h).toContain('postcodes.io receives the coordinates, not your IP address');
    expect(h).toContain('OpenStreetMap, which provides the map on the tracking page and the location preview.');
    expect(h).toContain('postcodes.io, which tells our server the nearest postcode to a shared location.');
    expect(h).toContain('in the chat, on the call-back form or on the Send location page');
    expect(h).toContain('a note that you moved the pin');
    expect(h).toMatch(/Our dispatcher, as a Google Maps link[^<]*goes by WhatsApp or email/);
  });

  it('explains payments: Revolut, the AI services and what they never receive', async () => {
    const h = await html();
    expect(h).toContain('Payments to us');
    expect(h).toContain('Revolut, which provides our business account, if you pay us.');
    expect(h).toContain('Anthropic (Claude), OpenAI (GPT) and Google (Gemini), whose AI services may help us sort payments');
    expect(h).toContain('we do not send them your account number, sort code or card number');
    expect(h).toContain('payment records normally 6 years');
  });

  it('never prints the registered-office street address', async () => {
    const h = await html();
    expect(registeredOffice).not.toBeNull();
    for (const part of [registeredOffice!.streetAddress, registeredOffice!.postalCode, 'Wills Crescent']) {
      expect(h.toLowerCase()).not.toContain(part.toLowerCase());
    }
  });

  it('carries no secret-looking value or env var content', async () => {
    const h = await html();
    expect(h).not.toMatch(/Bearer\s|re_[A-Za-z0-9]{10,}|EAA[A-Za-z0-9]{20,}|sk_(live|test)_|-----BEGIN/);
    for (const name of ['RESEND_API_KEY', 'WHATSAPP_TOKEN', 'IP_HASH_SALT', 'UPSTASH', 'SIGNING_SECRET']) {
      expect(h).not.toContain(name);
    }
  });

  it('is linked from the footer, the measurement banner and the call-back form', async () => {
    const { readFileSync } = await import('node:fs');
    for (const f of ['components/layout/Footer.tsx', 'components/measurement/GoogleMeasurement.tsx', 'app/call-me-back/page.tsx', 'components/quick-help/ChatSteps.tsx']) {
      expect(readFileSync(f, 'utf8'), f).toContain('/privacy');
    }
  });
});
