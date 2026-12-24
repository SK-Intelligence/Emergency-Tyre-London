// Prints click counts from Upstash: day, type, path, count, then AI referrals by source over the same days.
// All counts are indicative only. ai_landing counts are spoofable (anyone can POST one) and unfiltered for bots.
//   npx tsx scripts/report-events.ts [days=7]
// Needs UPSTASH_REDIS_REST_URL (or KV_REST_API_URL) and a token. Prefers UPSTASH_REDIS_REST_READONLY_TOKEN /
// KV_REST_API_READ_ONLY_TOKEN; falls back to the read/write token. Reads only ev:* and evs:* keys.
import { Redis } from '@upstash/redis';
import { summariseEvents } from '../lib/events-report';
import { redisEnv } from '../lib/redis';

// Prefer the read-only token (this script only reads); fall back to the read/write token.
const base = redisEnv();
const readOnly = process.env.UPSTASH_REDIS_REST_READONLY_TOKEN || process.env.KV_REST_API_READ_ONLY_TOKEN;
const env = base && { url: base.url, token: readOnly || base.token };
if (!env) {
  console.error('report-events: set UPSTASH_REDIS_REST_URL and UPSTASH_REDIS_REST_TOKEN (or KV_REST_API_*).');
  process.exit(1);
}
const days = Math.max(1, Number(process.argv[2] ?? 7) || 7);
const since = new Date(Date.now() - (days - 1) * 86_400_000).toISOString().slice(0, 10).replaceAll('-', '');
const redis = new Redis({ ...env, automaticDeserialization: false, enableTelemetry: false });

const keys: string[] = [];
let cursor = '0';
do {
  const [next, batch] = await redis.scan(cursor, { match: 'ev:*', count: 500 });
  cursor = String(next);
  keys.push(...batch);
} while (cursor !== '0');

const wanted = keys.filter((k) => k.split(':')[1] >= since).sort((a, b) => a.localeCompare(b));
const counts = wanted.length ? await redis.mget<string[]>(...wanted) : [];
const { legacy, totals, ai } = summariseEvents(wanted, counts);
console.log('day       type             count  path');
for (const r of legacy) console.log(`${r.day}  ${r.type.padEnd(15)}  ${String(r.count).padStart(5)}  ${r.path}`);
console.log('\nper-day totals');
for (const t of totals) console.log(`${t.day}  ${t.type}  ${t.count}`);
const bySource = new Map<string, number>();
const sourceKeys: string[] = [];
cursor = '0';
do {
  const [next, batch] = await redis.scan(cursor, { match: 'evs:*', count: 500 });
  cursor = String(next);
  sourceKeys.push(...batch.filter((k) => k.split(':')[1] >= since));
} while (cursor !== '0');
const sourceCounts = sourceKeys.length ? await redis.mget<string[]>(...sourceKeys) : [];
sourceKeys.forEach((k, i) => { const id = k.split(':').slice(2).join('  '); bySource.set(id, (bySource.get(id) ?? 0) + (Number(sourceCounts[i]) || 0)); });
console.log('\ncontacts by visit source');
for (const [id, n] of [...bySource].sort(([a], [b]) => a.localeCompare(b))) console.log(`${id}  ${n}`);
console.log(`\nAI referrals by source over ${days} day${days === 1 ? '' : 's'}`);
console.log('(indicative lower bound: Copilot-in-Bing and Google AI Overviews look like organic search; the beacon can be');
console.log(' replayed with curl and there is no bot filter, so treat a sudden jump as suspect)');
console.log('source       landings  top paths');
for (const a of ai) console.log(`${a.src.padEnd(11)}  ${String(a.landings).padStart(8)}  ${a.topPaths.map((p) => `${p.path} (${p.count})`).join(', ')}`);
if (ai.length === 0) console.log('(none)');
console.log('\nCounts are indicative: no raw IP, bots and blocked beacons are not filtered; a daily cap applies.');
