import { describe, expect, it } from 'vitest';
import { splitIntro } from '@/components/content/splitIntro';
import { areas } from '@/content/areas';
import { services } from '@/content/services';

describe('splitIntro', () => {
  it('keeps a single sentence whole', () => {
    expect(splitIntro('We come to you.')).toEqual({ lede: 'We come to you.', rest: '' });
  });
  it('takes one sentence when it is already long enough', () => {
    const first = 'Most punctures are caused by a nail or screw in the tread, and many can be repaired properly at the roadside, so our fitters inspect the tyre inside and out before deciding.';
    expect(splitIntro(`${first} Then we decide.`)).toEqual({ lede: first, rest: 'Then we decide.' });
  });
  it('adds whole sentences until the lede is long enough for the hero', () => {
    const a = 'A'.repeat(90) + '.';
    const b = 'B'.repeat(60) + '.';
    expect(splitIntro(`${a} ${b} Third.`)).toEqual({ lede: `${a} ${b}`, rest: 'Third.' });
  });
  it('keeps a short multi-sentence intro whole in the hero', () => {
    expect(splitIntro('Short one. Second sentence here.')).toEqual({ lede: 'Short one. Second sentence here.', rest: '' });
  });
  it('never drops copy from real intros', () => {
    for (const intro of [...areas.map((a) => a.intro), ...services.map((s) => s.intro)]) {
      const { lede, rest } = splitIntro(intro);
      expect([lede, rest].filter(Boolean).join(' ').replace(/\s+/g, ' ')).toBe(intro.trim().replace(/\s+/g, ' '));
    }
  });
});
