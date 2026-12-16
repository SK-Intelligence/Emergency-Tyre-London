import { readFileSync, readdirSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const { revalidatePath, revalidateTag } = vi.hoisted(() => ({ revalidatePath: vi.fn(), revalidateTag: vi.fn() }));
vi.mock('next/cache', () => ({ revalidatePath, revalidateTag }));

import * as route from '@/app/api/revalidate/route';
import { REVIEWS_TAG } from '@/lib/google-reviews';

const SECRET = 'r'.repeat(40);
const call = (auth?: string) =>
  route.POST(new Request('http://localhost:3000/api/revalidate', { method: 'POST', headers: auth ? { authorization: auth } : {} }));

beforeEach(() => {
  vi.spyOn(console, 'log').mockImplementation(() => undefined);
  process.env.REVALIDATE_SECRET = SECRET;
});
afterEach(() => {
  delete process.env.REVALIDATE_SECRET;
  vi.restoreAllMocks();
  revalidatePath.mockReset();
  revalidateTag.mockReset();
});

describe('POST /api/revalidate', () => {
  it('rejects missing, wrong or unprefixed tokens and revalidates nothing', async () => {
    expect((await call()).status).toBe(401);
    expect((await call('Bearer wrong')).status).toBe(401);
    expect((await call(SECRET)).status).toBe(401);
    expect(revalidatePath).not.toHaveBeenCalled();
    expect(revalidateTag).not.toHaveBeenCalled();
  });

  it('fails closed when the secret is unset or shorter than 32 characters', async () => {
    delete process.env.REVALIDATE_SECRET;
    expect((await call('Bearer ')).status).toBe(401);
    process.env.REVALIDATE_SECRET = 'short';
    expect((await call('Bearer short')).status).toBe(401);
    expect(revalidateTag).not.toHaveBeenCalled();
  });

  it('valid bearer drops the reviews tag and every page that shows reviews', async () => {
    const r = await call(`Bearer ${SECRET}`);
    expect(r.status).toBe(200);
    expect(r.headers.get('cache-control')).toContain('no-store');
    expect(revalidateTag).toHaveBeenCalledWith(REVIEWS_TAG);
    const paths = revalidatePath.mock.calls.map((c) => c[0]);
    expect(paths).toEqual(['/', '/services', '/mobile-tyre-fitting', '/services/[slug]', '/mobile-tyre-fitting/[slug]']);
  });

  it('has no GET handler (a crawler or link preview cannot trigger it)', () => {
    expect((route as Record<string, unknown>).GET).toBeUndefined();
  });
});

/** Every page with hourly ISR (the routes that show reviews) as a route pattern, e.g. /services/[slug]. */
function hourlyIsrRoutes(dir = join(process.cwd(), 'app')): string[] {
  const out: string[] = [];
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    const p = join(dir, e.name);
    if (e.isDirectory()) out.push(...hourlyIsrRoutes(p));
    else if (e.name === 'page.tsx' && /export const revalidate = 3600/.test(readFileSync(p, 'utf8'))) {
      const rel = relative(join(process.cwd(), 'app'), dir).split(sep).filter((s) => s && !s.startsWith('('));
      out.push(`/${rel.join('/')}`);
    }
  }
  return out;
}

describe('revalidate coverage', () => {
  it('covers every page that refreshes reviews hourly (a new one must be added to PATHS)', async () => {
    process.env.REVALIDATE_SECRET = SECRET;
    await call(`Bearer ${SECRET}`);
    const covered = revalidatePath.mock.calls.map((c) => c[0]);
    const pages = hourlyIsrRoutes();
    expect(pages.length).toBeGreaterThanOrEqual(5);
    for (const p of pages) expect(covered).toContain(p);
  });
});
