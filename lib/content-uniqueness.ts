// Pure text-similarity helpers shared by scripts/area-uniqueness-report.ts and tests/borough-round3.test.ts.
// No route, config or server-only imports: callers pass plain text.

export type UniquenessPage = { id: string; text: string };

/** Lower-cased words with apostrophes dropped and other punctuation treated as spaces. */
export const words = (text: string) =>
  text.toLowerCase().replace(/[’']/g, '').replace(/[^a-z0-9]+/g, ' ').trim().split(' ').filter(Boolean);

/** Distinct word n-grams. */
export const grams = (text: string, n: number) => {
  const w = words(text);
  const out = new Set<string>();
  for (let i = 0; i + n <= w.length; i++) out.add(w.slice(i, i + n).join(' '));
  return out;
};

export const jaccard = (a: Set<string>, b: Set<string>) => {
  let inter = 0;
  for (const x of a) if (b.has(x)) inter++;
  return inter / (a.size + b.size - inter || 1);
};

/**
 * Per page: the share of its 5-word shingles used on at least half of the other pages (template) and on no
 * other page (unique). This is the "Unique" column of the area uniqueness report.
 */
export const uniqueShare = (pages: ReadonlyArray<UniquenessPage>) => {
  const sets = pages.map((p) => ({ id: p.id, sh5: grams(p.text, 5) }));
  const counts = new Map<string, number>();
  for (const p of sets) for (const s of p.sh5) counts.set(s, (counts.get(s) ?? 0) + 1);
  const half = (sets.length - 1) / 2;
  return new Map(
    sets.map((p) => {
      let template = 0;
      let unique = 0;
      for (const s of p.sh5) {
        const others = counts.get(s)! - 1;
        if (others >= half) template++;
        else if (others === 0) unique++;
      }
      return [p.id, { n: p.sh5.size, template: template / p.sh5.size, unique: unique / p.sh5.size }] as const;
    }),
  );
};

/** The text the report scores for an area or M25 page: intro, FAQs, safety tip, roads and (areas only) landmarks. */
export const localPageText = (p: {
  intro: string;
  faqs: ReadonlyArray<{ q: string; a: string }>;
  safetyTip: string;
  roads: ReadonlyArray<string>;
  landmarks?: ReadonlyArray<string>;
}) => [p.intro, ...p.faqs.flatMap((f) => [f.q, f.a]), p.safetyTip, ...p.roads, ...(p.landmarks ?? [])].join(' ');
