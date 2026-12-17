// Customer-text guards shared by the server schema (lib/callback-schema.ts) and browser code
// (lib/tyre-size.ts). No dependencies, so importing them never pulls zod into the quick-help island.

/** Control and format characters, including bidi overrides. */
export const CONTROL_OR_FORMAT = /[\p{Cc}\p{Cf}]/u;
export const BARE_DOMAIN =
  /\b[a-z0-9-]+\.(?:co\.uk|org\.uk|uk|com|net|org|io|info|biz|xyz|app|link|site|online)\b/i;
export const LINK = new RegExp(`https?:\\/\\/|www\\.|${BARE_DOMAIN.source}`, 'i');
