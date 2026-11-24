/**
 * AI crawler user-agent tokens, named in robots.txt (app/robots.ts). Each group gets the same rules as `*`:
 * the named groups document intent and guard against a future default-deny, since a named group does not
 * inherit `*`. Every UA receives the same content.
 * - search: index pages for AI search answers (with citations)
 * - userFetch: fetch a page live when a user asks about it
 * - training: model training. Allowed by default (owner decision, plan geo-round2 §5.8): opting out is
 *   removing this group or giving it `disallow: '/'`. Allowing it has no effect on Search.
 * Re-check the tokens against the vendors' docs each quarter.
 */
export const AI_CRAWLERS = {
  search: ['OAI-SearchBot', 'Claude-SearchBot', 'PerplexityBot', 'Bingbot'],
  userFetch: ['ChatGPT-User', 'Claude-User', 'Perplexity-User'],
  training: ['GPTBot', 'ClaudeBot', 'Google-Extended', 'Applebot-Extended', 'CCBot'],
} as const;
