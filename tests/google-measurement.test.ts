import { describe, expect, it, vi } from 'vitest';
import { createGoogleMeasurement, deniedConsent, googleDestinations, isBusinessTelephoneTap, parseConsent, publicMeasurementUrl, type GoogleCommand } from '@/lib/google-measurement';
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
    measurement.telephoneTap();
    measurement.consent('rejected');
    measurement.telephoneTap();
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
    measurement.telephoneTap();
    expect(command).not.toHaveBeenCalled();
    expect(load).not.toHaveBeenCalled();
  });
  it('initialises denied consent before loading and emits only explicitly scrubbed page context', () => {
    const { command, load, measurement } = setup();
    measurement.page(publicUrl);
    measurement.consent('accepted');
    expect(command.mock.calls[0]).toEqual(['consent', 'default', deniedConsent]);
    expect(command).toHaveBeenCalledWith('consent', 'update', { ad_storage: 'granted', analytics_storage: 'granted', ad_user_data: 'denied', ad_personalization: 'denied' });
    expect(load).toHaveBeenCalledExactlyOnceWith('G-TEST12345');
    expect(command).toHaveBeenCalledWith('config', 'G-TEST12345', expect.objectContaining({ send_page_view: false, page_location: publicUrl, page_referrer: '', allow_google_signals: false }));
    expect(command).toHaveBeenCalledWith('event', 'page_view', { page_location: publicUrl, page_referrer: '', send_to: ['G-TEST12345', 'AW-12345678'] });
    measurement.page(publicUrl);
    expect(command.mock.calls.filter((call) => call[1] === 'page_view')).toHaveLength(1);
    measurement.telephoneTap();
    expect(command).toHaveBeenLastCalledWith('event', 'tel_click', { page_location: publicUrl, page_referrer: '', send_to: ['G-TEST12345', 'AW-12345678'] });
    expect(command.mock.calls.some((call) => call[1] === 'conversion')).toBe(false);
    measurement.page(null);
    command.mockClear();
    measurement.telephoneTap();
    expect(command).not.toHaveBeenCalled();
  });
  it('counts only the configured business telephone outside private forms', () => {
    expect(isBusinessTelephoneTap('tel:+447941547504', '+447941547504', false)).toBe(true);
    expect(isBusinessTelephoneTap('tel:999', '+442079460123', false)).toBe(false);
    expect(isBusinessTelephoneTap('tel:+447941547504', '+447941547504', true)).toBe(false);
    expect(isBusinessTelephoneTap(null, '+447941547504', false)).toBe(false);
  });
  it('stops interactions after withdrawal and updates all four consent flags', () => {
    const { command, measurement } = setup();
    measurement.page(publicUrl);
    measurement.consent('accepted');
    command.mockClear();
    measurement.consent('rejected');
    expect(command.mock.calls).toEqual([['consent', 'update', deniedConsent]]);
    measurement.telephoneTap();
    expect(command).toHaveBeenCalledTimes(1);
  });
});
