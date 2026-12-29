// Doorway-page guard (plan §7, §8): local pages must be genuinely unique and well-formed.
import { describe, expect, it } from 'vitest';
import { areas } from '@/content/areas';
import { site } from '@/lib/config';
import { m25Guide, m25Ranges } from '@/content/m25';
import { services } from '@/content/services';
import { faqPage, homeFaqs, homeSections, hubSections, pricesPage, safetyPage } from '@/content/pages';
import { pageClaims } from '@/content/factcheck';
import { pageAnswers } from '@/content/answers';
import type { Faq } from '@/content/types';

const MAX_JACCARD = 0.25;

/** Baseline floor: slugs that exist today must never vanish. New pages may be added freely, so counts are derived, not pinned. */
const BASELINE_AREA_SLUGS = [
  'central-london',
  'north-london',
  'south-london',
  'east-london',
  'west-london',
  'barnet',
  'enfield',
  'brent',
  'ealing',
  'hounslow',
  'croydon',
  'bromley',
  'greenwich',
  'newham',
  'kingston',
  'redbridge',
  'hillingdon',
  'harrow',
  'lambeth',
  'richmond',
  'hammersmith-fulham',
  'slough',
  'spelthorne',
  'sevenoaks',
  'epping-forest',
  'havering',
  'a406-north-circular',
];
const BASELINE_M25_SLUGS = [
  'j1a-j5',
  'j6-j10',
  'j11-j15',
  'j16-j21',
  'j22-j27',
  'j28-j31',
];
const BASELINE_SERVICE_SLUGS = [
  'puncture-repair',
  'tyre-blowout',
  'locking-wheel-nut-removal',
  'run-flat-tyres',
  'motorway-m25-callout',
  '24-7-emergency-tyre-fitting',
];

/** Word trigrams, lower-cased, punctuation stripped. */
function trigrams(text: string): Set<string> {
  const words = text
    .toLowerCase()
    .replace(/[’']/g, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
    .split(' ')
    .filter(Boolean);
  const out = new Set<string>();
  for (let i = 0; i + 2 < words.length; i++) out.add(`${words[i]} ${words[i + 1]} ${words[i + 2]}`);
  return out;
}

function jaccard(a: string, b: string): number {
  const A = trigrams(a);
  const B = trigrams(b);
  if (A.size === 0 || B.size === 0) return 0;
  let inter = 0;
  for (const t of A) if (B.has(t)) inter++;
  return inter / (A.size + B.size - inter);
}

/** Every pair whose similarity is over the threshold, as readable strings. */
function tooSimilar(items: ReadonlyArray<{ id: string; text: string }>): string[] {
  const bad: string[] = [];
  for (let i = 0; i < items.length; i++)
    for (let j = i + 1; j < items.length; j++) {
      const s = jaccard(items[i].text, items[j].text);
      if (s > MAX_JACCARD) bad.push(`${items[i].id} ~ ${items[j].id}: ${s.toFixed(2)}`);
    }
  return bad;
}

const faqText = (f: Faq) => `${f.q} ${f.a}`;

/** content/answers.ts: hand-written answers for home and the 3 hubs (pages without their own lead). */
const hubAnswers = Object.entries(pageAnswers).flatMap(([path, f]) => (f ? [{ path, ...f }] : []));
const faqPageQuestions = faqPage.groups.flatMap((g) => g.faqs.map((f) => f.q));

const localPages = [
  ...areas,
  ...m25Ranges,
];

const allMetaPages = [
  ...areas.map((p) => ({ id: `area:${p.slug}`, title: p.title, description: p.metaDescription, h1: p.h1 })),
  ...m25Ranges.map((p) => ({ id: `m25:${p.slug}`, title: p.title, description: p.metaDescription, h1: p.h1 })),
  ...services.map((p) => ({ id: `service:${p.slug}`, title: p.title, description: p.metaDescription, h1: p.h1 })),
  ...[pricesPage, faqPage, safetyPage].map((p) => ({ id: `page:${p.slug}`, title: p.title, description: p.metaDescription, h1: p.h1 })),
];

describe('inventory', () => {
  // Approved inventory: 5 hubs + 18 boroughs (16 London, plus Slough and Spelthorne) + A406 corridor = 24 areas,
  // plus the 3 L4 pilot pages (Sevenoaks, Epping Forest, Havering) = 27 baseline areas.
  // Counts are not pinned: new pages may be added, but no baseline slug may disappear.
  it('keeps every baseline area, M25 range and service', () => {
    expect(areas.map((a) => a.slug)).toEqual(expect.arrayContaining(BASELINE_AREA_SLUGS));
    expect(areas.filter((a) => a.outsideLondon).map((a) => a.slug)).toEqual(['slough', 'spelthorne', 'sevenoaks', 'epping-forest', 'reigate-and-banstead', 'windsor-and-maidenhead', 'gravesham', 'tandridge', 'beaconsfield-gerrards-cross', 'guildford', 'dacorum', 'dartford', 'st-albans', 'runnymede', 'welwyn-hatfield', 'elmbridge', 'hertsmere', 'thurrock', 'epsom-and-ewell', 'milton-keynes', 'bedford', 'aylesbury', 'oxford', 'cambridge', 'northampton', 'coventry', 'birmingham', 'leicester', 'stevenage', 'harlow', 'chelmsford', 'basildon', 'maidstone', 'bracknell', 'basingstoke', 'watford', 'luton', 'high-wycombe', 'reading', 'woking', 'crawley']);
    expect(m25Ranges.map((r) => r.slug)).toEqual(expect.arrayContaining(BASELINE_M25_SLUGS));
    expect(services.map((x) => x.slug)).toEqual(expect.arrayContaining(BASELINE_SERVICE_SLUGS));
  });

  it('has unique slugs within each collection', () => {
    for (const list of [areas, m25Ranges, services]) {
      const slugs = list.map((x) => x.slug);
      expect(new Set(slugs).size).toBe(slugs.length);
    }
  });
});

describe('metadata', () => {
  it.each(allMetaPages)('$id: title ≤ 60 chars, description ≤ 155 chars and mentions the phone CTA', (p) => {
    expect(p.title.length).toBeLessThanOrEqual(60);
    expect(p.description.length).toBeLessThanOrEqual(155);
    expect(p.description).toMatch(/call/i);
  });

  it('titles, descriptions and H1s are unique across every page', () => {
    for (const key of ['title', 'description', 'h1'] as const) {
      const values = allMetaPages.map((p) => p[key].toLowerCase());
      const dupes = values.filter((v, i) => values.indexOf(v) !== i);
      expect(dupes, `duplicate ${key}`).toEqual([]);
    }
  });
});

describe('local page shape', () => {
  it.each(areas)('area $slug: ≥5 roads, ≥3 landmarks, 3 FAQs, safety tip, ETA', (a) => {
    expect(a.roads.length).toBeGreaterThanOrEqual(5);
    expect(a.landmarks.length).toBeGreaterThanOrEqual(3);
    expect(a.faqs).toHaveLength(3);
    expect(a.safetyTip.length).toBeGreaterThan(60);
    expect(a.etaText).toMatch(/typically/);
  });

  it.each(m25Ranges)('m25 $slug: ≥5 roads, junction list, ≥4 FAQs, safety tip, ETA', (r) => {
    expect(r.roads.length).toBeGreaterThanOrEqual(5);
    expect(r.junctions.length).toBeGreaterThanOrEqual(4);
    expect(r.faqs.length).toBeGreaterThanOrEqual(4);
    expect(r.safetyTip.length).toBeGreaterThan(60);
    expect(r.etaText).toMatch(/typically/);
  });

  it.each(localPages)('$slug: intro is 110–180 words', (p) => {
    const words = p.intro.trim().split(/\s+/).length;
    expect(words).toBeGreaterThanOrEqual(110);
    expect(words).toBeLessThanOrEqual(180);
  });

  it('factChecked is either null (unconfirmed) or a complete sign-off with every worksheet claim checked', () => {
    for (const p of localPages) {
      if (p.factChecked === null) continue;
      expect(p.factChecked.by, p.slug).toBeTruthy();
      expect(p.factChecked.date, p.slug).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      const open = (pageClaims[p.slug] ?? []).filter((c) => c.status !== 'checked');
      expect(open.map((c) => c.claim), p.slug).toEqual([]);
    }
  });

  it('every area/M25 entry has a fact-check worksheet', () => {
    for (const p of localPages) expect(pageClaims[p.slug]?.length ?? 0, p.slug).toBeGreaterThanOrEqual(3);
  });
});

describe('west London hub FAQ', () => {
  it('names every area whose hub is west-london', () => {
    const hub = areas.find((a) => a.slug === 'west-london')!;
    const answer = hub.faqs.find((f) => f.q.includes('boroughs do you cover'))!.a.replace(/ and /g, ' & ');
    for (const a of areas.filter((x) => x.hubSlug === 'west-london')) {
      expect(answer, a.name).toContain(a.name.replace(/ and /g, ' & '));
    }
  });
});

describe('links resolve', () => {
  const areaSlugs = new Set(areas.map((a) => a.slug));
  const m25Slugs = new Set(m25Ranges.map((r) => r.slug));
  const serviceSlugs = new Set(services.map((s) => s.slug));

  it('area hub / neighbour / M25 / service links point at real pages', () => {
    for (const a of areas) {
      if (a.hubSlug) expect(areaSlugs.has(a.hubSlug), `${a.slug} hub`).toBe(true);
      for (const n of a.neighbourSlugs) expect(areaSlugs.has(n), `${a.slug} → ${n}`).toBe(true);
      for (const m of a.m25RangeSlugs ?? []) expect(m25Slugs.has(m), `${a.slug} → ${m}`).toBe(true);
      for (const s of a.serviceSlugs) expect(serviceSlugs.has(s), `${a.slug} → ${s}`).toBe(true);
    }
  });

  it('every non-hub area, far towns aside, belongs to a hub that lists it back', () => {
    for (const a of areas.filter((x) => x.kind !== 'hub' && !x.county)) {
      const hub = areas.find((h) => h.slug === a.hubSlug);
      expect(hub?.kind, `${a.slug} hub kind`).toBe('hub');
      expect(hub?.neighbourSlugs, `${a.hubSlug} lists ${a.slug}`).toContain(a.slug);
    }
  });

  it('M25 nearby areas and service related areas exist', () => {
    for (const r of m25Ranges) for (const n of r.nearbyAreaSlugs) expect(areaSlugs.has(n), `${r.slug} → ${n}`).toBe(true);
    for (const s of services) for (const n of s.relatedAreaSlugs) expect(areaSlugs.has(n), `${s.slug} → ${n}`).toBe(true);
  });
});

describe('direct answers', () => {
  const answers = [
    ...services.flatMap((s) => (s.answer ? [{ id: s.slug, a: s.answer.a }] : [])),
    ...[pricesPage, faqPage].flatMap((p) => (p.answer ? [{ id: p.slug, a: p.answer.a }] : [])),
    ...hubAnswers.map((h) => ({ id: h.path, a: h.a })),
  ];
  it('exist on 5 service pages (run-flat is covered by its FAQ), /prices, /faq, home, /mobile-tyre-fitting, /services and /emergency-tyre/m25', () => {
    // Baseline floor: these 11 answers must keep existing. New answers may be added.
    expect(answers.map((x) => x.id)).toEqual(
      expect.arrayContaining([
        'puncture-repair', 'tyre-blowout', 'locking-wheel-nut-removal', 'motorway-m25-callout', '24-7-emergency-tyre-fitting',
        'prices', 'faq', '/', '/mobile-tyre-fitting', '/services', '/emergency-tyre/m25',
      ]),
    );
    // No-op consistency guard, not coverage: it only checks the arithmetic against the source.
    expect(answers).toHaveLength(services.filter((s) => s.answer).length + [pricesPage, faqPage].filter((p) => p.answer).length + Object.values(pageAnswers).filter(Boolean).length);
    expect(hubAnswers.map((h) => h.path).sort()).toEqual(['/', '/emergency-tyre/m25', '/mobile-tyre-fitting', '/services']);
  });
  it.each(answers)('$id: 1-3 sentences', ({ a }) => {
    const n = a.trim().split(/(?<=[.!?])\s+(?=[A-Z])/).length;
    expect(n).toBeGreaterThanOrEqual(1);
    expect(n).toBeLessThanOrEqual(3);
  });
  it.each(hubAnswers)('$path: 40-60 words', ({ a }) => {
    const words = a.trim().split(/\s+/).length;
    expect(words).toBeGreaterThanOrEqual(40);
    expect(words).toBeLessThanOrEqual(60);
  });
  it('no page repeats a question between its answer and its FAQs', () => {
    for (const s of services) if (s.answer) expect(s.faqs.map((f) => f.q), s.slug).not.toContain(s.answer.q);
  });
  it('the home answer question is not a home FAQ and is not trigram-similar (> 0.25) to one', () => {
    const home = pageAnswers['/']!;
    expect(homeFaqs.map((f) => f.q)).not.toContain(home.q);
    for (const f of homeFaqs) expect(jaccard(home.q, f.q), f.q).toBeLessThanOrEqual(MAX_JACCARD);
  });
  it('hub answer questions are not /faq questions and are not trigram-similar (> 0.25) to them (the hubs render no FAQs)', () => {
    const qs = [...faqPageQuestions, ...(faqPage.answer ? [faqPage.answer.q] : [])];
    for (const h of hubAnswers.filter((x) => x.path !== '/')) {
      expect(qs, h.path).not.toContain(h.q);
      for (const q of qs) expect(jaccard(h.q, q), `${h.path} ~ ${q}`).toBeLessThanOrEqual(MAX_JACCARD);
    }
  });
});

describe('uniqueness (trigram Jaccard ≤ 0.25)', () => {
  it('intros', () => {
    const items = [
      ...localPages.map((p) => ({ id: p.slug, text: p.intro })),
      ...services.map((s) => ({ id: `service:${s.slug}`, text: s.intro })),
    ];
    expect(tooSimilar(items)).toEqual([]);
  });

  it('FAQs (question + answer) across every page', () => {
    const items = [
      ...localPages.flatMap((p) => p.faqs.map((f, i) => ({ id: `${p.slug}#${i + 1}`, text: faqText(f) }))),
      ...services.flatMap((s) => s.faqs.map((f, i) => ({ id: `service:${s.slug}#${i + 1}`, text: faqText(f) }))),
      ...faqPage.groups.flatMap((g) => g.faqs.map((f, i) => ({ id: `faq:${g.heading}#${i + 1}`, text: faqText(f) }))),
      ...pricesPage.faqs.map((f, i) => ({ id: `prices#${i + 1}`, text: faqText(f) })),
      ...homeFaqs.map((f, i) => ({ id: `home#${i + 1}`, text: faqText(f) })),
      ...services.flatMap((s) => (s.answer ? [{ id: `service:${s.slug}#answer`, text: faqText(s.answer) }] : [])),
      ...[pricesPage, faqPage].flatMap((p) => (p.answer ? [{ id: `${p.slug}#answer`, text: faqText(p.answer) }] : [])),
      ...hubAnswers.map((h) => ({ id: `${h.path}#answer`, text: faqText(h) })),
    ];
    expect(tooSimilar(items)).toEqual([]);
  });

  it('M25 meeting-point, motorway-layout and approach blocks', () => {
    const items = m25Ranges.flatMap((p) => [
      ...p.meetingPoints.map((m, i) => ({ id: `${p.slug}:meeting:${i}`, text: `${m.location} ${m.access}` })),
      ...p.smartSections.map((s, i) => ({ id: `${p.slug}:layout:${i}`, text: s.body })),
      { id: `${p.slug}:approaches`, text: p.approachRoads.body },
    ]);
    expect(tooSimilar(items)).toEqual([]);
  });

  it('safety tips', () => {
    expect(tooSimilar(localPages.map((p) => ({ id: p.slug, text: p.safetyTip })))).toEqual([]);
  });
});

describe('copy hygiene', () => {
  const everything = JSON.stringify({ areas, m25Ranges, services, pricesPage, faqPage, safetyPage, homeFaqs });

  it('renders no placeholder markers', () => {
    expect(everything).not.toMatch(/owner to confirm|\[todo|lorem|\{phone\}/i);
  });

  it('never claims reviews, ratings or fitter names', () => {
    expect(everything).not.toMatch(/★|\b\d(\.\d)? stars?\b|rated \d|\[sarah\]/i);
  });

  it('no price figure outside /prices other than tyresFromGbp (and the £2,500 statutory tread fine, and the £75 council release charge on the Aylesbury page)', () => {
    // Friarscroft car park's own charge for letting out a locked-in car: council page, factcheck.ts aylesbury.
    const ours = areas.map((a) => (a.slug === 'aylesbury' ? { ...a, faqs: a.faqs.map((f) => ({ ...f, a: f.a.replace('costs £75; that is the car park’s charge, not ours', '') })) } : a));
    const others = JSON.stringify({ areas: ours, m25Ranges, m25Guide, services, faqPage, safetyPage, homeFaqs, homeSections, hubSections });
    for (const m of others.match(/£\d+(?:,\d{3})*/g) ?? []) expect([`£${site.trust.tyresFromGbp}`, '£2,500']).toContain(m);
  });

  it('every /prices row is a "from" figure and the cheapest tyre row matches tyresFromGbp', () => {
    for (const row of pricesPage.rows) expect(row.from).toMatch(/^£\d+$/);
    expect(pricesPage.rows.find((r) => /budget tyre/i.test(r.item))?.from).toBe(`£${site.trust.tyresFromGbp}`);
  });
});


describe('five-word shingle uniqueness (Jaccard ≤ 0.20)', () => {
  const shingles = (text: string) => {
    const words = text.toLowerCase().replace(/[’']/g, '').replace(/[^a-z0-9]+/g, ' ').trim().split(/\s+/);
    return new Set(words.slice(0, -4).map((_, i) => words.slice(i, i + 5).join(' ')));
  };
  it('local pages, hub explainers and home sections have distinct useful content', () => {
    const items = [
      ...localPages.map((p) => ({ id: p.slug, text: [p.intro, ...p.roads, ...p.faqs.map(faqText), p.safetyTip, ...('meetingPoints' in p ? [...p.meetingPoints.flatMap((m) => [m.location, m.access]), ...p.smartSections.map((s) => s.body), p.approachRoads.body] : [])].join(' ') })),
      { id: 'm25:guide', text: [m25Guide.intro, ...m25Guide.steps, m25Guide.emergencyAreas, m25Guide.redX, m25Guide.location].join(' ') },
      ...services.flatMap((s) => [
        { id: `service:${s.slug}:intro`, text: s.intro },
        ...s.sections.map((section, i) => ({ id: `service:${s.slug}:${i}`, text: section.body })),
      ]),
      ...Object.entries(hubSections).flatMap(([id, sections]) => sections.map((s, i) => ({ id: `hub:${id}:${i}`, text: s.body }))),
      { id: 'home:services:intro', text: homeSections.services.intro },
      ...homeSections.services.cards.map((c) => ({ id: `home:service:${c.slug}`, text: c.body })),
      ...[homeSections.coverage, homeSections.pricing, homeSections.motorway, homeSections.repairs].map((s, i) => ({ id: `home:guide:${i}`, text: s.body })),
      ...hubAnswers.map((h) => ({ id: `answer:${h.path}`, text: faqText(h) })),
    ].map((p) => ({ id: p.id, words: shingles(p.text) }));
    const bad: string[] = [];
    for (let i = 0; i < items.length; i++) for (let j = i + 1; j < items.length; j++) {
      const a = items[i], b = items[j];
      const common = [...a.words].filter((w) => b.words.has(w)).length;
      const score = common / (a.words.size + b.words.size - common || 1);
      if (score > 0.20) bad.push(`${a.id} ~ ${b.id}: ${score.toFixed(3)}`);
    }
    expect(bad).toEqual([]);
  });
});
