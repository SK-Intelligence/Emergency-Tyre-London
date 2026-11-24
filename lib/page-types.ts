// Dependency-free on purpose: scripts/check-jsonld.ts imports this outside the react-server condition,
// where lib/jsonld.ts (via lib/routes -> lib/registered-office, server-only) cannot load.

/** schema.org WebPage subtype per page (plan L2.1). FAQPage stays its own block on /faq, /prices and FAQ pages. */
export type PageType = 'WebPage' | 'CollectionPage' | 'AboutPage' | 'ContactPage';
export const PAGE_TYPES: ReadonlySet<string> = new Set<PageType>(['WebPage', 'CollectionPage', 'AboutPage', 'ContactPage']);
