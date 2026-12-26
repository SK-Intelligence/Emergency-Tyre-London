/**
 * Privacy gate shared by the quick-help sheet and the Google measurement controller.
 * Invariant: the Google tag is never begun in a document while private callback fields are mounted.
 */
import { CONSENT_KEY, parseConsent, type ConsentChoice } from './google-measurement';

export const OPTOUT_HASH = '#measurement-opt-out';
export const OPTOUT_COOKIE = 'etl_measurement_optout';
export const FOOTER_SLOT_ID = 'measurement-footer-preferences';
export const BANNER_ID = 'measurement-banner';
const SHEET_HASH = '#help';

let sheetMounted = false;
const releaseListeners = new Set<() => void>();

/** The consent saved for this browser, or the opt-out marker which always wins. */
export function readStoredConsent(): ConsentChoice | null {
  try {
    const optedOut = location.hash === OPTOUT_HASH || document.cookie.split(';').some((part) => part.trim() === `${OPTOUT_COOKIE}=1`);
    return optedOut ? 'rejected' : parseConsent(localStorage.getItem(CONSENT_KEY));
  } catch { return null; }
}

/** True while the in-place sheet is mounted, or a #help restore is about to mount it. */
export function privateFieldsMounted(): boolean {
  return sheetMounted || (typeof location !== 'undefined' && location.hash === SHEET_HASH);
}

export function setSheetMounted(mounted: boolean) {
  const wasBusy = privateFieldsMounted();
  sheetMounted = mounted;
  if (wasBusy && !privateFieldsMounted()) releaseListeners.forEach((listener) => listener());
}

/** Runs after the private fields are gone. Returns the unsubscribe function. */
export function onPrivateFieldsReleased(listener: () => void): () => void {
  releaseListeners.add(listener);
  return () => { releaseListeners.delete(listener); };
}

/**
 * Google is already running in this document, so the chat's private fields must not mount beside it. Reloading on #help
 * reopens the page with the chat and without Google, which stays off until the chat closes. Same for every cookie choice.
 */
export function chatNeedsReload(): boolean {
  return typeof window !== 'undefined' && (window as Window & { __etlGoogleLoaded?: boolean }).__etlGoogleLoaded === true;
}
