export type GeoFix = { lat: number; lng: number; accuracy?: number };
export type GeoFailReason = 'denied' | 'timeout' | 'unavailable' | 'unsupported';
export type GeoResult = { ok: true; fix: GeoFix } | { ok: false; reason: GeoFailReason };

/** First a precise GPS fix, then whatever the phone can place us by (Wi-Fi, masts): a rough pin beats none. */
const TRIES: PositionOptions[] = [
  { enableHighAccuracy: true, timeout: 10_000, maximumAge: 60_000 },
  { enableHighAccuracy: false, timeout: 10_000, maximumAge: 5 * 60_000 },
];
/** Some browsers never answer if the permission box is ignored. Long, because reading that box counts towards it. */
const GIVE_UP_MS = 60_000;

const ask = (options: PositionOptions) =>
  new Promise<GeoResult>((resolve) => {
    try {
      navigator.geolocation.getCurrentPosition(
        (p) =>
          resolve({
            ok: true,
            fix: {
              lat: p.coords.latitude,
              lng: p.coords.longitude,
              accuracy: Number.isFinite(p.coords.accuracy) ? Math.round(p.coords.accuracy) : undefined,
            },
          }),
        (e) => resolve({ ok: false, reason: e?.code === 1 ? 'denied' : e?.code === 3 ? 'timeout' : 'unavailable' }),
        options,
      );
    } catch {
      resolve({ ok: false, reason: 'unavailable' });
    }
  });

/** Only call from a tap handler. Tries twice before giving up; the outcome is typed so the UI can say why it failed. */
export async function requestGeoDetailed(): Promise<GeoResult> {
  if (typeof navigator === 'undefined' || !navigator.geolocation) return { ok: false, reason: 'unsupported' };
  let timer: ReturnType<typeof setTimeout> | undefined;
  const giveUp = new Promise<GeoResult>((resolve) => {
    timer = setTimeout(() => resolve({ ok: false, reason: 'timeout' }), GIVE_UP_MS);
  });
  const attempts = (async () => {
    const first = await ask(TRIES[0]);
    return first.ok || first.reason === 'denied' ? first : ask(TRIES[1]);
  })();
  const result = await Promise.race([attempts, giveUp]);
  clearTimeout(timer);
  return result;
}
