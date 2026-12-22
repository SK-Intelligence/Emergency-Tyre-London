// Shared alert data + formatting for both channels.
import type { CallbackPayload, Problem } from '../callback-schema';
import { ordinal } from '../ordinal';
import { BARE_DOMAIN } from '../callback-schema';

export type CallbackAlert = {
  requestId: string;
  problem: Problem;
  safe: boolean;
  phoneE164: string;
  location: CallbackPayload['location'];
  /** Optional tyre size from the chat: a recognised size in printed form, or short free text as typed. */
  tyreSize?: string | null;
  tyreSizeRaw?: string | null;
  createdAt: number;
  source: string;
  /** From the enqueue result (completes before the send); null when the queue is off/timed out. */
  position: number | null;
  /** Origin for the email's signed links. */
  linkBase: string;
  /** Nearest postcode for a geo pin ("IG1 4DR, Redbridge"), from the place cache; never customer text. */
  near?: string | null;
};

export const PROBLEM_LABEL: Record<Problem, string> = {
  blowout: 'Blowout',
  puncture: 'Puncture',
  damaged_wheel: 'Damaged wheel',
  not_sure: 'Not sure',
};

/** "02:14 Mon 9 Nov" in London time. */
export function formatReceived(ts: number): string {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Europe/London',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
    weekday: 'short',
    day: 'numeric',
    month: 'short',
  }).formatToParts(new Date(ts));
  const p = (t: string) => parts.find((x) => x.type === t)?.value ?? '';
  return `${p('hour')}:${p('minute')} ${p('weekday')} ${p('day')} ${p('month')}`;
}

/**
 * Second line of defence for customer-derived text (the schema already rejects these): strip
 * control/format (incl. bidi) characters, defang links, collapse whitespace.
 */
export function customerText(s: string, max = 200): string {
  return s
    .replace(/[\p{Cc}\p{Cf}]/gu, ' ')
    .replace(/https?:\/\//gi, '')
    .replace(/www\./gi, 'www[.]')
    .replace(new RegExp(BARE_DOMAIN.source, 'gi'), (m) => m.replace(/\./g, '[.]'))
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, max);
}

export const geoMapsUrl = (lat: number, lng: number): string => `https://maps.google.com/?q=${lat.toFixed(5)},${lng.toFixed(5)}`;

/** Where the location opens in Google Maps: the pin, or a search for the typed text (null if nothing is left of it). */
export const mapsUrl = (loc: CallbackAlert['location']): string | null => {
  if (loc.kind === 'geo') return geoMapsUrl(loc.lat, loc.lng);
  // \p{Cs} drops a surrogate cut in half by the length cap; encodeURIComponent throws on one.
  const q = customerText(loc.text).replace(/\p{Cs}/gu, '');
  return q ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(q)}` : null;
};

/**
 * Geo: Maps link, then accuracy (or "Pin moved by customer") and the nearest postcode when known,
 * e.g. "https://maps.google.com/?q=… (±20 m, near IG1 4DR, Redbridge)".
 */
export const locationText = (loc: CallbackAlert['location'], near?: string | null): string => {
  if (loc.kind !== 'geo') return customerText(loc.text);
  const link = geoMapsUrl(loc.lat, loc.lng);
  const acc = typeof loc.accuracy === 'number' ? `±${Math.max(10, Math.round(loc.accuracy / 10) * 10)} m` : null;
  const extra = [loc.adjusted ? 'Pin moved by customer' : acc, near ? `near ${customerText(near, 60)}` : null].filter(Boolean).join(', ');
  return extra ? `${link} (${extra})` : link;
};

/** "205/55 R16 91V", "about 16 inch (as typed)", or "not given". */
export const tyreSizeText = (a: Pick<CallbackAlert, 'tyreSize' | 'tyreSizeRaw'>): string =>
  a.tyreSize ? customerText(a.tyreSize, 40) : a.tyreSizeRaw ? `${customerText(a.tyreSizeRaw, 20)} (as typed)` : 'not given';

export const sourceText = (s: string): string => customerText(s, 200);

export const positionText = (p: number | null): string => (p === null ? '—' : ordinal(p));

export const safeText = (safe: boolean): string => (safe ? 'Yes' : 'No — not in a safe place');
