import { describe, expect, it, vi } from 'vitest';
import {
  accuracyText,
  isRough,
  mapsLink,
  navigate,
  placeText,
  roughText,
  roundAccuracy,
  shareBody,
  whatsappUrl,
} from '@/lib/share-location';

const fix = { lat: 51.559123456, lng: 0.071144, accuracy: 20 };
const place = { postcode: 'IG1 4DR', area: 'Redbridge' };

describe('share-location', () => {
  it('maps link uses a fixed host and 5 dp', () => {
    expect(mapsLink(fix)).toBe('https://maps.google.com/?q=51.55912,0.07114');
    expect(mapsLink({ lat: -0.1, lng: -0.123456789 })).toBe('https://maps.google.com/?q=-0.10000,-0.12346');
  });

  it.each([
    [10, 'Accurate to about 10 m'],
    [3, 'Accurate to about 10 m'],
    [25, 'Accurate to about 30 m'],
    [26, 'Close, about 30 m'],
    [100, 'Close, about 100 m'],
  ])('accuracy %i m -> %s', (acc, text) => {
    expect(accuracyText(acc)).toBe(text);
    expect(isRough(acc)).toBe(false);
  });

  it('over 100 m or unknown is rough: no accuracy line, the amber line instead', () => {
    expect(accuracyText(101)).toBeNull();
    expect(isRough(101)).toBe(true);
    expect(roughText(450)).toBe("Your phone's location is rough (about 450 m). If the pin's wrong, tap Change and type the road.");
    expect(accuracyText(undefined)).toBeNull();
    expect(isRough(undefined)).toBe(true);
    expect(roughText(undefined)).toBe("Your phone's location is rough. If the pin's wrong, tap Change and type the road.");
    expect(roundAccuracy(Number.NaN)).toBeNull();
  });

  it('place text is a hint ("Near …"), area optional', () => {
    expect(placeText(place)).toBe('Near IG1 4DR · Redbridge');
    expect(placeText({ postcode: 'IG1 4DR', area: null })).toBe('Near IG1 4DR');
  });

  it('body carries the maps link, the postcode and the accuracy', () => {
    expect(shareBody(fix, place)).toBe('My location for tyre help: https://maps.google.com/?q=51.55912,0.07114 (near IG1 4DR, about 20 m)');
    expect(shareBody({ lat: 51.5, lng: -0.1 })).toBe('My location for tyre help: https://maps.google.com/?q=51.50000,-0.10000');
  });

  it('WhatsApp URL encodes &, #, ? and newlines and is null without a number', () => {
    const u = whatsappUrl(fix, { postcode: 'A&B #1?', area: 'x\ny' }, '447882375227')!;
    expect(u.startsWith('https://wa.me/447882375227?text=')).toBe(true);
    const q = u.slice('https://wa.me/447882375227?text='.length);
    expect(q).not.toMatch(/[&#?\n ]/);
    expect(decodeURIComponent(q)).toContain('maps.google.com/?q=51.55912,0.07114');
    expect(whatsappUrl(fix, place, null)).toBeNull();
  });

  it('no sms: URI is ever built', () => {
    expect(whatsappUrl(fix, place, '447882375227')).not.toMatch(/^sms:/);
  });

  it('navigate opens wa.me / maps in a new tab, or hands the URL to the e2e seam', () => {
    const open = vi.fn();
    navigate('https://wa.me/447882375227?text=x', { open } as never);
    expect(open).toHaveBeenCalledWith('https://wa.me/447882375227?text=x', '_blank', 'noopener');
    const seam = vi.fn();
    const open2 = vi.fn();
    navigate('https://maps.google.com/?q=1,2', { open: open2, __etlNavigate: seam } as never);
    expect(seam).toHaveBeenCalledWith('https://maps.google.com/?q=1,2');
    expect(open2).not.toHaveBeenCalled();
  });
});
