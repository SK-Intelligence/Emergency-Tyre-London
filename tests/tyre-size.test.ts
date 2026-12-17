// lib/tyre-size.ts: one rule for the chat field and the call-back schema, and the dispatch text it produces.
import { describe, expect, it } from 'vitest';
import { callbackSchema } from '@/lib/callback-schema';
import { type CallbackAlert, tyreSizeText } from '@/lib/delivery/alert';
import { callbackEmail } from '@/lib/delivery/email';
import { callbackBodyParams, problemLine } from '@/lib/delivery/whatsapp';
import { cleanTyreSizeRaw, formatTyreSize, TYRE_SIZE_PATTERN, tyreSizeFields } from '@/lib/tyre-size';

describe('formatTyreSize', () => {
  it.each([
    // car
    ['205/55 R16', '205/55 R16'],
    ['205/55R16', '205/55 R16'],
    ['205/55 r16', '205/55 R16'],
    ['  205/55   R16  ', '205/55 R16'],
    ['205/55R16 91V', '205/55 R16 91V'],
    ['205/55 R16 91v', '205/55 R16 91V'],
    ['205/55 R1691V', '205/55 R16 91V'],
    // van (C) and dual load index
    ['215/65 R16C', '215/65 R16C'],
    ['215/65r16c', '215/65 R16C'],
    ['215/65 R16C 109/107T', '215/65 R16C 109/107T'],
    ['215/65R16C109/107T', '215/65 R16C 109/107T'],
    // performance ZR
    ['225/40 ZR18', '225/40 ZR18'],
    ['225/40ZR18 92Y', '225/40 ZR18 92Y'],
    ['255/35 zr19 96y', '255/35 ZR19 96Y'],
  ])('%j -> %j', (input, out) => {
    expect(formatTyreSize(input)).toBe(out);
  });

  it.each(['', '16 inch', '205/55', '205-55-16', '205/55 R16 9', '205/55 R16 91', '2055/55 R16', '205/55 R16X', '205/55 R16 1234V', 'R16'])(
    'not a size: %j',
    (input) => {
      expect(formatTyreSize(input)).toBeNull();
    },
  );

  it('the shared pattern is the one in the plan', () => {
    expect(TYRE_SIZE_PATTERN.source).toBe(String.raw`^\d{3}\/\d{2}\s?Z?R\s?\d{2}(C)?(\s?\d{2,3}(\/\d{2,3})?[A-Z])?$`);
  });
});

describe('tyreSizeFields (what the chat sends)', () => {
  it('empty or blank -> nothing at all, so the payload is unchanged', () => {
    expect(tyreSizeFields(undefined)).toEqual({});
    expect(tyreSizeFields('')).toEqual({});
    expect(tyreSizeFields('   ')).toEqual({});
  });
  it('a recognised size -> tyreSize in printed form', () => {
    expect(tyreSizeFields('215/65r16c')).toEqual({ tyreSize: '215/65 R16C' });
  });
  it('other short text -> tyreSizeRaw, never rejected over format', () => {
    expect(tyreSizeFields('16 inch alloys')).toEqual({ tyreSizeRaw: '16 inch alloys' });
  });
  it('long text is cut to 20 characters', () => {
    expect(tyreSizeFields('it says 205 55 something 16 on it')).toEqual({ tyreSizeRaw: 'it says 205 55 somet' });
  });
  it('only [A-Za-z0-9 /.,-] is kept: WhatsApp markdown, emoji and symbols are stripped', () => {
    expect(tyreSizeFields('*16 inch*')).toEqual({ tyreSizeRaw: '16 inch' });
    expect(tyreSizeFields('_R16_ ~91V~ `x`')).toEqual({ tyreSizeRaw: 'R16 91V x' });
    expect(tyreSizeFields('205-55-16, 91V.')).toEqual({ tyreSizeRaw: '205-55-16, 91V.' });
    expect(tyreSizeFields('16" 🚗 <b>')).toEqual({ tyreSizeRaw: '16 b' });
    expect(tyreSizeFields('***')).toEqual({});
  });

  it('a phone number is dropped, a long tyre string is not', () => {
    expect(tyreSizeFields('07123 456789')).toEqual({});
    expect(tyreSizeFields('+44 7123 456 789')).toEqual({});
    expect(tyreSizeFields('205 55 16 91')).toEqual({ tyreSizeRaw: '205 55 16 91' });
  });

  it('control and format characters are stripped; links are dropped', () => {
    expect(tyreSizeFields('16\u202Einch')).toEqual({ tyreSizeRaw: '16 inch' });
    expect(tyreSizeFields('evil.co.uk')).toEqual({});
    expect(tyreSizeFields('www.x')).toEqual({});
    expect(cleanTyreSizeRaw('https://x')).toBeNull();
  });
});

describe('callback schema: optional tyre size', () => {
  const valid = {
    phone: '07123 456789',
    safe: true,
    location: { kind: 'geo', lat: 51.58, lng: -0.22, accuracy: 20 },
    problem: 'blowout',
    source: '/mobile-tyre-fitting/barnet',
    idempotencyKey: '7b0b0e8e-5c1d-4d52-9d33-0e2f6c1d9a11',
  };

  it('old payloads (no tyre size) still pass and gain no keys', () => {
    const r = callbackSchema.safeParse(valid);
    expect(r.success).toBe(true);
    expect(r.data?.tyreSize).toBeUndefined();
    expect(r.data?.tyreSizeRaw).toBeUndefined();
  });

  it('a size is re-checked and normalised on the server', () => {
    expect(callbackSchema.parse({ ...valid, tyreSize: '215/65r16c 109/107t' }).tyreSize).toBe('215/65 R16C 109/107T');
  });

  it('free text up to 20 characters is kept', () => {
    expect(callbackSchema.parse({ ...valid, tyreSizeRaw: '16 inch alloys' }).tyreSizeRaw).toBe('16 inch alloys');
  });

  it.each([
    ['tyreSize', 'not a size'],
    ['tyreSize', 42],
    ['tyreSizeRaw', 'x'.repeat(21)],
    ['tyreSizeRaw', 'see evil.co.uk'],
    ['tyreSizeRaw', ''],
    ['tyreSizeRaw', '\u0007\u202E'],
    ['tyreSizeRaw', '07123 456789'],
    ['tyreSizeRaw', '*~_'],
  ])('a bad %s (%j) is dropped, and the call-back still goes through', (key, value) => {
    const r = callbackSchema.safeParse({ ...valid, [key]: value });
    expect(r.success).toBe(true);
    expect(r.data?.[key as 'tyreSize' | 'tyreSizeRaw']).toBeUndefined();
  });

  it('the server applies the same character allow-list', () => {
    expect(callbackSchema.parse({ ...valid, tyreSizeRaw: '*16 inch*' }).tyreSizeRaw).toBe('16 inch');
  });

  it('control and format characters (bidi overrides) are stripped on the server too', () => {
    expect(callbackSchema.parse({ ...valid, tyreSizeRaw: '16\u202Einch' }).tyreSizeRaw).toBe('16 inch');
    expect(callbackSchema.parse({ ...valid, tyreSizeRaw: 'a\u0007b' }).tyreSizeRaw).toBe('a b');
  });

  it('the schema is still strict about other unknown keys', () => {
    expect(callbackSchema.safeParse({ ...valid, tyre: '205/55 R16' }).success).toBe(false);
  });
});

describe('dispatch alert', () => {
  const alert = (over: Partial<CallbackAlert> = {}): CallbackAlert => ({
    requestId: 'AbCdEfGhIjKlMnOpQrStUv',
    problem: 'puncture',
    safe: true,
    phoneE164: '+447123456412',
    location: { kind: 'geo', lat: 51.58, lng: -0.22 },
    createdAt: Date.UTC(2026, 10, 9, 2, 14),
    source: '/mobile-tyre-fitting/barnet',
    position: 2,
    linkBase: 'http://localhost:3000',
    ...over,
  });

  it('tyreSizeText: size, as typed, or not given', () => {
    expect(tyreSizeText({ tyreSize: '205/55 R16 91V' })).toBe('205/55 R16 91V');
    expect(tyreSizeText({ tyreSizeRaw: '16 inch' })).toBe('16 inch (as typed)');
    expect(tyreSizeText({ tyreSize: null, tyreSizeRaw: null })).toBe('not given');
    expect(tyreSizeText({})).toBe('not given');
  });

  it('WhatsApp: no size -> the problem line is exactly as before', () => {
    expect(problemLine(alert())).toBe('Puncture');
    expect(callbackBodyParams(alert())[0]).toBe('Puncture');
  });

  it('WhatsApp: a size rides on the problem line (the approved template has no slot for it)', () => {
    expect(callbackBodyParams(alert({ tyreSize: '205/55 R16 91V' }))).toMatchInlineSnapshot(`
      [
        "Puncture · tyre 205/55 R16 91V",
        "Yes",
        "+447123456412",
        "https://maps.google.com/?q=51.58000,-0.22000",
        "02:14 Mon 9 Nov",
        "/mobile-tyre-fitting/barnet",
        "2nd",
      ]
    `);
    expect(callbackBodyParams(alert({ tyreSizeRaw: '16 inch' }))[0]).toBe('Puncture · tyre 16 inch (as typed)');
  });

  it('email: a Tyre size row under Problem, "not given" when absent', () => {
    const lines = (a: CallbackAlert) => callbackEmail(a).text.split('\n').slice(0, 3);
    expect(lines(alert({ tyreSize: '215/65 R16C 109/107T' }))).toMatchInlineSnapshot(`
      [
        "Problem: Puncture",
        "Tyre size: 215/65 R16C 109/107T",
        "Safe location: Yes",
      ]
    `);
    expect(lines(alert())[1]).toBe('Tyre size: not given');
    expect(callbackEmail(alert({ tyreSize: '205/55 R16' })).html).toContain('<td><b>Tyre size</b></td><td>205/55 R16</td>');
  });

  it('raw text is defanged again on the way out', () => {
    expect(tyreSizeText({ tyreSizeRaw: 'x.co.uk' })).toBe('x[.]co[.]uk (as typed)');
  });
});
