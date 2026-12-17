// Client side of /api/place. Resolves null on any failure (offline, 4xx/5xx, slow): never throws.
import type { Place } from '@/lib/share-location';

export async function fetchPlace(lat: number, lng: number, timeoutMs = 4000): Promise<Place | null> {
  try {
    const res = await fetch('/api/place', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ lat, lng }),
      signal: AbortSignal.timeout(timeoutMs),
      cache: 'no-store',
    });
    if (!res.ok) return null;
    const b = (await res.json()) as { postcode?: unknown; area?: unknown };
    return typeof b.postcode === 'string' && b.postcode
      ? { postcode: b.postcode, area: typeof b.area === 'string' && b.area ? b.area : null }
      : null;
  } catch {
    return null;
  }
}
