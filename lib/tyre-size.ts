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

/** Free text that isn't a recognised size: control/format characters removed, no links, at most 20 characters. */
export function cleanTyreSizeRaw(input: string): string | null {
  const v = input.replace(CONTROL_OR_FORMAT_ALL, ' ').replace(/\s+/g, ' ').trim();
  if (!v || v.length > TYRE_SIZE_RAW_MAX || LINK.test(v)) return null;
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
