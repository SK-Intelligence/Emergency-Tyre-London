import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

// GoogleMeasurement cleans the landing URL with history.replaceState, leaving Next's router canonicalUrl stale.
// router.refresh/replace or a server action could write the pre-clean URL (with its query string) back.
const walk = (dir: string): string[] => readdirSync(dir).flatMap((name) => {
  const path = join(dir, name);
  return statSync(path).isDirectory() ? walk(path) : /\.(tsx?|jsx?)$/.test(name) ? [path] : [];
});

describe('router calls that could undo the cleaned landing URL', () => {
  it('appear nowhere under app/ or components/', () => {
    const offenders = [...walk('app'), ...walk('components')].filter((file) => /router\.(refresh|replace)\(|['"]use server['"]/.test(readFileSync(file, 'utf8')));
    expect(offenders).toEqual([]);
  });
});
