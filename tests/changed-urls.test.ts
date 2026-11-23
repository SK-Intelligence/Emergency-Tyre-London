import { describe, expect, it } from 'vitest';
import { changedPaths, isSiteWide, matches, routeOf, tableOf } from '../scripts/changed-urls';
import { checkedOn } from '@/content/factcheck';

const before = { '/': '2026-11-16', '/a': '2026-11-16', '/m/x': '2026-11-16', '/m/y': '2026-11-16', '/gone': '2026-11-16' };
const after = { '/': '2026-11-16', '/a': '2026-11-16', '/m/x': '2026-11-16', '/m/y': '2026-11-16', '/new': '2026-11-20' };

describe('routeOf / matches', () => {
  it('maps page.tsx files to routes, and nothing else', () => {
    expect(routeOf('app/page.tsx')).toBe('/');
    expect(routeOf('app/contact/page.tsx')).toBe('/contact');
    expect(routeOf('app/m/[slug]/page.tsx')).toBe('/m/[slug]');
    expect(routeOf('app/contact/page.test.tsx')).toBeNull();
    expect(routeOf('app/contact/xpage.tsx')).toBeNull();
    expect(routeOf('lib/page.tsx')).toBeNull();
  });
  it('matches static, [slug] and [...slug] routes', () => {
    expect(matches('/m/[slug]', '/m/x')).toBe(true);
    expect(matches('/m/[slug]', '/m/x/y')).toBe(false);
    expect(matches('/m/[...slug]', '/m/x/y')).toBe(true);
    expect(matches('/a.b', '/aXb')).toBe(false);
    expect(matches('/', '/a')).toBe(false);
  });
});

describe('changedPaths', () => {
  it('lists new and deleted pages', () => {
    expect(changedPaths(before, after, [])).toEqual(['/new', '/gone']);
  });
  it('lists pages whose updatedOn changed', () => {
    expect(changedPaths(before, { ...after, '/a': '2026-11-21' }, [])).toContain('/a');
  });
  it('a dynamic page file changes every page it renders', () => {
    expect(changedPaths(before, after, ['app/m/[slug]/page.tsx'])).toEqual(['/m/x', '/m/y', '/new', '/gone']);
  });
  it('the root page file changes only /', () => {
    expect(changedPaths(before, after, ['app/page.tsx'])).toEqual(['/', '/new', '/gone']);
  });
  it('a site-wide change submits every page', () => {
    for (const f of ['components/layout/StickyCallBar.tsx', 'app/layout.tsx', 'app/globals.css', 'lib/config.ts']) {
      expect(isSiteWide([f]), f).toBe(true);
      expect(changedPaths(before, after, [f]).sort()).toEqual(['/', '/a', '/gone', '/m/x', '/m/y', '/new']);
    }
    expect(isSiteWide(['lib/queue.ts', 'content/areas.ts', 'README.md'])).toBe(false);
  });
  it('no change gives nothing', () => {
    expect(changedPaths(before, before, ['README.md'])).toEqual([]);
  });
});

describe('tableOf', () => {
  it('falls back to checkedOn when updatedOn is missing', () => {
    expect(tableOf([{ path: '/x' }, { path: '/y', updatedOn: '2026-11-16' }])).toEqual({ '/x': checkedOn, '/y': '2026-11-16' });
  });
});
