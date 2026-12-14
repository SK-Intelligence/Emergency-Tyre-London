import { describe, expect, it } from 'vitest';
import { maskLast3, maskPhone, validateUkMobile, waRecipient } from '@/lib/phone';

describe('validateUkMobile', () => {
  it.each([
    ['07123456789', '+447123456789'],
    ['07123 456789', '+447123456789'],
    ['07123-456-789', '+447123456789'],
    ['+447123456789', '+447123456789'],
    ['+44 7123 456789', '+447123456789'],
    ['+44 (0)7123 456789', '+447123456789'],
    ['447123456789', '+447123456789'],
    ['00447123456789', '+447123456789'],
    ['  07912345678 ', '+447912345678'],
  ])('accepts %s', (input, e164) => {
    const r = validateUkMobile(input);
    expect(r.ok).toBe(true);
    if (r.ok) expect(r.e164).toBe(e164);
  });

  it.each([
    '', '07', '0712345678', '071234567890', '02079460123', '+442079460123',
    '07012345678', '07612345678', '+33612345678', 'abcdefghijk', '+4471234567890', '07123 45678a',
  ])('rejects %j', (input) => {
    expect(validateUkMobile(input).ok).toBe(false);
  });

  it('gives a clear inline error', () => {
    const r = validateUkMobile('123');
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.error).toMatch(/UK mobile/);
  });
});

describe('masking', () => {
  it('shows only the last 3 digits', () => {
    expect(maskPhone('+447123456412')).toBe('07•••412');
    expect(maskLast3('+447123456412')).toBe('•••412');
    expect(maskPhone('+447123456412')).not.toContain('7123');
  });
});

describe('waRecipient (WhatsApp Cloud API "to")', () => {
  it.each([
    ['07123 456789', '447123456789'],
    ['+44 7123 456789', '447123456789'],
    ['0044 7123-456-789', '447123456789'],
    ['447123456789', '447123456789'],
    ['+44 (0)7123 456789', '447123456789'],
  ])('%s -> %s (E.164 digits, no +)', (input, out) => {
    expect(waRecipient(input)).toBe(out);
  });

  it.each(['', '020 7946 0000', '+1 415 555 0100', '+33 6 12 34 56 78', '07612 345678', '0712345', 'not a number'])(
    'rejects non-UK-mobile %j',
    (input) => {
      expect(waRecipient(input)).toBeNull();
    },
  );
});
