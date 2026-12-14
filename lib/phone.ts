// UK mobile validation + masking. Mobile ranges are 071-075 and 077-079
// (070 = personal numbers, 076 = pagers: both excluded).

export type PhoneResult =
  | { ok: true; e164: string; national: string }
  | { ok: false; error: string };

export const PHONE_ERROR = 'Enter a UK mobile number, like 07123 456789';

export function validateUkMobile(input: string): PhoneResult {
  let s = (input ?? '').trim().replace(/[\s\-().]/g, '');
  if (s.startsWith('+44')) s = '0' + s.slice(3);
  else if (s.startsWith('0044')) s = '0' + s.slice(4);
  else if (s.startsWith('44') && s.length === 12) s = '0' + s.slice(2);
  // "+44 (0)7123..." leaves a stray 0 after the country code
  if (s.startsWith('007')) s = s.slice(1);
  if (!/^07[1-57-9]\d{8}$/.test(s)) return { ok: false, error: PHONE_ERROR };
  return { ok: true, e164: '+44' + s.slice(1), national: s };
}

/** "+447123456412" -> "07•••412" (shown to the customer). */
export function maskPhone(e164: string): string {
  const digits = e164.replace(/\D/g, '');
  return `07•••${digits.slice(-3)}`;
}

/** "+447123456412" -> "•••412" (stored in the queue hash, last 3 digits only). */
export function maskLast3(e164: string): string {
  return `•••${e164.replace(/\D/g, '').slice(-3)}`;
}

/**
 * WhatsApp Cloud API recipient: E.164 digits without "+", UK mobiles only
 * ("07123 456789" / "+447123456789" -> "447123456789"). null for anything else.
 */
export function waRecipient(input: string): string | null {
  const r = validateUkMobile(input);
  return r.ok ? r.e164.slice(1) : null;
}
