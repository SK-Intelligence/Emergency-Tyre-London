// L2.5 answer slot: ContentPage falls back to content/answers.ts pageAnswers[path] only when the page passes no lead,
// and no pageAnswers key may belong to a page that already passes its own lead (it would never render).
import * as React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { faqPage, pricesPage } from '@/content/pages';
import { services } from '@/content/services';
import { servicePath } from '@/lib/routes';

// Vitest compiles JSX with the classic runtime; give it React without touching vitest.config.ts.
(globalThis as unknown as { React: typeof React }).React = React;

const MOCK = { q: 'Mocked fallback question?', a: 'Mocked fallback answer.' };
vi.mock('@/content/answers', () => ({ pageAnswers: { '/services': { q: 'Mocked fallback question?', a: 'Mocked fallback answer.' } } }));

async function render(lead?: React.ReactNode): Promise<string> {
  const { ContentPage } = await import('@/components/content/ContentPage');
  // children goes in as the third argument; the props object is typed without it.
  const hero = () => React.createElement('header', { 'data-test-hero': '' }, 'Hero');
  const props = { path: '/services', crumbs: [{ name: 'Services', path: '/services' }], h1: 'Services', intro: 'One. Two.', hero, lead };
  const el = React.createElement(ContentPage, props as Omit<React.ComponentProps<typeof ContentPage>, 'children'> as React.ComponentProps<typeof ContentPage>, React.createElement('p', null, 'child'));
  return renderToStaticMarkup(el).replace(/&#x27;/g, "'");
}

const count = (html: string, re: RegExp) => html.match(re)?.length ?? 0;

describe('ContentPage answer slot', () => {
  it('without a lead, renders the pageAnswers fallback as one AnswerBlock', async () => {
    const html = await render();
    expect(count(html, /data-answer-block/g)).toBe(1);
    expect(html).toContain(MOCK.q);
    expect(html).toContain(MOCK.a);
  });

  it('renders the page-type hero once, above the answer block', async () => {
    const html = await render();
    expect(count(html, /data-test-hero/g)).toBe(1);
    expect(html.indexOf('data-test-hero')).toBeLessThan(html.indexOf('data-answer-block'));
  });

  it('a null lead (service page without an answer) also falls back', async () => {
    const html = await render(null);
    expect(count(html, /data-answer-block/g)).toBe(1);
  });

  it('an explicit lead suppresses the fallback', async () => {
    const html = await render(React.createElement('p', { id: 'my-lead' }, 'Explicit lead'));
    expect(html).toContain('Explicit lead');
    expect(html).not.toContain(MOCK.q);
    expect(count(html, /data-answer-block/g)).toBe(0);
  });
});

describe('pageAnswers keys (real map)', () => {
  it('no key is a page that passes its own lead (services with answer, /prices, /faq)', async () => {
    const { pageAnswers } = await vi.importActual<typeof import('@/content/answers')>('@/content/answers');
    const withLead = new Set([
      ...services.filter((s) => s.answer).map((s) => servicePath(s.slug)),
      ...(pricesPage.answer ? [`/${pricesPage.slug}`] : []),
      ...(faqPage.answer ? [`/${faqPage.slug}`] : []),
    ]);
    expect(withLead.size).toBeGreaterThan(0);
    for (const key of Object.keys(pageAnswers)) expect(withLead.has(key), key).toBe(false);
  });
});
