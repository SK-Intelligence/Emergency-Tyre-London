// Prints click counts from Upstash: day, type, path, count (indicative only).
//   npx tsx scripts/report-events.ts [days=7]
// Needs UPSTASH_REDIS_REST_URL/TOKEN (or KV_REST_API_*) in the environment. Reads only ev:* keys.
import { Redis } from '@upstash/redis';
import { redisEnv } from '../lib/redis';

const env = redisEnv();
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

const wanted = keys.filter((k) => k.split(':')[1] >= since).sort();
const counts = wanted.length ? await redis.mget<string[]>(...wanted) : [];
console.log('day       type             count  path');
const totals = new Map<string, number>();
wanted.forEach((k, i) => {
  const [, day, type, ...rest] = k.split(':');
  const n = Number(counts[i] ?? 0);
  totals.set(`${day}:${type}`, (totals.get(`${day}:${type}`) ?? 0) + n);
  console.log(`${day}  ${type.padEnd(15)}  ${String(n).padStart(5)}  ${rest.join(':')}`);
});
console.log('\nper-day totals');
for (const [k, n] of [...totals].sort()) console.log(`${k.replace(':', '  ')}  ${n}`);
console.log('\nCounts are indicative: no raw IP, bots and blocked beacons are not filtered; a daily cap applies.');
