// vercel.json schedules the dispatch self-test once a month (owner, 2026-12-21: daily was too much
// noise for the dispatcher; PR #81 had removed it). Vercel Cron sends Authorization: Bearer CRON_SECRET.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

type Cron = { path: string; schedule: string };
const vercel = JSON.parse(readFileSync(join(__dirname, '..', 'vercel.json'), 'utf8')) as { crons?: Cron[] };
const selftest = () => (vercel.crons ?? []).filter((c) => c.path === '/api/dispatch-selftest');

describe('vercel.json dispatch self-test cron', () => {
  it('schedules /api/dispatch-selftest exactly once', () => {
    expect(selftest()).toHaveLength(1);
  });

  it('runs once a month: a fixed minute, hour and day of month, every month, any weekday', () => {
    const [minute, hour, dom, month, dow] = selftest()[0].schedule.split(/\s+/);
    expect(minute).toMatch(/^\d{1,2}$/);
    expect(hour).toMatch(/^\d{1,2}$/);
    expect(Number(dom)).toBeGreaterThanOrEqual(1);
    // Day 28 or earlier, so every month (February included) gets a run.
    expect(Number(dom)).toBeLessThanOrEqual(28);
    expect(month).toBe('*');
    expect(dow).toBe('*');
  });

  it('runs during UK working hours so the dispatcher sees the test message by day', () => {
    const hour = Number(selftest()[0].schedule.split(/\s+/)[1]);
    expect(hour).toBeGreaterThanOrEqual(8);
    expect(hour).toBeLessThanOrEqual(17);
  });
});
