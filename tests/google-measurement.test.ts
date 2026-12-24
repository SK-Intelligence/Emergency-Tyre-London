import { describe, expect, it, vi } from 'vitest';
import { createGoogleMeasurement, deniedConsent, googleDestinations, landingSearch, referrerBlocksLoad, parseConsent, publicMeasurementUrl, type GoogleCommand } from '@/lib/google-measurement';
const settings = { enabled: true, accountReviewed: true, ga4Id: 'G-TEST12345', adsId: 'AW-12345678' };
const publicUrl = 'https://emergencytyrelondon.co.uk/mobile-tyre-fitting/harrow';
const setup = (ids = settings) => {
  const command = vi.fn<(...args: GoogleCommand) => void>();
  const load = vi.fn();
  return { command, load, measurement: createGoogleMeasurement(ids, { command, load }) };
};
describe('Google measurement consent and destination boundaries', () => {
  it('accepts only complete provider destination IDs', () => {
    expect(googleDestinations(settings)).toEqual(['G-TEST12345', 'AW-12345678']);
    expect(googleDestinations({ ...settings, ga4Id: '', adsId: '' })).toEqual([]);
    expect(googleDestinations({ ...settings, ga4Id: 'G-123<script>', adsId: 'AW-123?q=x' })).toEqual([]);
    expect(googleDestinations({ ...settings, enabled: false })).toEqual([]);
    expect(googleDestinations({ ...settings, accountReviewed: false })).toEqual([]);
    expect(parseConsent('accepted')).toBe('accepted');
    expect(parseConsent('rejected')).toBe('rejected');
    expect(parseConsent('true')).toBeNull();
    expect(parseConsent(null)).toBeNull();
  });
  it('sends nothing without explicit consent, after rejection or without valid IDs', () => {
    const { command, load, measurement } = setup();
    measurement.page(publicUrl);
    measurement.consent('rejected');
    expect(command).not.toHaveBeenCalled();
    expect(load).not.toHaveBeenCalled();
    const disabled = setup({ ...settings, ga4Id: '', adsId: '' });
    disabled.measurement.page(publicUrl);
    disabled.measurement.consent('accepted');
    expect(disabled.load).not.toHaveBeenCalled();
    expect(disabled.command).not.toHaveBeenCalled();
  });
  it('refuses private, unknown or query-bearing paths even after consent', () => {
    for (const path of ['/q/private-token', '/call-me-back', '/api/callback', '/unknown', '/?phone=07700900123', '/#secret']) {
      expect(publicMeasurementUrl(path, ['/', '/mobile-tyre-fitting/harrow'], 'https://emergencytyrelondon.co.uk')).toBeNull();
    }
    expect(publicMeasurementUrl('/mobile-tyre-fitting/harrow', ['/mobile-tyre-fitting/harrow'], 'https://emergencytyrelondon.co.uk')).toBe(publicUrl);
    const { command, load, measurement } = setup();
    measurement.consent('accepted');
    measurement.page(null);
    expect(command).not.toHaveBeenCalled();
    expect(load).not.toHaveBeenCalled();
  });
  it('initialises denied consent before loading and emits only explicitly scrubbed page context', () => {
    const { command, load, measurement } = setup();
    measurement.page(publicUrl);
    measurement.consent('accepted');
    expect(command.mock.calls[0]).toEqual(['consent', 'default', deniedConsent]);
    expect(command).toHaveBeenCalledWith('consent', 'update', { ad_storage: 'granted', analytics_storage: 'granted', ad_user_data: 'granted', ad_personalization: 'denied' });
    expect(load).toHaveBeenCalledExactlyOnceWith('G-TEST12345', publicUrl);
    expect(command).toHaveBeenCalledWith('config', 'G-TEST12345', expect.objectContaining({ send_page_view: false, page_location: publicUrl, page_referrer: '', allow_google_signals: false }));
    // The first page_view comes from Enhanced Measurement on the cleaned document URL; we send none of our own.
    expect(command.mock.calls.some((call) => call[1] === 'page_view')).toBe(false);
    measurement.page(publicUrl);
    expect(command.mock.calls.some((call) => call[1] === 'page_view')).toBe(false);
    measurement.page('https://emergencytyrelondon.co.uk/services');
    expect(command).toHaveBeenLastCalledWith('event', 'page_view', { page_location: 'https://emergencytyrelondon.co.uk/services', page_referrer: '', send_to: ['G-TEST12345', 'AW-12345678'] });
    expect(command.mock.calls.some((call) => call[1] === 'tel_click' || call[1] === 'conversion')).toBe(false);
  });
  it('lets only ad click ids and utm_* reach Google on the landing page', () => {
    expect(landingSearch('?gclid=Cj0K-abc_1&gbraid=0AAAAbcdEF&wbraid=BBBBBBBBBB&utm_source=google&utm_medium=cpc&utm_campaign=Brand London&phone=07700900123&postcode=HA1&fbclid=x'))
      .toBe('?gclid=Cj0K-abc_1&gbraid=0AAAAbcdEF&wbraid=BBBBBBBBBB&utm_source=google&utm_medium=cpc&utm_campaign=Brand+London');
    expect(landingSearch('?phone=07700900123&email=a%40b.c')).toBe('');
    expect(landingSearch('?gclid=short&utm_source=a%40b.co')).toBe('');
    expect(landingSearch('?utm_source=jane@example.com&utm_medium=07700900123&utm_campaign=07700%20900123')).toBe('');
    expect(landingSearch('?gclid=1234567890123&gbraid=<script>aaaaaaaa')).toBe('');
    expect(landingSearch('?utm_source=07700_900_123')).toBe('');
    expect(landingSearch('?gclid=abcdefghij12&gad_source=1&gad_campaignid=12345678901&foo=bar')).toBe('?gclid=abcdefghij12&gad_source=1&gad_campaignid=12345678901');
    expect(landingSearch('?gad_source=1234&gad_campaignid=12345&gad_source=x')).toBe('');
    expect(landingSearch('')).toBe('');
    const { command, load, measurement } = setup();
    measurement.page(publicUrl, '?gclid=abcdefghij12&phone=07700900123');
    measurement.consent('accepted');
    expect(load).toHaveBeenCalledExactlyOnceWith('G-TEST12345', `${publicUrl}?gclid=abcdefghij12`);
    expect(JSON.stringify(command.mock.calls)).not.toContain('07700900123');
    expect(command).toHaveBeenCalledWith('config', 'G-TEST12345', expect.objectContaining({ page_location: `${publicUrl}?gclid=abcdefghij12` }));
  });
  it('does not load Google when a same-origin private or query-bearing referrer would be read', () => {
    const origin = 'https://emergencytyrelondon.co.uk';
    const pub = ['/', '/services'];
    expect(referrerBlocksLoad('', origin, pub)).toBe(false);
    expect(referrerBlocksLoad(`${origin}/services`, origin, pub)).toBe(false);
    expect(referrerBlocksLoad('https://www.google.com/', origin, pub)).toBe(false);
    expect(referrerBlocksLoad(`${origin}/track/abc?e=1&sig=2`, origin, pub)).toBe(true);
    expect(referrerBlocksLoad(`${origin}/q/abc`, origin, pub)).toBe(true);
    expect(referrerBlocksLoad(`${origin}/services?phone=07700900123`, origin, pub)).toBe(true);
    expect(referrerBlocksLoad(`${origin}/services?gclid=abcdefghij12&phone=07700900123`, origin, pub)).toBe(true);
    expect(referrerBlocksLoad(`${origin}/services?gclid=abcdefghij12`, origin, pub)).toBe(false);
    expect(referrerBlocksLoad(`${origin}/services?utm_source=a&gclid=abcdefghij12`, origin, pub)).toBe(false);
    expect(referrerBlocksLoad(`${origin}/services?gclid=abcdefghij12&gad_source=1&gad_campaignid=12345678901`, origin, pub)).toBe(false);
    expect(referrerBlocksLoad(`${origin}/services?fbclid=IwAR0123456789&msclkid=abc`, origin, pub)).toBe(false);
    expect(referrerBlocksLoad(`${origin}/services?gclid=abcdefghij12&phone=07700900123`, origin, pub)).toBe(true);
    expect(referrerBlocksLoad(`${origin}/services?gclid=jane%40example.com`, origin, pub)).toBe(true);
    expect(referrerBlocksLoad(`${origin}/services?utm_source=07700900123`, origin, pub)).toBe(true);
    expect(referrerBlocksLoad('not a url', origin, pub)).toBe(true);
  });
  it('never lets a query string through on private paths', () => {
    const { command, load, measurement } = setup();
    measurement.page(null, '?gclid=abc&utm_source=x');
    measurement.consent('accepted');
    expect(load).not.toHaveBeenCalled();
    expect(command).not.toHaveBeenCalled();
  });
  it('signal: before a choice, sends one cookie-free contact event and never grants consent', () => {
    const { command, load, measurement } = setup();
    measurement.page(publicUrl, '?gclid=abcdefghij12&phone=07700900123');
    expect(command).not.toHaveBeenCalled();
    expect(measurement.signal('call_click')).toBe(true);
    expect(command.mock.calls[0]).toEqual(['consent', 'default', deniedConsent]);
    expect(command.mock.calls.some((c) => c[0] === 'consent' && c[1] === 'update')).toBe(false);
    expect(load).toHaveBeenCalledExactlyOnceWith('G-TEST12345', `${publicUrl}?gclid=abcdefghij12`);
    measurement.signal('whatsapp_click');
    expect(load).toHaveBeenCalledTimes(1);
    expect(JSON.stringify(command.mock.calls)).not.toContain('07700900123');
    // Accepting afterwards upgrades the same tag instead of loading a second one.
    measurement.consent('accepted');
    expect(command.mock.calls.filter((c) => c[0] === 'consent' && c[1] === 'update')).toHaveLength(1);
    expect(load).toHaveBeenCalledTimes(1);
    expect(command.mock.calls.filter((c) => c[1] === 'page_view').map((c) => (c[2] as { page_location: string }).page_location)).toEqual([`${publicUrl}?gclid=abcdefghij12`]);
    expect(measurement.signal('call_click')).toBe(false);
    expect(measurement.event('call_click')).toBe(true);
  });
  it('signal: nothing on private pages or without valid IDs', () => {
    const { command, measurement } = setup();
    measurement.page(null);
    expect(measurement.signal('call_click')).toBe(false);
    const off = setup({ ...settings, enabled: false });
    off.measurement.page(publicUrl);
    expect(off.measurement.signal('call_click')).toBe(false);
    expect(command).not.toHaveBeenCalled();
    expect(off.command).not.toHaveBeenCalled();
  });
  it('stops interactions after withdrawal and updates all four consent flags', () => {
    const { command, measurement } = setup();
    measurement.page(publicUrl);
    measurement.consent('accepted');
    command.mockClear();
    measurement.consent('rejected');
    expect(command.mock.calls).toEqual([['consent', 'update', deniedConsent]]);
    expect(command).toHaveBeenCalledTimes(1);
  });
});
