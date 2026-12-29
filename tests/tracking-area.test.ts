import { describe, expect, it } from 'vitest';
import { checkPing, inTrackBounds } from '@/lib/tracking';

const covered: [string, number, number][] = [
  ['Hounslow', 51.468, -0.361],
  ['Brighton', 50.822, -0.137],
  ['Milton Keynes', 52.041, -0.759],
  ['Coventry', 52.408, -1.51],
  ['Birmingham', 52.48, -1.898],
  ['west Birmingham', 52.5, -2.0],
  ['Leicester', 52.636, -1.133],
];
const notOurs: [string, number, number][] = [
  ['Manchester', 53.48, -2.24],
  ['Cardiff', 51.48, -3.18],
  ['Paris', 48.857, 2.352],
  ['a missing fix at 0, 0', 0, 0],
];

describe('live tracking covers everywhere we go, and nothing else', () => {
  it.each(covered)('accepts a van in %s', (_name, lat, lng) => {
    expect(checkPing({ lat, lng, ts: 1 }).ok).toBe(true);
  });
  it.each(notOurs)('refuses %s', (_name, lat, lng) => {
    expect(inTrackBounds(lat, lng)).toBe(false);
    expect(checkPing({ lat, lng, ts: 1 })).toEqual({ ok: false, error: 'out_of_area' });
  });
});
