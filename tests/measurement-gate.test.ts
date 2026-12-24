import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { CONSENT_KEY } from '../lib/google-measurement';
import { callbackNeedsDocument, chatNeedsReload, onPrivateFieldsReleased, privateFieldsMounted, readStoredConsent, setSheetMounted } from '../lib/measurement-gate';

// Minimal browser stand-ins: the gate only touches location.hash, document.cookie, localStorage and window.
let store: Map<string, string>;
let win: { __etlGoogleLoaded?: boolean };
const location = { hash: '' };
const localStorage = { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => void store.set(k, v), clear: () => store.clear() };
const history = { replaceState: (_s: unknown, _t: string, url: string) => { location.hash = url.includes('#') ? url.slice(url.indexOf('#')) : ''; } };
beforeEach(() => {
  store = new Map(); win = {}; location.hash = '';
  vi.stubGlobal('window', win);
  vi.stubGlobal('location', location);
  vi.stubGlobal('localStorage', localStorage);
  vi.stubGlobal('document', { cookie: '' });
});
afterEach(() => { setSheetMounted(false); vi.unstubAllGlobals(); });

describe('callbackNeedsDocument', () => {
  it('is false when measurement is disabled, even with accepted consent', () => {
    localStorage.setItem(CONSENT_KEY, 'accepted');
    expect(callbackNeedsDocument(false)).toBe(false);
  });
  it('is false with no choice or a rejection', () => {
    expect(callbackNeedsDocument(true)).toBe(false);
    localStorage.setItem(CONSENT_KEY, 'rejected');
    expect(callbackNeedsDocument(true)).toBe(false);
  });
  it('is true once consent is accepted, or when gtag has loaded', () => {
    localStorage.setItem(CONSENT_KEY, 'accepted');
    expect(callbackNeedsDocument(true)).toBe(true);
    localStorage.clear();
    win.__etlGoogleLoaded = true;
    expect(callbackNeedsDocument(true)).toBe(true);
  });
  it('an opt-out marker beats stored acceptance', () => {
    localStorage.setItem(CONSENT_KEY, 'accepted');
    history.replaceState(null, '', '/#measurement-opt-out');
    expect(readStoredConsent()).toBe('rejected');
    expect(callbackNeedsDocument(true)).toBe(false);
  });
  it('is false without a window', () => {
    vi.stubGlobal('window', undefined);
    expect(callbackNeedsDocument(true)).toBe(false);
  });
});

describe('chatNeedsReload', () => {
  it('is true only when the tag is on the page without an accepted choice', () => {
    expect(chatNeedsReload()).toBe(false);
    win.__etlGoogleLoaded = true;
    expect(chatNeedsReload()).toBe(true);
    localStorage.setItem(CONSENT_KEY, 'accepted');
    expect(chatNeedsReload()).toBe(false);
  });
});

describe('sheet hold', () => {
  it('notifies release listeners only after the sheet is gone', () => {
    const order: string[] = [];
    const off = onPrivateFieldsReleased(() => order.push(`released:${privateFieldsMounted()}`));
    setSheetMounted(true);
    expect(privateFieldsMounted()).toBe(true);
    expect(order).toEqual([]);
    setSheetMounted(false);
    expect(order).toEqual(['released:false']);
    off();
    setSheetMounted(true);
    setSheetMounted(false);
    expect(order).toEqual(['released:false']);
  });
  it('treats a #help hash as mounted and releases when it clears with the sheet gone', () => {
    history.replaceState(null, '', '/#help');
    expect(privateFieldsMounted()).toBe(true);
    const listener = vi.fn();
    const off = onPrivateFieldsReleased(listener);
    setSheetMounted(true);
    history.replaceState(null, '', '/');
    setSheetMounted(false);
    expect(listener).toHaveBeenCalledTimes(1);
    off();
  });
  it('does not release while the hash still holds the sheet', () => {
    history.replaceState(null, '', '/#help');
    const listener = vi.fn();
    const off = onPrivateFieldsReleased(listener);
    setSheetMounted(true);
    setSheetMounted(false);
    expect(listener).not.toHaveBeenCalled();
    off();
  });
});
