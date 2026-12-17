// PR-C: movable pin (adjusted flag end to end) and the private /send-location page.
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { callbackSchema } from '@/lib/callback-schema';
import { locationText } from '@/lib/delivery/alert';
import { allPages } from '@/lib/routes';
import { clamp, project, unproject } from '@/components/quick-help/MiniMap';

const base = {
  phone: '07123 456412',
  safe: true,
  problem: 'not_sure',
  source: '/send-location',
  idempotencyKey: '7d3c0f4e-8b7a-4d0e-9a51-2c1f0b9e6a11',
};

describe('adjusted flag', () => {
  it('the schema accepts adjusted:boolean and old payloads without it', () => {
    expect(callbackSchema.safeParse({ ...base, location: { kind: 'geo', lat: 51.5, lng: -0.1, adjusted: true } }).success).toBe(true);
    expect(callbackSchema.safeParse({ ...base, location: { kind: 'geo', lat: 51.5, lng: -0.1, accuracy: 20 } }).success).toBe(true);
    expect(callbackSchema.safeParse({ ...base, location: { kind: 'geo', lat: 51.5, lng: -0.1, adjusted: 'yes' } }).success).toBe(false);
    expect(callbackSchema.safeParse({ ...base, location: { kind: 'text', text: 'A406', adjusted: true } }).success).toBe(false);
  });

  it('dispatch sees "Pin moved by customer" instead of the GPS accuracy', () => {
    expect(locationText({ kind: 'geo', lat: 51.5, lng: -0.1, accuracy: 20, adjusted: true }, 'IG1 4DR, Redbridge')).toBe(
      'https://maps.google.com/?q=51.50000,-0.10000 (Pin moved by customer, near IG1 4DR, Redbridge)',
    );
    expect(locationText({ kind: 'geo', lat: 51.5, lng: -0.1, accuracy: 20, adjusted: false })).toBe('https://maps.google.com/?q=51.50000,-0.10000 (±20 m)');
  });
});

describe('MiniMap maths', () => {
  it('project / unproject round-trip', () => {
    const { x, y } = project(51.55912, 0.07114);
    const p = unproject(x, y);
    expect(p.lat).toBeCloseTo(51.55912, 6);
    expect(p.lng).toBeCloseTo(0.07114, 6);
  });

  it('moves are clamped to 2 km from the phone fix', () => {
    const a = { lat: 51.5, lng: -0.1 };
    const near = { lat: 51.505, lng: -0.1 };
    expect(clamp(near, a)).toEqual(near);
    const far = clamp({ lat: 51.6, lng: -0.1 }, a);
    expect((far.lat - a.lat) * 111_320).toBeCloseTo(2000, 0);
  });
});

describe('/send-location', () => {
  it('is private: not in allPages, noindex in metadata and headers, GA private path', () => {
    expect(allPages.some((p) => p.path === '/send-location')).toBe(false);
    // Read as text: importing the page pulls in CSS, which vitest does not process.
    expect(readFileSync('app/send-location/page.tsx', 'utf8')).toContain('robots: { index: false, follow: false }');
    expect(readFileSync('lib/ga-events.ts', 'utf8')).toMatch(/PRIVATE_PATH = .*send-location/);
    expect(readFileSync('next.config.ts', 'utf8')).toMatch(/source: '\/send-location', headers: \[\{ key: 'X-Robots-Tag', value: 'noindex, nofollow' \}\]/);
  });

  it('posts through /api/callback with a honeypot and the UK mobile check, and never builds sms: links', () => {
    const src = readFileSync('components/send-location/SendLocation.tsx', 'utf8');
    expect(src).toContain("fetch('/api/callback'");
    expect(src).toContain('name="website"');
    expect(src).toContain('validateUkMobile');
    expect(src).not.toMatch(/sms:/);
  });

  it('is linked from the chat card and the footer', () => {
    expect(readFileSync('components/quick-help/LocationCard.tsx', 'utf8')).toContain('href="/send-location"');
    expect(readFileSync('components/layout/Footer.tsx', 'utf8')).toContain('href="/send-location"');
  });
});
