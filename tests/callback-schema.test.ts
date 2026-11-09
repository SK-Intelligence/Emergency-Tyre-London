import { describe, expect, it } from 'vitest';
import { callbackSchema } from '@/lib/callback-schema';

const valid = {
  phone: '07123 456789',
  safe: true,
  location: { kind: 'geo', lat: 51.58, lng: -0.22, accuracy: 20 },
  problem: 'blowout',
  source: '/mobile-tyre-fitting/barnet',
  idempotencyKey: '7b0b0e8e-5c1d-4d52-9d33-0e2f6c1d9a11',
};

describe('callbackSchema', () => {
  it('accepts a valid payload and normalises the phone to E.164', () => {
    const r = callbackSchema.safeParse(valid);
    expect(r.success).toBe(true);
    if (r.success) expect(r.data.phone).toBe('+447123456789');
  });

  it('accepts a typed location', () => {
    expect(
      callbackSchema.safeParse({ ...valid, location: { kind: 'text', text: 'A406, Brent Cross' } }).success,
    ).toBe(true);
  });

  it.each([
    ['bad phone', { phone: '02079460123' }],
    ['bad problem', { problem: 'on_fire' }],
    ['lat out of range', { location: { kind: 'geo', lat: 91, lng: 0 } }],
    ['lng out of range', { location: { kind: 'geo', lat: 0, lng: 181 } }],
    ['short location text', { location: { kind: 'text', text: 'a' } }],
    ['long location text', { location: { kind: 'text', text: 'x'.repeat(201) } }],
    ['source not a path', { source: 'https://evil.example/' }],
    ['bad idempotency key', { idempotencyKey: 'not-a-uuid' }],
    ['safe not boolean', { safe: 'yes' }],
    ['unknown extra field', { admin: true }],
  ])('rejects %s', (_name, patch) => {
    expect(callbackSchema.safeParse({ ...valid, ...patch }).success).toBe(false);
  });

  it('rejects a missing required field', () => {
    const { phone: _phone, ...rest } = valid;
    expect(callbackSchema.safeParse(rest).success).toBe(false);
  });

  it('allows the honeypot field to pass through for the route to inspect', () => {
    const r = callbackSchema.safeParse({ ...valid, website: 'spam' });
    expect(r.success).toBe(true);
    if (r.success) expect(r.data.website).toBe('spam');
  });
});
