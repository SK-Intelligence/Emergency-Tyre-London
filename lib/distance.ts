// Client-safe distance helpers for the live tracking page (no server imports).

/** Straight-line distance in miles (haversine). */
export function milesBetween(a: { lat: number; lng: number }, b: { lat: number; lng: number }): number {
  const R = 3958.8;
  const rad = (d: number) => (d * Math.PI) / 180;
  const dLat = rad(b.lat - a.lat);
  const dLng = rad(b.lng - a.lng);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.min(1, Math.sqrt(h)));
}

/** "about 3.2 miles away" / "less than 0.1 miles away". */
export function distanceText(miles: number): string {
  if (miles < 0.1) return 'less than 0.1 miles away';
  return `about ${miles < 10 ? miles.toFixed(1) : Math.round(miles)} miles away`;
}
