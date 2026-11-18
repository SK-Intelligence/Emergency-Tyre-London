/**
 * Lede length in the hero: whole sentences up to at least ~3 phone lines (home hero intro is ~4).
 * Keeps the hero text (not the inline van backdrop) the mobile LCP element. Re-run the LCP check if lowered.
 */
const MIN_LEDE = 140;
const SENTENCE_END = /(?<=[.!?])\s+(?=[A-Z0-9£"‘“])/;

/**
 * Splits a page intro into a short hero lede and the rest (shown at the top of the body), so the dark
 * hero stays phone-sized. No copy is dropped: `${lede} ${rest}` reproduces the intro.
 */
export function splitIntro(intro: string): { lede: string; rest: string } {
  const text = intro.trim();
  const sentences = text.split(SENTENCE_END);
  if (sentences.length < 2) return { lede: text, rest: '' };
  let take = 1;
  while (take < sentences.length && sentences.slice(0, take).join(' ').length < MIN_LEDE) take += 1;
  return { lede: sentences.slice(0, take).join(' '), rest: sentences.slice(take).join(' ') };
}
