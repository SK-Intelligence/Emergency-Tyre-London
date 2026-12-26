import * as React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterAll, beforeEach, expect, it, vi } from 'vitest';

// Vitest compiles JSX with the classic runtime.
(globalThis as unknown as { React: typeof React }).React = React;
const nav = vi.hoisted(() => ({ path: '/' }));
vi.mock('next/navigation', () => ({ usePathname: () => nav.path }));

import { GoogleMeasurement } from '@/components/measurement/GoogleMeasurement';
import { site } from '@/lib/config';

const html = (path: string) => {
  nav.path = path;
  return renderToStaticMarkup(React.createElement(GoogleMeasurement, {
    settings: {} as never, publicPaths: ['/', '/prices'], canonicalOrigin: 'https://example.test', businessPhone: '07700900123',
  }));
};

const live = site.analytics.askConsent;
beforeEach(() => { nav.path = '/'; (site.analytics as { askConsent: boolean }).askConsent = true; });
afterAll(() => { (site.analytics as { askConsent: boolean }).askConsent = live; });

it('renders the docked notice on public pages, with nothing laid over the page', () => {
  for (const path of ['/', '/prices']) {
    expect(html(path)).toContain('consent-docked');
    expect(html(path)).toMatch(/^<section/);
  }
});

it('renders the home page the same when a scheduled rebuild reports its path as /index', () => {
  expect(html('/index')).toBe(html('/'));
});

it('keeps the notice in the page flow on private and unknown pages', () => {
  for (const path of ['/call-me-back', '/q/review', '/nope']) {
    expect(html(path)).toContain('measurement-banner');
    expect(html(path)).not.toContain('consent-docked');
  }
});

it('renders no notice anywhere when the question is switched off', () => {
  (site.analytics as { askConsent: boolean }).askConsent = false;
  for (const path of ['/', '/index', '/prices', '/call-me-back']) expect(html(path)).toBe('');
});
