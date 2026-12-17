// Tyre size: one rule for the chat field (browser) and the call-back schema (server).
// Car "205/55 R16", van "215/65 R16C", performance "225/40 ZR18", with an optional load index and
// speed symbol ("91V", dual load "109/107T"). Input is uppercased and its spaces collapsed first.
import { CONTROL_OR_FORMAT, LINK } from './text-guards';

export const TYRE_SIZE_PATTERN = /^\d{3}\/\d{2}\s?Z?R\s?\d{2}(C)?(\s?\d{2,3}(\/\d{2,3})?[A-Z])?$/;
/** Longest free-text answer kept when the size doesn't match the pattern ("tyreSizeRaw"). */
export const TYRE_SIZE_RAW_MAX = 20;

const PARTS = /^(\d{3})\/(\d{2})\s?(Z?)R\s?(\d{2})(C?)(?:\s?(\d{2,3}(?:\/\d{2,3})?)([A-Z]))?$/;
const CONTROL_OR_FORMAT_ALL = new RegExp(CONTROL_OR_FORMAT.source, 'gu');

/** Uppercase, trim and collapse runs of whitespace to one space. */
export const normaliseTyreSize = (input: string): string => input.toUpperCase().replace(/\s+/g, ' ').trim();

/** The size in its printed form ("215/65 R16C 109/107T"), or null when it isn't a tyre size. */
export function formatTyreSize(input: string): string | null {
  const v = normaliseTyreSize(input);
  if (!TYRE_SIZE_PATTERN.test(v)) return null;
  const m = PARTS.exec(v);
  if (!m) return null;
  const [, width, aspect, z, rim, c, load, speed] = m;
  return `${width}/${aspect} ${z}R${rim}${c}${load ? ` ${load}${speed}` : ''}`;
}

/** Characters kept in free text: enough for "16 inch", "205-55-16" or "R16C, 91V". Nothing else reaches dispatch. */
const RAW_DISALLOWED = /[^A-Za-z0-9 /.,-]/g;
/** 10+ digits once separators are ignored: a phone number, not a tyre size ("205 55 16 91" is 9). */
const PHONE_LIKE = /\d{10,}/;

/**
 * Free text that isn't a recognised size, for the dispatch alert. Only [A-Za-z0-9 /.,-] is kept (so no WhatsApp
 * markdown such as *bold* or ~strike~, no emoji or symbols), whitespace collapsed, at most 20 characters.
 * Dropped entirely when it holds a link or looks like a phone number.
 */
export function cleanTyreSizeRaw(input: string): string | null {
  const v = input.replace(CONTROL_OR_FORMAT_ALL, ' ').replace(RAW_DISALLOWED, ' ').replace(/\s+/g, ' ').trim();
  // LINK runs on the input too: stripping ':' would otherwise hide "https://".
  if (!v || v.length > TYRE_SIZE_RAW_MAX || LINK.test(input) || LINK.test(v) || PHONE_LIKE.test(v.replace(/[^0-9]/g, ''))) return null;
  return v;
}

export type TyreSizeFields = { tyreSize?: string; tyreSizeRaw?: string };

/**
 * What the chat sends for whatever the customer typed: a recognised size as `tyreSize`, other short text as
 * `tyreSizeRaw`, or nothing. Never throws and never blocks the call-back.
 */
export function tyreSizeFields(input: string | null | undefined): TyreSizeFields {
  if (!input?.trim()) return {};
  const size = formatTyreSize(input);
  if (size) return { tyreSize: size };
  const raw = cleanTyreSizeRaw(input.trim().slice(0, TYRE_SIZE_RAW_MAX));
  return raw ? { tyreSizeRaw: raw } : {};
}

/** Server side (lib/callback-schema.ts): a recognised size in printed form, else undefined (dropped). */
export const tyreSizeField = (v: string): string | undefined => formatTyreSize(v) ?? undefined;

/** Server side: short free text, else undefined (dropped). */
export const tyreSizeRawField = (v: string): string | undefined => cleanTyreSizeRaw(v) ?? undefined;
