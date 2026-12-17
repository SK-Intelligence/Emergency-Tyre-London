import { afterEach, describe, expect, it, vi } from 'vitest';
import { requestGeo, requestGeoDetailed } from '@/components/quick-help/geolocation';

type Ok = (p: { coords: { latitude: number; longitude: number; accuracy: number } }) => void;
type Err = (e: { code: number }) => void;

function stubGeo(impl: ((ok: Ok, err: Err) => void) | null) {
  vi.stubGlobal('navigator', impl ? { geolocation: { getCurrentPosition: (ok: Ok, err: Err) => impl(ok, err) } } : {});
}

afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

describe('requestGeoDetailed', () => {
  it('returns the fix with rounded accuracy', async () => {
    stubGeo((ok) => ok({ coords: { latitude: 51.5, longitude: -0.1, accuracy: 19.6 } }));
    expect(await requestGeoDetailed()).toEqual({ ok: true, fix: { lat: 51.5, lng: -0.1, accuracy: 20 } });
  });

  it.each([
    [1, 'denied'],
    [2, 'unavailable'],
    [3, 'timeout'],
  ])('error code %i -> %s', async (code, reason) => {
    stubGeo((_ok, err) => err({ code }));
    expect(await requestGeoDetailed()).toEqual({ ok: false, reason });
  });

  it('a throw is unavailable', async () => {
    stubGeo(() => {
      throw new Error('x');
    });
    expect(await requestGeoDetailed()).toEqual({ ok: false, reason: 'unavailable' });
  });

  it('no API is unsupported', async () => {
    stubGeo(null);
    expect(await requestGeoDetailed()).toEqual({ ok: false, reason: 'unsupported' });
  });

  it('the watchdog gives timeout when the browser never answers', async () => {
    vi.useFakeTimers();
    stubGeo(() => undefined);
    const p = requestGeoDetailed(1000);
    await vi.advanceTimersByTimeAsync(1600);
    expect(await p).toEqual({ ok: false, reason: 'timeout' });
  });

  it('legacy requestGeo still returns GeoFix | null', async () => {
    stubGeo((ok) => ok({ coords: { latitude: 1, longitude: 2, accuracy: Number.NaN } }));
    expect(await requestGeo()).toEqual({ lat: 1, lng: 2, accuracy: undefined });
    stubGeo((_ok, err) => err({ code: 1 }));
    expect(await requestGeo()).toBeNull();
  });
});
