import { readFileSync } from 'node:fs';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { actionSuffix, actionUrl, sign, verify } from '@/lib/sign';
import { TEST_SECRET, resetEnv } from './helpers/env';

const ID = 'AbCdEfGhIjKlMnOpQrStUv';

describe('signed dispatcher links', () => {
  beforeEach(() => resetEnv({ QUEUE_SIGNING_SECRET: TEST_SECRET }));
  afterEach(() => resetEnv());

  it('accepts a valid signature', () => {
    expect(verify('called', ID, sign('called', ID))).toBe(true);
    expect(verify('cancel', ID, sign('cancel', ID))).toBe(true);
  });

  it('is action-scoped: a called sig cannot cancel', () => {
    expect(verify('cancel', ID, sign('called', ID))).toBe(false);
  });

  it('rejects tampered id / sig and missing sig', () => {
    const s = sign('called', ID)!;
    expect(verify('called', 'AbCdEfGhIjKlMnOpQrStUw', s)).toBe(false);
    expect(verify('called', ID, s.slice(0, -1) + (s.endsWith('A') ? 'B' : 'A'))).toBe(false);
    expect(verify('called', ID, s + 'x')).toBe(false);
    expect(verify('called', ID, '')).toBe(false);
    expect(verify('called', ID, null)).toBe(false);
    expect(verify('called', ID, undefined)).toBe(false);
  });

  it('fails closed without a secret', () => {
    const s = sign('called', ID)!;
    delete process.env.QUEUE_SIGNING_SECRET;
    expect(sign('called', ID)).toBeNull();
    expect(verify('called', ID, s)).toBe(false);
  });

  it('a secret shorter than 32 bytes counts as unset (fail closed)', () => {
    process.env.QUEUE_SIGNING_SECRET = 'x'.repeat(31);
    expect(sign('called', ID)).toBeNull();
    expect(verify('called', ID, sign('called', ID, 'x'.repeat(31)))).toBe(false);
    process.env.QUEUE_SIGNING_SECRET = 'x'.repeat(32);
    expect(sign('called', ID)).not.toBeNull();
  });

  it('a different secret produces a different signature', () => {
    expect(sign('called', ID, 'other-secret')).not.toBe(sign('called', ID));
  });

  it('builds the WhatsApp dynamic suffix and full URL', () => {
    const s = sign('called', ID)!;
    expect(actionSuffix(ID, 'called')).toBe(`${ID}/called?sig=${encodeURIComponent(s)}`);
    expect(actionUrl('https://x.test/', ID, 'cancel')).toMatch(new RegExp(`^https://x\\.test/api/queue/${ID}/cancel\\?sig=`));
  });

  it('uses a constant-time compare', () => {
    expect(readFileSync('lib/sign.ts', 'utf8')).toMatch(/timingSafeEqual\(expected, given\)/);
  });
});
