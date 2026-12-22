import * as React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { beforeEach, expect, it, vi } from 'vitest';

// Vitest compiles JSX with the classic runtime.
(globalThis as unknown as { React: typeof React }).React = React;
const nav = vi.hoisted(() => ({ path: '/' }));
vi.mock('next/navigation', () => ({ usePathname: () => nav.path }));

import { GoogleMeasurement } from '@/components/measurement/GoogleMeasurement';

const html = (path: string) => {
  nav.path = path;
  return renderToStaticMarkup(React.createElement(GoogleMeasurement, {
    settings: {} as never, publicPaths: ['/', '/prices'], canonicalOrigin: 'https://example.test', businessPhone: '07700900123',
  }));
};

beforeEach(() => { nav.path = '/'; });

it('renders the docked notice and blur on public pages', () => {
  for (const path of ['/', '/prices']) {
    expect(html(path)).toContain('consent-docked');
    expect(html(path)).toContain('consent-blur');
  }
});

it('renders the home page the same when a scheduled rebuild reports its path as /index', () => {
  expect(html('/index')).toBe(html('/'));
});

it('keeps the notice in the page flow on private and unknown pages', () => {
  for (const path of ['/call-me-back', '/q/review', '/nope']) {
    expect(html(path)).toContain('measurement-banner');
    expect(html(path)).not.toContain('consent-docked');
    expect(html(path)).not.toContain('consent-blur');
  }
});
