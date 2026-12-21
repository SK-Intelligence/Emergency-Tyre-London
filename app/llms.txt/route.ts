import { claim } from '@/lib/claims';
import { isIndexable, motorwayServiceAreas, site } from '@/lib/config';
import { allPages, type PageMeta } from '@/lib/routes';
import { siteUrl } from '@/lib/seo';

// Statically prerendered like robots.ts, so isIndexable() is read at build time (preview builds -> 404).
export const dynamic = 'force-static';

// llms.txt (llmstxt.org) has no proven effect on AI search; it is a cheap, plain-text site summary.
// Facts come only from lib/config.ts, lib/claims.ts (claim(): firm wording only once the owner confirms it),
// content data and the page table: nothing hand-typed. Never add the registered office or any price other than
// site.trust.tyresFromGbp (scripts/check-forbidden-text.mjs --built scans this output). ## Facts lines are
// "Label: text" and never start with "- [" (that prefix is reserved for page links, tests/geo-crawl.test.ts).
const GROUPS: ReadonlyArray<{ heading: string; test: (path: string) => boolean }> = [
  { heading: 'Home', test: (p) => p === '/' },
  { heading: 'Services', test: (p) => p === '/services' || p.startsWith('/services/') },
  { heading: 'M25', test: (p) => p === '/emergency-tyre/m25' || p.startsWith('/emergency-tyre/m25/') },
  { heading: 'Areas', test: (p) => p === '/mobile-tyre-fitting' || p.startsWith('/mobile-tyre-fitting/') },
];

function facts(areas: readonly string[]): string[] {
  const t = site.trust;
  const included = [
    t.noHiddenFees && 'No hidden fees: price agreed before we set off',
    t.fullyInsured && 'Fully insured',
    t.workmanshipGuarantee && 'Workmanship guarantee on every fitting',
  ].filter(Boolean);
  return [
    `Process: ${claim('dispatchMinutes', 'areaEta')}`,
    ...(site.stats.tyresFitted ? [`Tyres fitted: ${site.stats.tyresFitted.toLocaleString('en-GB')}+`] : []),
    ...(site.stats.yearsTrading ? [`Years trading: ${site.stats.yearsTrading}`] : []),
    ...(included.length ? [`Included: ${included.join('. ')}.`] : []),
    ...(t.payments.length ? [`Payments: ${t.payments.join(', ')}`] : []),
    `Coverage: Greater London and the following areas: ${areas.join(', ')}. ${claim('londonArrival', 'faq')}`,
    ...(site.gbp ? [`Google profile: ${site.gbp.profileUrl}`] : []),
  ];
}

function body(): string {
  const url = siteUrl();
  const abs = (p: PageMeta) => (p.path === '/' ? url : `${url}${p.path}`);
  const line = (p: PageMeta) => `- [${p.title}](${abs(p)}): ${p.description}`;
  const areas = site.serviceAreas.filter((a) => a.gbp).map((a) => a.name);
  const motorways = Object.values(motorwayServiceAreas).map((a) => a.name);
  const sections = [
    ...GROUPS.map((g) => ({ heading: g.heading, pages: allPages.filter((p) => g.test(p.path)) })),
    { heading: 'Info', pages: allPages.filter((p) => !GROUPS.some((g) => g.test(p.path))) },
  ];
  const company = [site.legalName && `Operated by ${site.legalName}`, site.companyNo && `company no. ${site.companyNo}`]
    .filter(Boolean)
    .join(', ');
  return [
    `# ${site.name}`,
    '',
    `> 24/7 emergency mobile tyre fitting at the vehicle in Greater London and nearby towns${site.trust.tyresFromGbp ? `, with affordable tyres from £${site.trust.tyresFromGbp}` : ''}. Motorway cover: ${motorways.join('; ')}. Fitting is subject to safe and lawful access.`,
    '',
    `- Phone: ${site.phone.display}`,
    ...(site.trust.tyresFromGbp ? [`- Tyres from: £${site.trust.tyresFromGbp}, depending on size and brand`] : []),
    '- Hours: 24 hours, 7 days',
    `- Service areas: Greater London, ${motorways.join(', ')} and ${areas.join(', ')}`,
    ...(company ? [`- ${company}`] : []),
    '',
    '## Facts',
    '',
    ...facts(areas),
    ...sections.flatMap((s) => ['', `## ${s.heading}`, '', ...s.pages.map(line)]),
    '',
  ].join('\n');
}

export function GET(): Response {
  if (!isIndexable()) return new Response('Not found', { status: 404 });
  return new Response(body(), { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
}
