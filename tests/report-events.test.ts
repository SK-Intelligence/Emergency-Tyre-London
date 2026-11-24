import { describe, expect, it } from 'vitest';
import { summariseEvents } from '@/lib/events-report';

const legacyKeys = ['ev:20261123:call_click:/', 'ev:20261123:call_click:/prices', 'ev:20261123:whatsapp_click:/', 'ev:20261124:callback_submit:/other'];
const legacyCounts = ['3', '2', '1', '4'];
const aiKeys = [
  'ev:20261123:ai_landing:chatgpt:/',
  'ev:20261124:ai_landing:chatgpt:/prices',
  'ev:20261124:ai_landing:chatgpt:/',
  'ev:20261124:ai_landing:chatgpt:/other',
  'ev:20261124:ai_landing:chatgpt:/mobile-tyre-fitting',
  'ev:20261124:ai_landing:perplexity:/prices',
];
const aiCounts = ['5', '4', '2', '1', '3', '7'];

describe('summariseEvents', () => {
  it('legacy-only fixture: one row per key, per-day totals', () => {
    const r = summariseEvents(legacyKeys, legacyCounts);
    expect(r.legacy).toEqual([
      { day: '20261123', type: 'call_click', path: '/', count: 3 },
      { day: '20261123', type: 'call_click', path: '/prices', count: 2 },
      { day: '20261123', type: 'whatsapp_click', path: '/', count: 1 },
      { day: '20261124', type: 'callback_submit', path: '/other', count: 4 },
    ]);
    expect(r.totals).toEqual([
      { day: '20261123', type: 'call_click', count: 5 },
      { day: '20261123', type: 'whatsapp_click', count: 1 },
      { day: '20261124', type: 'callback_submit', count: 4 },
    ]);
    expect(r.ai).toEqual([]);
  });

  it('mixed fixture: ai_landing keys leave the legacy rows and totals unchanged', () => {
    const base = summariseEvents(legacyKeys, legacyCounts);
    // interleave both formats, as a SCAN would return them
    const keys = [aiKeys[0], legacyKeys[0], aiKeys[1], legacyKeys[1], ...aiKeys.slice(2), ...legacyKeys.slice(2)];
    const counts = [aiCounts[0], legacyCounts[0], aiCounts[1], legacyCounts[1], ...aiCounts.slice(2), ...legacyCounts.slice(2)];
    const r = summariseEvents(keys, counts);
    expect(r.legacy).toEqual(base.legacy);
    expect(r.totals).toEqual(base.totals);
    expect(r.legacy.some((row) => row.type === 'ai_landing')).toBe(false);
  });

  it('AI section: landings sum per source across days, top 3 paths, sorted by landings', () => {
    const r = summariseEvents([...legacyKeys, ...aiKeys], [...legacyCounts, ...aiCounts]);
    expect(r.ai).toEqual([
      {
        src: 'chatgpt',
        landings: 15,
        topPaths: [
          { path: '/', count: 7 },
          { path: '/prices', count: 4 },
          { path: '/mobile-tyre-fitting', count: 3 },
        ],
      },
      { src: 'perplexity', landings: 7, topPaths: [{ path: '/prices', count: 7 }] },
    ]);
    const aiTotal = r.ai.reduce((s, a) => s + a.landings, 0);
    expect(aiTotal).toBe(aiCounts.reduce((s, n) => s + Number(n), 0));
  });

  it('missing counts read as 0; malformed ai_landing keys are ignored', () => {
    const r = summariseEvents(['ev:20261124:call_click:/', 'ev:20261124:ai_landing:chatgpt', 'ev:20261124:ai_landing:claude:/'], [null, '9', undefined]);
    expect(r.legacy).toEqual([{ day: '20261124', type: 'call_click', path: '/', count: 0 }]);
    expect(r.ai).toEqual([{ src: 'claude', landings: 0, topPaths: [{ path: '/', count: 0 }] }]);
  });
});
