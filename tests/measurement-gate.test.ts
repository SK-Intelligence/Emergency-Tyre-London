import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { site } from '../lib/config';
import { CONSENT_KEY } from '../lib/google-measurement';
import { chatNeedsReload, onPrivateFieldsReleased, privateFieldsMounted, readStoredConsent, rejectSaved, setSheetMounted } from '../lib/measurement-gate';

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

describe('readStoredConsent', () => {
  it('an opt-out marker beats stored acceptance', () => {
    localStorage.setItem(CONSENT_KEY, 'accepted');
    history.replaceState(null, '', '/#measurement-opt-out');
    expect(readStoredConsent()).toBe('rejected');
  });
  it('nothing saved: unanswered while the question is on, measured when it is off; a saved Reject always wins', () => {
    const analytics = site.analytics as { askConsent: boolean };
    const live = analytics.askConsent;
    try {
      analytics.askConsent = true;
      expect(readStoredConsent()).toBeNull();
      analytics.askConsent = false;
      expect(readStoredConsent()).toBe('accepted');
      localStorage.setItem(CONSENT_KEY, 'rejected');
      expect(readStoredConsent()).toBe('rejected');
      localStorage.clear();
      vi.stubGlobal('document', { cookie: 'etl_measurement_optout=1' });
      expect(readStoredConsent()).toBe('rejected');
      vi.stubGlobal('document', { cookie: '' });
      vi.stubGlobal('localStorage', { getItem: () => { throw new Error('blocked'); } });
      expect(readStoredConsent()).toBeNull();
    } finally { analytics.askConsent = live; }
  });
});

describe('rejectSaved', () => {
  it('is true for a stored Reject or the opt-out cookie, never for the link marker alone', () => {
    history.replaceState(null, '', '/#measurement-opt-out');
    expect(rejectSaved()).toBe(false);
    localStorage.setItem(CONSENT_KEY, 'accepted');
    expect(rejectSaved()).toBe(false);
    localStorage.setItem(CONSENT_KEY, 'rejected');
    expect(rejectSaved()).toBe(true);
    localStorage.clear();
    vi.stubGlobal('document', { cookie: 'a=b; etl_measurement_optout=1' });
    expect(rejectSaved()).toBe(true);
  });
});

describe('chatNeedsReload', () => {
  it('depends only on Google running in this document, never on the cookie choice', () => {
    for (const choice of [null, 'accepted', 'rejected']) {
      localStorage.clear();
      if (choice) localStorage.setItem(CONSENT_KEY, choice);
      win.__etlGoogleLoaded = undefined;
      expect(chatNeedsReload()).toBe(false);
      win.__etlGoogleLoaded = true;
      expect(chatNeedsReload()).toBe(true);
    }
  });
  it('is false without a window', () => {
    vi.stubGlobal('window', undefined);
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
