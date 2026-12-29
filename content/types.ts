import type { M25ReferenceId } from './factcheck';

// Frozen content shapes (Lane 0). Lane D fills content/*.ts; Lane E renders them.

/** Human/verifier sign-off for local facts. `null` until checked; blocks go-live (plan D7 / Lane F gate). */
export type FactChecked = {
  by: string;
  date: string; // ISO yyyy-mm-dd
  source: 'OSM' | 'OS' | 'National Highways';
} | null;

export type Faq = { q: string; a: string };

/** Optional ISO yyyy-mm-dd of the page's last substantive edit: its sitemap lastmod (falls back to factcheck.checkedOn). */
export type Updated = { updatedOn?: string };

export type ServiceEntry = Updated & {
  /** Visible direct answer shown first in the page body (1-3 sentences). */
  answer?: Faq;
  slug: string;
  title: string; // < 60 chars
  metaDescription: string;
  h1: string;
  intro: string;
  sections: ReadonlyArray<{ heading: string; body: string }>;
  faqs: ReadonlyArray<Faq>;
  relatedAreaSlugs: ReadonlyArray<string>;
  /** Where the page's facts come from, rendered as a short "Sources" list after the sections. https only. */
  sources?: ReadonlyArray<ServiceSource>;
  /**
   * Set when the owner has confirmed only that the offering exists (van): the page makes no
   * emergency, roadside or timing claim, so its hero drops the "Roadside" tick and the emergency-page link is
   * relabelled. `fromPrice: false` hides the "Tyres from £X" pill where that figure would not apply.
   */
  offeringOnly?: { eyebrow: string; ctaHeading: string; fromPrice: boolean; /** false: the Service node carries no areaServed (no confirmed area for this offering). */ areaServed?: boolean };
};

export type ServiceSource = { label: string; url: string };

export type AreaKind = 'hub' | 'borough' | 'district' | 'corridor';

type AreaBase = Updated & {
  slug: string;
  name: string;
  /** Outside Greater London (e.g. Slough, Spelthorne): never shows the London arrival claim. */
  outsideLondon?: true;
  kind: AreaKind;
  title: string; // < 60 chars
  metaDescription: string;
  h1: string;
  intro: string;
  roads: ReadonlyArray<string>; // >= 5 named roads/junctions
  landmarks: ReadonlyArray<string>; // >= 3
  etaText: string;
  faqs: ReadonlyArray<Faq>; // 3 local FAQs
  safetyTip: string;
  neighbourSlugs: ReadonlyArray<string>;
  serviceSlugs: ReadonlyArray<string>;
  factChecked: FactChecked;
};

/** London and the towns around the M25: always placed under a hub (null only for the central hub) and M25 ranges. */
export type LondonAreaEntry = AreaBase & {
  county?: undefined;
  hubSlug: string | null; // spokes point to their hub
  m25RangeSlugs: ReadonlyArray<string>;
};

/**
 * A town beyond the M25 (Harlow to Leicester). `county` marks it as one: the hero shows the county instead of
 * "just outside London", and the areas index lists it in its own group. No London hub; an M25 range only where that
 * stretch is the way in (Harlow, Chelmsford, Basildon, Crawley).
 */
export type FarTownEntry = AreaBase & {
  outsideLondon: true;
  county: string;
  hubSlug?: undefined;
  m25RangeSlugs?: ReadonlyArray<string>;
};

export type AreaEntry = LondonAreaEntry | FarTownEntry;

export type M25Guidance = {
  heading: string;
  body: string;
  sourceRefs: ReadonlyArray<M25ReferenceId>;
};

export type M25MeetingPoint = {
  name: string;
  location: string;
  access: string;
  sourceRefs: ReadonlyArray<M25ReferenceId>;
};

export type M25Entry = Updated & {
  routeLabel: string; // Explicit junction-picker endpoints; never parsed from prose.
  slug: string; // e.g. "j1-j5"
  name: string;
  title: string;
  metaDescription: string;
  h1: string;
  intro: string;
  junctions: ReadonlyArray<{ number: string; name: string }>;
  sourceRefs: ReadonlyArray<M25ReferenceId>;
  meetingPoints: ReadonlyArray<M25MeetingPoint>;
  smartSections: ReadonlyArray<M25Guidance>;
  approachRoads: M25Guidance;
  roads: ReadonlyArray<string>;
  etaText: string;
  faqs: ReadonlyArray<Faq>;
  safetyTip: string;
  nearbyAreaSlugs: ReadonlyArray<string>;
  factChecked: FactChecked;
};

export type PriceRow = { item: string; from: string; note?: string; ownerConfirmed: boolean;
  /** Only true for owner-final figures. Placeholder rows leave it unset so they never reach JSON-LD. */
  jsonLdEligible?: boolean;
};
