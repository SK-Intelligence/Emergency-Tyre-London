// Shared bearer check for the Vercel Cron routes.
import { createHash, timingSafeEqual } from 'node:crypto';

export function cronAuthorised(req: Request): boolean {
  const secret = process.env.CRON_SECRET;
  const got = req.headers.get('authorization');
  if (!secret || !got) return false;
  const a = createHash('sha256').update(got).digest();
  const b = createHash('sha256').update(`Bearer ${secret}`).digest();
  return timingSafeEqual(a, b);
}
