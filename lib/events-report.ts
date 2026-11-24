// Pure parser for scripts/report-events.ts (plan L3.3). Two key formats share the ev:* prefix:
//   legacy     ev:<day>:<type>:<path>              (call_click, whatsapp_click, callback_submit)
//   ai_landing ev:<day>:ai_landing:<src>:<path>
// ai_landing keys never enter the legacy rows or totals.

export type LegacyRow = { day: string; type: string; path: string; count: number };
export type DayTotal = { day: string; type: string; count: number };
export type AiRow = { src: string; landings: number; topPaths: { path: string; count: number }[] };
export type EventSummary = { legacy: LegacyRow[]; totals: DayTotal[]; ai: AiRow[] };

const byString = (a: string, b: string): number => a.localeCompare(b);

export function summariseEvents(keys: readonly string[], counts: readonly (string | number | null | undefined)[]): EventSummary {
  const legacy: LegacyRow[] = [];
  const totals = new Map<string, DayTotal>();
  const ai = new Map<string, Map<string, number>>();

  keys.forEach((k, i) => {
    const [prefix, day, type, ...rest] = k.split(':');
    if (prefix !== 'ev' || !day || !type) return;
    const count = Number(counts[i] ?? 0) || 0;
    if (type === 'ai_landing') {
      const [src, ...pathParts] = rest;
      if (!src || pathParts.length === 0) return;
      const paths = ai.get(src) ?? new Map<string, number>();
      const path = pathParts.join(':');
      paths.set(path, (paths.get(path) ?? 0) + count);
      ai.set(src, paths);
      return;
    }
    legacy.push({ day, type, path: rest.join(':'), count });
    const t = totals.get(`${day}:${type}`) ?? { day, type, count: 0 };
    t.count += count;
    totals.set(`${day}:${type}`, t);
  });

  legacy.sort((a, b) => byString(a.day, b.day) || byString(a.type, b.type) || byString(a.path, b.path));
  const totalRows = [...totals.values()].sort((a, b) => byString(a.day, b.day) || byString(a.type, b.type));
  const aiRows: AiRow[] = [...ai].map(([src, paths]) => ({
    src,
    landings: [...paths.values()].reduce((s, n) => s + n, 0),
    topPaths: [...paths]
      .map(([path, count]) => ({ path, count }))
      .sort((a, b) => b.count - a.count || byString(a.path, b.path))
      .slice(0, 3),
  }));
  aiRows.sort((a, b) => b.landings - a.landings || byString(a.src, b.src));
  return { legacy, totals: totalRows, ai: aiRows };
}
