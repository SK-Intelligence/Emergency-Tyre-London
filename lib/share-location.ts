// Pure helpers for the "Got your location" card: maps link, WhatsApp text, accuracy wording.
// Coordinates only ever leave the page through a URL built on tap (never a rendered <a href>).
import { site } from './config';

export type Fix = { lat: number; lng: number; accuracy?: number };
export type Place = { postcode: string; area: string | null };

const n5 = (v: number) => v.toFixed(5);

/** Fixed host, numbers only: https://maps.google.com/?q=51.55912,0.07114 */
export const mapsLink = (f: Fix): string => `https://maps.google.com/?q=${n5(f.lat)},${n5(f.lng)}`;

/** Accuracy rounded to the nearest 10 m, minimum 10. null when the browser gave none. */
export const roundAccuracy = (acc?: number): number | null =>
  typeof acc === 'number' && Number.isFinite(acc) ? Math.max(10, Math.round(acc / 10) * 10) : null;

/** True when the fix is too rough to trust without a second look (> 100 m, or unknown). */
export const isRough = (acc?: number): boolean => !(typeof acc === 'number' && Number.isFinite(acc) && acc <= 100);

/** "Accurate to about 20 m" (<= 25), "Close, about 60 m" (26-100), null over 100 / unknown (amber line instead). */
export function accuracyText(acc?: number): string | null {
  if (isRough(acc)) return null;
  const r = roundAccuracy(acc)!;
  return acc! <= 25 ? `Accurate to about ${r} m` : `Close, about ${r} m`;
}

/** The amber line for a rough fix. */
export function roughText(acc?: number): string {
  const r = roundAccuracy(acc);
  return `Your phone's location is rough${r ? ` (about ${r} m)` : ''}. If the pin's wrong, tap Change and type the road.`;
}

/** "Near IG1 4DR · Ilford" */
export const placeText = (p: Place): string => `Near ${p.postcode}${p.area ? ` · ${p.area}` : ''}`;

/** Message body for a customer-sent pin. */
export function shareBody(f: Fix, p?: Place | null): string {
  const r = roundAccuracy(f.accuracy);
  const extra = [p ? `near ${p.postcode}` : null, r ? `about ${r} m` : null].filter(Boolean).join(', ');
  return `My location for tyre help: ${mapsLink(f)}${extra ? ` (${extra})` : ''}`;
}

/** https://wa.me/447882375227?text=... or null when WhatsApp is not configured. */
export function whatsappUrl(f: Fix, p?: Place | null, waMe: string | null = site.whatsappWaMe): string | null {
  if (!waMe) return null;
  return `https://wa.me/${waMe}?text=${encodeURIComponent(shareBody(f, p))}`;
}

type NavWindow = Pick<Window, 'open'> & { __etlNavigate?: (url: string) => void };

/**
 * The single seam that leaves the page with a coordinate URL. e2e installs window.__etlNavigate
 * (init script) to record the URL instead of navigating.
 */
export function navigate(url: string, w: NavWindow = window as unknown as NavWindow): void {
  if (typeof w.__etlNavigate === 'function') return w.__etlNavigate(url);
  w.open(url, '_blank', 'noopener');
}
