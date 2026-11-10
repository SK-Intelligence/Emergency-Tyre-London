import { describe, expect, it } from 'vitest';
import { callbackSchema } from '@/lib/callback-schema';

const base = {
  phone: '07123456412',
  safe: true,
  problem: 'puncture',
  source: '/',
  idempotencyKey: '7d9a6a3e-6b1f-4bb0-9a7e-1d4f0a8a9c11',
};
const withText = (text: string) => callbackSchema.safeParse({ ...base, location: { kind: 'text', text } });

describe('location.text hardening (security review #3)', () => {
  it.each([
    ['newline', 'A406\nBrent Cross'],
    ['tab', 'A406\tBrent Cross'],
    ['NUL', 'A406\u0000Brent'],
    ['bidi override RLO', 'A406 \u202Eetirw'],
    ['bidi isolate', 'A406 \u2066x\u2069'],
    ['zero-width joiner', 'A406\u200DBrent'],
    ['BOM mid-string (a leading one is trimmed)', 'A406\uFEFF Brent'],
    ['http link', 'see http://evil.test now'],
    ['https link', 'HTTPS://evil.test'],
    ['www link', 'go to www.evil.test'],
    ['bare .co.uk domain', 'call me via evil.co.uk'],
    ['bare .com domain', 'EVIL.com'],
    ['bare .online domain', 'see my-site.online'],
    ['bare .uk domain', 'promo.uk offer'],
  ])('rejects %s', (_n, text) => {
    expect(withText(text).success).toBe(false);
  });

  it.each(['A406 near Brent Cross', 'M25 J10 clockwise', 'SW1A 1AA', 'Tesco car park, Purley Way', "St. John's Wood", 'A406 near Brent Cross, NW4 3FP', 'M25 J23 hard shoulder', "Tesco car park, St John's Wood", 'Café on Ealing Broadway'])(
    'accepts %s',
    (text) => {
      expect(withText(text).success).toBe(true);
    },
  );
});
