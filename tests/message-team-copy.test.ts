// "Message our 24/7 team" relabel (SEO3 lane M): copy only. The wording is gated through lib/claims.ts
// (teamMessage247); this file lints the source for literals, the claim boundary (no "instant", no ETAs),
// the "we ring you back" disclosure before the submit button, and the 24/7 service meta length.
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { describe, expect, it, vi } from 'vitest';

// The form's stylesheet is not needed to check its copy (Vitest can't load the Tailwind PostCSS config).
vi.mock('@/components/quick-help/quick-help.css', () => ({}));
import * as React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { services } from '@/content/services';
import { CLAIMS, type ClaimFlags, claim, hedgedStrings, teamMessageText } from '@/lib/claims';
import { site } from '@/lib/config';

(globalThis as unknown as { React: typeof React }).React = React;
vi.mock('next/headers', () => ({ headers: async () => new Headers() }));

/** "instant", "right away", "immediately", or any number with a time unit. */
const BANNED = /instant|right away|immediately|\d+\s?(min|mins|minutes|seconds|secs)\b/i;
const FLAGS_OFF: ClaimFlags = { ...site.claims, teamMessage247Confirmed: false };
const VARIANTS = Object.keys(CLAIMS.teamMessage247.variants) as Array<'label' | 'supportLine' | 'sent'>;
/** Visible text only: class names such as "pt-6 min-h-14" would otherwise trip the number-and-unit rule. */
const text = (html: string) => html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
const SUBMIT = 'Send to the team';
const QUEUE_LINES = ["You're next in the queue", 'in the queue'];

describe('teamMessage247 copy', () => {
  it('firm and hedged variants never use the banned words, numbers or ETAs', () => {
    for (const v of VARIANTS) {
      for (const flags of [site.claims, FLAGS_OFF]) expect(teamMessageText(v, flags), v).not.toMatch(BANNED);
    }
    for (const s of [SUBMIT, ...QUEUE_LINES]) expect(s).not.toMatch(BANNED);
    expect(hedgedStrings('teamMessage247').every((h) => !BANNED.test(h))).toBe(true);
  });

  it('firm variants are the owner-approved wording', () => {
    expect(teamMessageText('label', { ...site.claims, teamMessage247Confirmed: true })).toBe('Message our 24/7 team');
    expect(teamMessageText('supportLine', { ...site.claims, teamMessage247Confirmed: true })).toBe('Fast reply, day or night. We ring you back.');
    expect(teamMessageText('sent', { ...site.claims, teamMessage247Confirmed: true })).toBe('Sent. The team will ring you back shortly.');
  });

  it('every variant, firm or hedged, says the team rings back (the label itself is a message CTA)', () => {
    for (const v of VARIANTS.filter((x) => x !== 'label')) {
      for (const flags of [site.claims, FLAGS_OFF]) expect(teamMessageText(v, flags), v).toMatch(/ring you back/);
    }
  });
});

describe('source lint: the gated copy is written once', () => {
  const grep = (pattern: string, paths: string[]) => {
    try {
      return execFileSync('git', ['grep', '-nF', '-e', pattern, '--', ...paths], { encoding: 'utf8' }).trim().split('\n');
    } catch {
      return [];
    }
  };
  it.each(['Message our 24/7 team', 'Fast reply', 'ring you back shortly'])('"%s" is a literal only in lib/claims.ts', (literal) => {
    const hits = grep(literal, ['app', 'components', 'content', 'lib']).filter((l) => !l.startsWith('lib/claims.ts:'));
    expect(hits).toEqual([]);
  });

  it('no customer-facing "Request a callback", "Call me back" button or "in line for a callback" is left in the source', () => {
    const hits = grep('equest a callback', ['app', 'components', 'content', 'lib']).concat(
      grep('in line for a callback', ['app', 'components', 'content', 'lib']),
      grep('Call me back', ['app', 'components', 'content', 'lib']),
    );
    expect(hits).toEqual([]);
  });

  it('the WhatsApp link says "chat", so "message" means the team form only', () => {
    expect(readFileSync('components/cta/WhatsAppButton.tsx', 'utf8')).toContain('or chat on WhatsApp');
    expect(readFileSync('app/contact/page.tsx', 'utf8')).not.toContain('message us on WhatsApp');
  });
});

describe('/call-me-back and the sent screen', () => {
  it('says "ring you back" before the submit button, and the page has the label as title and H1', async () => {
    const { default: Page, metadata } = await import('@/app/call-me-back/page');
    const html = renderToStaticMarkup(await Page({ searchParams: Promise.resolve({}) })).replace(/&#x27;/g, "'");
    expect(html.indexOf('ring you back')).toBeGreaterThan(-1);
    expect(html.indexOf('ring you back')).toBeLessThan(html.indexOf('type="submit"'));
    expect(html).toContain(`>${SUBMIT}<`);
    expect(html).toContain(`<h1 class="m-0 text-[1.75rem] leading-tight">${teamMessageText('label')}</h1>`);
    expect(metadata.title).toBe(teamMessageText('label'));
    expect(text(html)).not.toMatch(BANNED);
    expect(String(metadata.description)).not.toMatch(BANNED);
  });

  it('the sent screen shows the gated "sent" line and stays a phone ring-back', async () => {
    const { default: SentPage } = await import('@/app/call-me-back/sent/page');
    const html = renderToStaticMarkup(await SentPage({ searchParams: Promise.resolve({ state: 'paged' }) }));
    expect(html).toContain(teamMessageText('sent'));
    expect(html).toContain('ring you back');
    expect(text(html)).not.toMatch(BANNED);
  });
});

describe('hedged 24/7 service meta description', () => {
  const s = services.find((x) => x.slug === '24-7-emergency-tyre-fitting')!;
  it('stays within 155 characters and still mentions a call, with the flag on and off', () => {
    expect(s.metaDescription.length).toBeLessThanOrEqual(155);
    expect(s.metaDescription).toMatch(/call/i);
    const tail = claim('personAnswers247', 'serviceMetaTail');
    expect(s.metaDescription.endsWith(tail)).toBe(true);
    const hedged = `${s.metaDescription.slice(0, -tail.length)}${CLAIMS.personAnswers247.variants.serviceMetaTail.hedged}`;
    expect(hedged.length).toBeLessThanOrEqual(155);
    expect(hedged).toMatch(/call/i);
  });
});
