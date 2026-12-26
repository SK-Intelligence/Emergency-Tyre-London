import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { clearDeferredGaEvents, clearHeldContacts, ctaSource, deferGaEvent, deferLeadOnce, flushDeferredGaEvents, flushHeldContacts, gaEventForHref, holdContact, isFreshCallbackSuccess, linkLocation, pageContext, scrubParams, setGaEventSink, trackGaEvent } from '@/lib/ga-events';
import { setSheetMounted } from '@/lib/measurement-gate';
import { site } from '@/lib/config';
import { createGoogleMeasurement, type GoogleCommand } from '@/lib/google-measurement';

const settings = { enabled: true, accountReviewed: true, ga4Id: 'G-TEST12345', adsId: '' };
const publicUrl = 'https://emergencytyrelondon.co.uk/mobile-tyre-fitting/harrow';
const setup = () => {
  const command = vi.fn<(...args: GoogleCommand) => void>();
  const measurement = createGoogleMeasurement(settings, { command, load: vi.fn() });
  setGaEventSink((name, params) => measurement.event(name, params));
  const events = () => command.mock.calls.filter((call) => call[0] === 'event' && call[1] !== 'page_view');
  return { command, measurement, events };
};
const at = (pathname: string) => vi.stubGlobal('location', { pathname });

afterEach(() => { setGaEventSink(null); vi.unstubAllGlobals(); });

describe('consent-gated GA4 contact events', () => {
  it('sends nothing before consent, after rejection, or without a loaded public page', () => {
    at('/prices');
    const { measurement, events } = setup();
    trackGaEvent('call_click');
    measurement.page(publicUrl);
    trackGaEvent('call_click');
    measurement.consent('rejected');
    trackGaEvent('whatsapp_click');
    expect(events()).toEqual([]);
  });

  it('sends nothing without a registered sink (no queueing)', () => {
    at('/prices');
    trackGaEvent('call_click');
    const { measurement, events } = setup();
    measurement.page(publicUrl);
    measurement.consent('accepted');
    expect(events()).toEqual([]);
  });

  it('fires with consent using beacon transport and only scrubbed params', () => {
    at('/mobile-tyre-fitting/harrow');
    const { measurement, events } = setup();
    measurement.page(publicUrl);
    measurement.consent('accepted');
    trackGaEvent('call_click', { link_location: 'header' });
    trackGaEvent('whatsapp_click');
    expect(events()).toEqual([
      ['event', 'call_click', { page_location: publicUrl, page_referrer: '', send_to: ['G-TEST12345'], link_location: 'header', transport_type: 'beacon' }],
      ['event', 'whatsapp_click', { page_location: publicUrl, page_referrer: '', send_to: ['G-TEST12345'], transport_type: 'beacon' }],
    ]);
    expect(JSON.stringify(events())).not.toMatch(/tel:|\+44|wa\.me|\?/);
  });

  it('stops after consent is withdrawn', () => {
    at('/prices');
    const { measurement, events } = setup();
    measurement.page(publicUrl);
    measurement.consent('accepted');
    measurement.consent('rejected');
    trackGaEvent('call_click');
    expect(events()).toEqual([]);
  });

  it('skips private /q/, /drive/, /track/ and /send-location pages even when loaded', () => {
    const { measurement, events } = setup();
    measurement.page(publicUrl);
    measurement.consent('accepted');
    for (const path of ['/q/abc', '/drive/abc', '/track/abc', '/send-location']) { at(path); trackGaEvent('call_click'); }
    expect(events()).toEqual([]);
  });

  it('sends nothing while private callback fields are mounted', () => {
    at('/prices');
    const { measurement, events } = setup();
    measurement.page(publicUrl);
    measurement.consent('accepted');
    setSheetMounted(true);
    trackGaEvent('call_click');
    setSheetMounted(false);
    expect(events()).toEqual([]);
    trackGaEvent('call_click');
    expect(events()).toHaveLength(1);
  });

  const phone = '+447882375227';
  it('counts call_click only for the business number outside forms and dialogs', () => {
    expect(gaEventForHref(`tel:${phone}`, phone, false)).toBe('call_click');
    expect(gaEventForHref(`TEL:${phone}`, phone, false)).toBe('call_click');
    expect(gaEventForHref(` tel:+44 7882 375227 `, phone, false)).toBe('call_click');
    expect(gaEventForHref(`tel:${phone}`, phone, true)).toBeNull();
    expect(gaEventForHref('tel:999', phone, false)).toBeNull();
    expect(gaEventForHref('tel:+442079460123', phone, false)).toBeNull();
    expect(gaEventForHref('https://wa.me/447882375227?text=hi', phone, false)).toBe('whatsapp_click');
    expect(gaEventForHref('https://api.whatsapp.com/send?phone=1', phone, false)).toBe('whatsapp_click');
    expect(gaEventForHref('https://wa.me.evil.io/x', phone, false)).toBeNull();
    expect(gaEventForHref('/prices', phone, false)).toBe('view_prices_click');
    expect(gaEventForHref('/mobile-tyre-fitting#areas', phone, false)).toBe('check_coverage_click');
    expect(gaEventForHref('/find-my-tyre-size', phone, false)).toBe('tyre_size_guide_click');
    expect(gaEventForHref('/send-location?from=%2Fcontact', phone, false)).toBe('send_location_click');
    expect(gaEventForHref('/send-location', phone, true)).toBeNull();
    expect(gaEventForHref('/prices/other', phone, false)).toBeNull();
    expect(gaEventForHref('//example.test/prices', phone, false)).toBeNull();
    expect(gaEventForHref(null, phone, false)).toBeNull();
  });

  it('labels link regions from a fixed allow-list only', () => {
    const link = (region: { tagName: string; role?: string } | null) => ({
      closest: () => region && { tagName: region.tagName, matches: (q: string) => q.includes('dialog') && (region.role === 'dialog' || region.tagName === 'DIALOG') },
    }) as unknown as Element;
    expect(linkLocation(link({ tagName: 'HEADER' }))).toBe('header');
    expect(linkLocation(link({ tagName: 'FOOTER' }))).toBe('footer');
    expect(linkLocation(link({ tagName: 'DIV', role: 'dialog' }))).toBe('dialog');
    expect(linkLocation(link({ tagName: 'DIALOG' }))).toBe('dialog');
    expect(linkLocation(link({ tagName: 'SECTION' }))).toBeUndefined();
    expect(linkLocation(link(null))).toBeUndefined();
  });
});

describe('conversion event coverage and params', () => {
  const phone = '+447882375227';
  const gbp = { profileUrl: 'https://www.google.com/maps?cid=5951470832207905718', reviewUrl: 'https://g.page/r/CbbD2Yww35dSEBM/review' };

  it('maps message, review and Google profile links, never inside forms or dialogs', () => {
    expect(gaEventForHref('/call-me-back?from=%2Fprices', phone, false, gbp)).toBe('message_team_click');
    expect(gaEventForHref('/call-me-back', phone, false, gbp)).toBe('message_team_click');
    expect(gaEventForHref('/call-me-back/sent?state=paged', phone, false, gbp)).toBeNull();
    expect(gaEventForHref('/call-me-back?from=%2F', phone, true, gbp)).toBeNull();
    expect(gaEventForHref(gbp.reviewUrl, phone, false, gbp)).toBe('review_link_click');
    expect(gaEventForHref('/review', phone, false, gbp)).toBeNull(); // no on-site link uses the /review redirect
    expect(gaEventForHref(gbp.reviewUrl, phone, false, null)).toBeNull();
    expect(gaEventForHref(gbp.profileUrl, phone, false, gbp)).toBe('gbp_click');
    expect(gaEventForHref('https://maps.app.goo.gl/abc', phone, false, null)).toBe('gbp_click');
    expect(gaEventForHref('https://www.google.com/search?q=x', phone, false, gbp)).toBeNull();
  });

  it('derives page type and slug from route shapes only', () => {
    expect(pageContext('/')).toEqual({ page_type: 'home' });
    expect(pageContext('/mobile-tyre-fitting')).toEqual({ page_type: 'areas_index' });
    expect(pageContext('/mobile-tyre-fitting/harrow')).toEqual({ page_type: 'area', content_slug: 'harrow' });
    expect(pageContext('/emergency-tyre/m25/j1a-j5')).toEqual({ page_type: 'm25', content_slug: 'j1a-j5' });
    expect(pageContext('/services/puncture-repair')).toEqual({ page_type: 'service', content_slug: 'puncture-repair' });
    expect(pageContext('/tyre-size-guide')).toEqual({ page_type: 'tyre_size_guide' });
    expect(pageContext('/a/b/c')).toEqual({ page_type: 'other' });
  });

  it('scrubs params to allow-listed slug tokens (no numbers, URLs, free text or PII)', () => {
    expect(scrubParams({ cta_source: 'hero', page_type: 'area', content_slug: 'harrow' })).toEqual({ cta_source: 'hero', page_type: 'area', content_slug: 'harrow' });
    const dirty = { cta_source: '07882375227', page_type: 'https://x.y/', content_slug: 'John Smith', form_name: 'tw3 2jf', link_location: 'a@b.c' };
    expect(scrubParams(dirty)).toEqual({});
    expect(scrubParams({ phone: '+447882375227', postcode: 'TW3' } as never)).toEqual({});
  });

  it('labels the CTA block from data-cta markers, else the region', () => {
    const el = (marker: string | null, region: string | null, inHeader = false) => ({
      closest: (q: string) => {
        if (q === '[data-cta]') return marker ? { getAttribute: () => marker } : null;
        if (q === 'header') return inHeader ? {} : null;
        return region ? { tagName: region.toUpperCase(), matches: () => false } : null;
      },
    }) as unknown as Element;
    expect(ctaSource(el('hero', 'main'))).toBe('hero');
    expect(ctaSource(el('sticky', null))).toBe('sticky');
    expect(ctaSource(el('page_cta', 'main'))).toBe('page_cta');
    expect(ctaSource(el('evil', 'footer'))).toBe('footer');
    expect(ctaSource(el(null, 'nav', true))).toBe('header');
    expect(ctaSource(el(null, 'main'))).toBe('body');
  });

  it('sends click params with page context through the consent-gated controller', () => {
    at('/mobile-tyre-fitting/harrow');
    const { measurement, events } = setup();
    measurement.page(publicUrl);
    measurement.consent('accepted');
    expect(trackGaEvent('message_team_click', { cta_source: 'hero', link_location: 'main', ...pageContext('/mobile-tyre-fitting/harrow') })).toBe(true);
    expect(events()).toEqual([[
      'event', 'message_team_click',
      { page_location: publicUrl, page_referrer: '', send_to: ['G-TEST12345'], link_location: 'main', cta_source: 'hero', page_type: 'area', content_slug: 'harrow', transport_type: 'beacon' },
    ]]);
  });
});

describe('deferred call-back milestones (form_start, generate_lead)', () => {
  let session: Map<string, string>;
  let consent: string | null;
  beforeEach(() => {
    session = new Map(); consent = 'accepted';
    vi.stubGlobal('sessionStorage', { getItem: (k: string) => session.get(k) ?? null, setItem: (k: string, v: string) => void session.set(k, v), removeItem: (k: string) => void session.delete(k) });
    vi.stubGlobal('localStorage', { getItem: () => consent });
    vi.stubGlobal('document', { cookie: '' });
  });
  const stubLocation = (pathname: string) => vi.stubGlobal('location', { pathname, hash: '' });

  it('remembers only the event name, and only with consent already accepted', () => {
    stubLocation('/call-me-back/sent');
    const analytics = site.analytics as { askConsent: boolean };
    const live = analytics.askConsent;
    try {
      analytics.askConsent = true;
      for (consent of [null, 'rejected']) {
        deferGaEvent('generate_lead');
        expect(session.size).toBe(0);
      }
    } finally { analytics.askConsent = live; }
    consent = 'accepted';
    deferGaEvent('generate_lead');
    deferGaEvent('generate_lead');
    deferGaEvent('form_start');
    expect([...session.values()]).toEqual(['["generate_lead","form_start"]']);
  });

  it('flushes once on the next loaded public page, with no PII', () => {
    stubLocation('/call-me-back');
    deferGaEvent('form_start');
    deferGaEvent('generate_lead');
    const { measurement, events } = setup();
    flushDeferredGaEvents();
    expect(events()).toEqual([]);
    expect(session.size).toBe(1);
    stubLocation('/');
    measurement.page('https://emergencytyrelondon.co.uk/');
    measurement.consent('accepted');
    flushDeferredGaEvents();
    flushDeferredGaEvents();
    expect(events().map((call) => call[1])).toEqual(['form_start', 'generate_lead']);
    expect(events()[1][2]).toEqual({ page_location: 'https://emergencytyrelondon.co.uk/', page_referrer: '', send_to: ['G-TEST12345'], form_name: 'callback', transport_type: 'beacon' });
    expect(session.size).toBe(0);
  });

  it('counts generate_lead once per submission (state+id), and email once per session', () => {
    stubLocation('/call-me-back/sent');
    const pending = () => JSON.parse(session.get('etl-ga-pending-v1') ?? '[]') as string[];
    deferLeadOnce('?state=paged&id=abc');
    expect(pending()).toEqual(['generate_lead']);
    session.delete('etl-ga-pending-v1'); // as if flushed
    deferLeadOnce('?state=paged&id=abc');
    expect(pending()).toEqual([]);
    deferLeadOnce('?state=paged&id=def');
    expect(pending()).toEqual(['generate_lead']);
    session.delete('etl-ga-pending-v1');
    deferLeadOnce('?state=email');
    expect(pending()).toEqual(['generate_lead']);
    session.delete('etl-ga-pending-v1');
    deferLeadOnce('?state=email');
    expect(pending()).toEqual([]);
  });

  it('clearDeferredGaEvents forgets pending milestones and the lead marker', () => {
    stubLocation('/call-me-back/sent');
    deferLeadOnce('?state=paged&id=abc');
    clearDeferredGaEvents();
    expect(session.size).toBe(0);
  });

  it('drops remembered milestones if consent is withdrawn', () => {
    stubLocation('/');
    deferGaEvent('generate_lead');
    consent = 'rejected';
    flushDeferredGaEvents();
    expect(session.size).toBe(0);
  });

  const O = 'https://emergencytyrelondon.co.uk';
  it('counts a lead only on a fresh arrival from the form with a sent state', () => {
    expect(isFreshCallbackSuccess('/call-me-back/sent', '?state=paged&id=x', 'https://evil.example/call-me-back', 'navigate', O)).toBe(false);
    expect(isFreshCallbackSuccess('/call-me-back/sent', '?state=paged&id=x', 'not a url', 'navigate', O)).toBe(false);
    const ref = 'https://emergencytyrelondon.co.uk/call-me-back?from=%2Fprices';
    expect(isFreshCallbackSuccess('/call-me-back/sent', '?state=paged&id=x', ref, 'navigate', O)).toBe(true);
    expect(isFreshCallbackSuccess('/call-me-back/sent', '?state=email', ref, 'navigate', O)).toBe(true);
    expect(isFreshCallbackSuccess('/call-me-back/sent', '?state=paged&id=x', ref, 'reload', O)).toBe(false);
    expect(isFreshCallbackSuccess('/call-me-back/sent', '?state=paged&id=x', ref, 'back_forward', O)).toBe(false);
    expect(isFreshCallbackSuccess('/call-me-back/sent', '?state=failed', ref, 'navigate', O)).toBe(false);
    expect(isFreshCallbackSuccess('/call-me-back/sent', '?state=dev', ref, 'navigate', O)).toBe(false);
    expect(isFreshCallbackSuccess('/call-me-back/sent', '?state=paged', '', 'navigate', O)).toBe(false);
    expect(isFreshCallbackSuccess('/call-me-back/sent', '?state=paged', 'https://emergencytyrelondon.co.uk/call-me-back/sent?state=paged', 'navigate', O)).toBe(false);
  });
});

describe('every contact link in the source goes through the tracked shapes', () => {
  const files = (dir: string): string[] => readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const p = join(dir, e.name);
    return e.isDirectory() ? files(p) : /\.tsx?$/.test(e.name) ? [p] : [];
  });
  const sources = [...files('app'), ...files('components')].map((f) => [f, readFileSync(f, 'utf8')] as const);

  it('tel: links are the business number (tracked) or 999 (deliberately untracked)', () => {
    let seen = 0;
    for (const [f, text] of sources) {
      for (const m of text.matchAll(/href=\{?[`"']tel:([^`"']*)[`"']/g)) {
        seen++;
        expect(['${site.phone.e164}', '999'], f).toContain(m[1]);
      }
    }
    expect(seen).toBeGreaterThan(10);
  });

  it('public wa.me links use the business WhatsApp number; message CTAs use the /call-me-back launcher', () => {
    for (const [f, text] of sources) {
      for (const m of text.matchAll(/https:\/\/wa\.me\/([^`"'?]*)/g)) {
        const isPrivateShare = /^(app\/q\/|components\/tracking\/)/.test(f);
        expect(isPrivateShare || m[1] === '${site.whatsappWaMe}', f).toBe(true);
      }
    }
    const launcher = sources.find(([f]) => f.endsWith('QuickHelpLauncher.tsx'))![1];
    expect(launcher).toContain('const href = `/call-me-back?from=');
    expect(gaEventForHref('/call-me-back?from=%2F', '+44', false)).toBe('message_team_click');
  });
});

describe('contacts held while the chat is open', () => {
  const sent: string[] = [];
  beforeEach(() => {
    sent.length = 0;
    clearHeldContacts();
    vi.stubGlobal('location', { pathname: '/', hash: '' });
    vi.stubGlobal('document', { cookie: '' });
    vi.stubGlobal('localStorage', { getItem: () => null });
    setGaEventSink((name) => { sent.push(name); return true; });
  });
  afterEach(() => { setSheetMounted(false); clearHeldContacts(); });

  it('sends each one once, only after the chat has closed', () => {
    setSheetMounted(true);
    holdContact('message_team_click');
    holdContact('generate_lead');
    holdContact('generate_lead');
    flushHeldContacts();
    expect(sent).toEqual([]);
    setSheetMounted(false);
    flushHeldContacts();
    flushHeldContacts();
    expect(sent).toEqual(['message_team_click', 'generate_lead']);
  });
  it('holds nothing after Reject, nothing but contacts, and forgets on request', () => {
    holdContact('faq_open');
    holdContact('call_click');
    flushHeldContacts();
    expect(sent).toEqual(['call_click']);
    sent.length = 0;
    holdContact('call_click');
    clearHeldContacts();
    vi.stubGlobal('localStorage', { getItem: () => 'rejected' });
    holdContact('call_click');
    flushHeldContacts();
    expect(sent).toEqual([]);
  });
});
