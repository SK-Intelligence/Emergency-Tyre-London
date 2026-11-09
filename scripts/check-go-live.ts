// Go-live gate. Keys on isIndexable() only (plan D7).
// Lane F extends this with the factChecked gate over content/*.
import { GO_LIVE_REQUIRED, isIndexable, site } from '../lib/config';

const problems: string[] = [];

if (!isIndexable() && process.env.GO_LIVE !== '1') {
  console.log('check-go-live: site is not indexable here, nothing to gate. Use GO_LIVE=1 to force.');
  process.exit(0);
}

for (const key of GO_LIVE_REQUIRED) {
  if (key === 'domain' && site.domain.includes('example.co.uk')) problems.push('site.domain is still the placeholder');
  if (key === 'phone' && site.phone.e164 === '+442079460123') problems.push('site.phone is still the Ofcom fictional placeholder');
  if (key === 'name' && !site.name.trim()) problems.push('site.name is empty');
}

const secret = process.env.QUEUE_SIGNING_SECRET ?? '';
if (Buffer.byteLength(secret) < 32) problems.push('QUEUE_SIGNING_SECRET is missing or shorter than 32 bytes');

console.log('check-go-live: factChecked gate NOT CHECKED yet (added in Lane F with the content files)');

if (problems.length) {
  console.error('check-go-live FAILED:\n - ' + problems.join('\n - '));
  process.exit(1);
}
console.log('check-go-live: config checks passed');
