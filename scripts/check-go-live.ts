// Go-live gate. Keys on isIndexable() only (plan D7).
// Also blocks go-live while any area or M25 page is not fact-checked (doorway/accuracy risk).
import { GO_LIVE_REQUIRED, PLACEHOLDER_PHONE, goLiveOverride, goLiveVerdict, isIndexable, site } from '../lib/config';
import { areas } from '../content/areas';
import { m25Ranges } from '../content/m25';

const problems: string[] = [];

if (!isIndexable() && process.env.GO_LIVE !== '1') {
  console.log('check-go-live: site is not indexable here, nothing to gate. Use GO_LIVE=1 to force.');
  process.exit(0);
}

for (const key of GO_LIVE_REQUIRED) {
  if (key === 'domain' && /example\.co\.uk|\.vercel\.app/.test(site.domain)) problems.push(`site.domain is ${site.domain}, not the custom domain`);
  if (key === 'phone' && site.phone.e164 === PLACEHOLDER_PHONE.e164) problems.push('site.phone is still the Ofcom fictional placeholder');
  if (key === 'name' && !site.name.trim()) problems.push('site.name is empty');
}

const secret = process.env.QUEUE_SIGNING_SECRET ?? '';
if (Buffer.byteLength(secret) < 32) problems.push('QUEUE_SIGNING_SECRET is missing or shorter than 32 bytes');

const unchecked = [...areas, ...m25Ranges].filter((e) => !e.factChecked).map((e) => e.slug);
if (unchecked.length) {
  problems.push(`${unchecked.length} area/M25 pages are not fact-checked (factChecked is null): ${unchecked.join(', ')}. Tick them off against content/factcheck.ts first.`);
}

const verdict = goLiveVerdict(problems, goLiveOverride);
if (verdict.warnings.length) {
  const [override, ...rest] = verdict.warnings;
  console.warn(`check-go-live: ${override}.\ncheck-go-live: WARNINGS, still outstanding:\n - ${rest.join('\n - ')}`);
  process.exit(0);
}
if (verdict.exitCode) {
  console.error('check-go-live FAILED:\n - ' + problems.join('\n - '));
  process.exit(1);
}
console.log('check-go-live: config checks passed');
