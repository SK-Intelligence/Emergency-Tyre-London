// Post-deploy refresh (deploy.yml, Authorization: Bearer ${REVALIDATE_SECRET}).
// The CI build cannot read the Places key (vercel pull writes secrets as placeholders), so every
// prerendered page ships with the reviews snapshot. This drops the cached reviews and the pages that
// show them, so the next visitor gets live Google data instead of waiting up to an hour for ISR.
import { createHash, timingSafeEqual } from 'node:crypto';
import { revalidatePath, revalidateTag } from 'next/cache';
import { REVIEWS_TAG } from '@/lib/google-reviews';
import { log } from '@/lib/log';
import { json } from '../_lib/http';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/** Every route that renders the Google rating badge or reviews (all have revalidate = 3600). */
const PATHS: ReadonlyArray<readonly [string, 'page'?]> = [
  ['/'],
  ['/services'],
  ['/mobile-tyre-fitting'],
  ['/services/[slug]', 'page'],
  ['/mobile-tyre-fitting/[slug]', 'page'],
];

function authorised(req: Request): boolean {
  const secret = process.env.REVALIDATE_SECRET;
  const got = req.headers.get('authorization');
  if (!secret || secret.length < 32 || !got) return false;
  const a = createHash('sha256').update(got).digest();
  const b = createHash('sha256').update(`Bearer ${secret}`).digest();
  return timingSafeEqual(a, b);
}

export async function POST(req: Request): Promise<Response> {
  if (!authorised(req)) return json({ ok: false, error: 'unauthorised' }, 401);
  revalidateTag(REVIEWS_TAG);
  for (const [path, type] of PATHS) revalidatePath(path, type);
  log('revalidate_ok', { paths: PATHS.length });
  return json({ ok: true, paths: PATHS.map(([p]) => p) });
}
