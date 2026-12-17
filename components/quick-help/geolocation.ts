export type GeoFix = { lat: number; lng: number; accuracy?: number };
export type GeoFailReason = 'denied' | 'timeout' | 'unavailable' | 'unsupported';
export type GeoResult = { ok: true; fix: GeoFix } | { ok: false; reason: GeoFailReason };

/** Only call from a tap handler. Typed outcome so the UI can say why it failed. */
export function requestGeoDetailed(timeoutMs = 8000): Promise<GeoResult> {
  return new Promise((resolve) => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) return resolve({ ok: false, reason: 'unsupported' });
    let done = false;
    const finish = (v: GeoResult) => {
      if (done) return;
      done = true;
      clearTimeout(t);
      resolve(v);
    };
    // Watchdog: some browsers never call back when the prompt is ignored.
    const t = setTimeout(() => finish({ ok: false, reason: 'timeout' }), timeoutMs + 500);
    try {
      navigator.geolocation.getCurrentPosition(
        (p) =>
          finish({
            ok: true,
            fix: {
              lat: p.coords.latitude,
              lng: p.coords.longitude,
              accuracy: Number.isFinite(p.coords.accuracy) ? Math.round(p.coords.accuracy) : undefined,
            },
          }),
        (e) => finish({ ok: false, reason: e?.code === 1 ? 'denied' : e?.code === 3 ? 'timeout' : 'unavailable' }),
        { enableHighAccuracy: true, timeout: timeoutMs, maximumAge: 60_000 },
      );
    } catch {
      finish({ ok: false, reason: 'unavailable' });
    }
  });
}

/** Legacy shape: null when denied, unavailable or too slow (show manual entry). */
export async function requestGeo(timeoutMs = 8000): Promise<GeoFix | null> {
  const r = await requestGeoDetailed(timeoutMs);
  return r.ok ? r.fix : null;
}
