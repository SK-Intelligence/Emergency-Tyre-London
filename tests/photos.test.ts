// seo-round3 P: the owner's photos. Every registered photo must exist, carry honest alt text and declare the
// dimensions its file really has (next/image uses them for layout, so a mismatch shifts the page).
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { GUIDE_PHOTO, PHOTOS, SERVICE_PHOTO, type Photo } from '@/components/content/heroes/photos';
import { areas } from '@/content/areas';

const PUBLIC = join(process.cwd(), 'public');
const fileOf = (p: Photo) => join(PUBLIC, p.src);

/** Width and height from a WebP file header (VP8, VP8L or VP8X chunk). */
function webpSize(buf: Buffer): { width: number; height: number } {
  if (buf.toString('ascii', 0, 4) !== 'RIFF' || buf.toString('ascii', 8, 12) !== 'WEBP') throw new Error('not a WebP file');
  const chunk = buf.toString('ascii', 12, 16);
  if (chunk === 'VP8X') return { width: 1 + buf.readUIntLE(24, 3), height: 1 + buf.readUIntLE(27, 3) };
  if (chunk === 'VP8L') {
    const bits = buf.readUInt32LE(21);
    return { width: 1 + (bits & 0x3fff), height: 1 + ((bits >> 14) & 0x3fff) };
  }
  if (chunk === 'VP8 ') return { width: buf.readUInt16LE(26) & 0x3fff, height: buf.readUInt16LE(28) & 0x3fff };
  throw new Error(`unknown WebP chunk ${chunk}`);
}

const registered = Object.entries(PHOTOS) as ReadonlyArray<[string, Photo]>;
const mapped: ReadonlyArray<[string, Photo]> = [...Object.entries(SERVICE_PHOTO), ['guide', GUIDE_PHOTO]];

// Files added in round 3. The 120 KB budget applies to these only: the older, larger sources are re-encoded per
// width by the next/image optimiser, so their file size never reaches the wire.
const NEW_FILES = ['/images/night-job-wheel-off.webp'];
const NEW_FILE_BUDGET = 120 * 1024;

describe('owner photos', () => {
  it.each(registered)('%s: the file exists', (_, p) => {
    expect(statSync(fileOf(p)).isFile()).toBe(true);
  });

  it.each(registered)('%s: declared width and height match the file header', (_, p) => {
    expect(webpSize(readFileSync(fileOf(p)))).toEqual({ width: p.width, height: p.height });
  });

  it.each(registered)('%s: alt text is present and at most 125 characters', (_, p) => {
    expect(p.alt.trim()).not.toBe('');
    expect(p.alt.length).toBeLessThanOrEqual(125);
  });

  it('every alt text is unique', () => {
    const alts = registered.map(([, p]) => p.alt);
    expect(new Set(alts).size).toBe(alts.length);
  });

  it('no alt text names an area we cover', () => {
    const names = areas.map((a) => a.name.toLowerCase());
    for (const [key, p] of registered) {
      const alt = p.alt.toLowerCase();
      for (const n of names) expect(alt.includes(n), `${key} alt names ${n}`).toBe(false);
    }
  });

  it('the workshop machine photos are not used anywhere (owner removed them 2026-12-16)', () => {
    const srcs = registered.map(([, p]) => p.src).join(' ');
    expect(srcs).not.toMatch(/tyre-changer|wheel-balancer/);
  });

  // Google Ads dynamic images picks photos off the landing pages, so the file itself must stay gone.
  it('the dispatch office desk photo is gone from the site (owner removed it 2026-12-24)', () => {
    expect(readdirSync(join(PUBLIC, 'images')).join(' ')).not.toMatch(/dispatch-office/);
    expect(registered.map(([, p]) => p.src).join(' ')).not.toMatch(/dispatch-office/);
  });

  it('every service and guide mapping points at a registered photo', () => {
    const known = new Set(registered.map(([, p]) => p.src));
    for (const [slug, p] of mapped) expect(known.has(p.src), slug).toBe(true);
  });

  it('the van service has its own photo, not the fallback', () => {
    expect(SERVICE_PHOTO['van-tyres']).toBeDefined();
  });

  it.each(NEW_FILES)('%s is within the 120 KB budget', (src) => {
    expect(statSync(join(PUBLIC, src)).size).toBeLessThanOrEqual(NEW_FILE_BUDGET);
  });

  it('only WebP and AVIF images are committed (no JPG originals; SVG only for drawings)', () => {
    const walk = (dir: string): string[] =>
      readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(join(dir, e.name)) : [join(dir, e.name)]));
    const stray = walk(join(PUBLIC, 'images')).filter((f) => !/\.(webp|avif)$/i.test(f) && !/[\\/]tyre-size[\\/][a-z-]+\.svg$/.test(f));
    expect(stray).toEqual([]);
  });
});
