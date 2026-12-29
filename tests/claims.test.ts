// Owner-claim gating (plan PR-A2a): lib/claims.ts behaviour and the source lint that keeps every firm
// claim inside lib/claims.ts.
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { extname, join, relative } from 'node:path';
import { describe, expect, it } from 'vitest';
import { ownerToConfirm } from '@/content/factcheck';
import {
  bankHolidayFaq,
  claim,
  CLAIMS,
  type ClaimFlags,
  type ClaimKey,
  dispatchStepShort,
  firmStrings,
  hedgedStrings,
  optionalClaim,
  teamMessageText,
} from '@/lib/claims';
import { site } from '@/lib/config';

const KEYS = Object.keys(CLAIMS) as ClaimKey[];
const ALL_TRUE: ClaimFlags = {
  dispatchMinutesConfirmed: true,
  bankHolidaysConfirmed: true,
  personAnswers247Confirmed: true,
  etaRangesConfirmed: true,
  londonArrivalConfirmed: true,
  townArrivalConfirmed: true,
  motorwayPolicyConfirmed: true,
  teamMessage247Confirmed: true,
};
const ALL_FALSE: ClaimFlags = {
  dispatchMinutesConfirmed: false,
  bankHolidaysConfirmed: false,
  personAnswers247Confirmed: false,
  etaRangesConfirmed: false,
  londonArrivalConfirmed: false,
  townArrivalConfirmed: false,
  motorwayPolicyConfirmed: false,
  teamMessage247Confirmed: false,
};
const has = (text: string, needle: string) => text.toLowerCase().includes(needle.toLowerCase());

describe('site.claims', () => {
  it('every claim is owner-confirmed (2026-11-16, 2026-12-09, 2026-12-13), so the firm wording ships', () => {
    expect(site.claims).toEqual(ALL_TRUE);
  });

  it('independently gated claims have separate confirmation records', () => {
    const rows = KEYS.map((key) => CLAIMS[key].ownerRow);
    expect(new Set(rows).size).toBe(KEYS.length);
  });

  it('every flag maps to an ownerToConfirm row, and only confirmed flags have a confirmed row', () => {
    for (const key of KEYS) {
      const row = ownerToConfirm.find((r) => r.item === CLAIMS[key].ownerRow);
      expect(row, key).toBeDefined();
      if (site.claims[CLAIMS[key].flag]) expect(row?.confirmed?.date, key).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    }
    const dispatch = ownerToConfirm.find((r) => r.item === CLAIMS.dispatchMinutes.ownerRow);
    expect(dispatch?.confirmed).toMatchObject({ by: 'owner', date: '2026-11-16' });
    const team = ownerToConfirm.find((r) => r.item === CLAIMS.teamMessage247.ownerRow);
    expect(team?.confirmed).toMatchObject({ by: 'owner', date: '2026-12-09' });
    const eta = ownerToConfirm.find((r) => r.item === CLAIMS.etaRanges.ownerRow);
    expect(eta?.confirmed).toMatchObject({ by: 'owner', date: '2026-12-29' });
    for (const key of ['bankHolidays', 'personAnswers247'] as const) {
      const row = ownerToConfirm.find((r) => r.item === CLAIMS[key].ownerRow);
      expect(row?.confirmed, key).toMatchObject({ by: 'owner', date: '2026-12-13', how: 'owner confirmed in chat 2026-12-13' });
    }
    const motorway = ownerToConfirm.find((r) => r.item === CLAIMS.motorwayPolicy.ownerRow);
    expect(motorway?.confirmed).toMatchObject({ by: 'owner', date: '2026-12-20' });
  });
});

describe('hedged wording', () => {
  it.each(KEYS)('%s: hedged text carries no minute figure and none of the firm wording', (key) => {
    for (const h of hedgedStrings(key)) {
      expect(h).not.toMatch(/\d+\s*(?:–|-|to)?\s*\d*\s*min/i);
      expect(h).not.toMatch(/ten minutes/i);
      if (key === 'bankHolidays') expect(h).not.toMatch(/every day|all year|365/i);
      for (const f of firmStrings(key)) expect(has(h, f), `${key}: "${h}" contains "${f}"`).toBe(false);
    }
  });

  it('holiday wording never says "bank hol"', () => {
    for (const h of hedgedStrings('bankHolidays')) expect(h).not.toMatch(/bank hol/i);
  });

  it('keeps 24/7 as the core claim in the hedged person-answers line', () => {
    expect(claim('personAnswers247', 'phoneLine', ALL_FALSE)).toContain('24/7');
  });

  it('every ETA marker is a range taken from a firm variant', () => {
    expect(CLAIMS.etaRanges.markers.length).toBeGreaterThan(0);
    for (const m of CLAIMS.etaRanges.markers) {
      expect(m).toMatch(/^\d+–\d+ minutes$/);
      expect(Object.values(CLAIMS.etaRanges.variants).some((v) => v.firm.includes(m))).toBe(true);
    }
  });
});

describe('claim()', () => {
  it('returns the firm wording when the flag is set and the hedged wording when not', () => {
    for (const key of KEYS) {
      for (const [variant, w] of Object.entries(CLAIMS[key].variants)) {
        expect(optionalClaim(key, variant, ALL_TRUE)).toBe(w.firm);
        expect(optionalClaim(key, variant, ALL_FALSE)).toBe(w.hedged);
        if (w.hedged !== null) {
          expect(claim(key, variant, ALL_TRUE)).toBe(w.firm);
          expect(claim(key, variant, ALL_FALSE)).toBe(w.hedged);
        }
      }
    }
  });

  it('firm dispatch wording carries the configured minutes', () => {
    expect(claim('dispatchMinutes', 'hero', ALL_TRUE)).toBe(`Driver dispatched within ${site.fitterEtaMin} minutes of your call.`);
    expect(dispatchStepShort(ALL_TRUE)).toBe(`within ${site.fitterEtaMin} min`);
    expect(dispatchStepShort(ALL_FALSE)).toBe('as fast as we can');
    expect(dispatchStepShort()).toBe(CLAIMS.dispatchMinutes.variants.stepShort.firm);
  });

  it('refuses unknown variants and gated wording without a hedged form', () => {
    expect(() => claim('dispatchMinutes', 'nope')).toThrow(/unknown variant dispatchMinutes\.nope/);
    expect(() => claim('bankHolidays', 'holidayFaqQ', ALL_FALSE)).toThrow(/use optionalClaim/);
  });

  it('renders the bank-holiday FAQ only when confirmed', () => {
    expect(bankHolidayFaq(ALL_FALSE)).toBeNull();
    expect(bankHolidayFaq()).toEqual(bankHolidayFaq(ALL_TRUE));
    expect(bankHolidayFaq(ALL_TRUE)).toEqual({
      q: CLAIMS.bankHolidays.variants.holidayFaqQ.firm,
      a: CLAIMS.bankHolidays.variants.holidayFaqA.firm,
    });
  });
});

describe('teamMessage247 marker check', () => {
  it('flag on: the firm wording is selected', () => {
    expect(teamMessageText('label', ALL_TRUE)).toBe('Message our 24/7 team');
    expect(claim('teamMessage247', 'label', ALL_TRUE)).toBe(teamMessageText('label', ALL_TRUE));
  });

  it('flag off: no firm string or marker appears in any hedged variant (the marker check would fail the build)', () => {
    for (const variant of Object.keys(CLAIMS.teamMessage247.variants)) {
      const shown = teamMessageText(variant as 'label' | 'supportLine' | 'sent', ALL_FALSE);
      for (const f of firmStrings('teamMessage247')) expect(has(shown, f), `${variant}: "${shown}" contains "${f}"`).toBe(false);
    }
  });
});

describe('source lint: firm claims live only in lib/claims.ts', () => {
  const ROOTS = ['app', 'components', 'content', 'lib'];
  const EXEMPT = new Set(['lib/claims.ts', 'content/factcheck.ts']);
  const files: string[] = [];
  const walk = (dir: string) => {
    for (const entry of readdirSync(dir)) {
      const path = join(dir, entry);
      if (statSync(path).isDirectory()) walk(path);
      else if (['.ts', '.tsx'].includes(extname(path))) files.push(relative(process.cwd(), path).split('\\').join('/'));
    }
  };
  for (const root of ROOTS) walk(root);
  /** lib/config.ts may explain the flags in comments (block and line comments stripped). */
  const source = (file: string) => {
    const text = readFileSync(file, 'utf8');
    return file === 'lib/config.ts' ? text.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:])\/\/.*$/gm, '$1') : text;
  };

  it('scans the source tree', () => {
    expect(files).toContain('content/areas.ts');
    expect(files).toContain('components/home/Hero.tsx');
  });

  it.each(KEYS)('%s: no firm variant or marker outside lib/claims.ts', (key) => {
    const hits: string[] = [];
    for (const file of files.filter((f) => !EXEMPT.has(f))) {
      const text = source(file);
      for (const f of firmStrings(key)) if (has(text, f)) hits.push(`${file}: "${f}"`);
    }
    expect(hits).toEqual([]);
  });

  it('site.fitterEtaMin is read only by lib/claims.ts', () => {
    const readers = files.filter((f) => !EXEMPT.has(f) && f !== 'lib/config.ts' && source(f).includes('fitterEtaMin'));
    expect(readers).toEqual([]);
  });
});
