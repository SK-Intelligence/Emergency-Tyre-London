import { afterEach, describe, expect, it, vi } from 'vitest';
import { requestGeoDetailed } from '@/components/quick-help/geolocation';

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

  it('a failed precise try falls through to a rough one, so one tap is enough', async () => {
    const asked: boolean[] = [];
    vi.stubGlobal('navigator', {
      geolocation: {
        getCurrentPosition: (ok: Ok, err: Err, o: PositionOptions) => {
          asked.push(o.enableHighAccuracy === true);
          if (o.enableHighAccuracy) err({ code: asked.length === 1 ? 3 : 2 });
          else ok({ coords: { latitude: 51.5, longitude: -0.1, accuracy: 800 } });
        },
      },
    });
    expect(await requestGeoDetailed()).toEqual({ ok: true, fix: { lat: 51.5, lng: -0.1, accuracy: 800 } });
    expect(asked).toEqual([true, false]);
  });

  it('a refusal is final: never asked twice', async () => {
    let calls = 0;
    stubGeo((_ok, err) => {
      calls++;
      err({ code: 1 });
    });
    expect(await requestGeoDetailed()).toEqual({ ok: false, reason: 'denied' });
    expect(calls).toBe(1);
  });

  it('taking 30 seconds over the permission box is not a failure', async () => {
    vi.useFakeTimers();
    stubGeo((ok) => void setTimeout(() => ok({ coords: { latitude: 51.5, longitude: -0.1, accuracy: 10 } }), 30_000));
    const p = requestGeoDetailed();
    await vi.advanceTimersByTimeAsync(30_000);
    expect(await p).toMatchObject({ ok: true });
  });

  it('gives up in the end if the browser never answers', async () => {
    vi.useFakeTimers();
    stubGeo(() => undefined);
    const p = requestGeoDetailed();
    await vi.advanceTimersByTimeAsync(60_000);
    expect(await p).toEqual({ ok: false, reason: 'timeout' });
  });
});
