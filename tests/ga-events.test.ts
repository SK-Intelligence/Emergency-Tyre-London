import { afterEach, describe, expect, it, vi } from 'vitest';
import { gaEventForHref, linkLocation, setGaEventSink, trackGaEvent } from '@/lib/ga-events';
import { setSheetMounted } from '@/lib/measurement-gate';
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

  it('skips private /q/, /drive/ and /track/ pages even when loaded', () => {
    const { measurement, events } = setup();
    measurement.page(publicUrl);
    measurement.consent('accepted');
    for (const path of ['/q/abc', '/drive/abc', '/track/abc']) { at(path); trackGaEvent('call_click'); }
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
    expect(gaEventForHref('/prices', phone, false)).toBeNull();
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
