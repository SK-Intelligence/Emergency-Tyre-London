import { readFileSync } from 'node:fs';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import {
  SIGNED_ACTIONS,
  TRACK_LINK_TTL_MS,
  actionSuffix,
  actionUrl,
  doneExpiry,
  doneQuery,
  isSignedAction,
  sign,
  signDone,
  signTrack,
  verify,
  verifyDone,
  verifyTrack,
} from '@/lib/sign';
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

  it('done is a signed action of its own: called/cancel/track sigs cannot finish a job', () => {
    expect(SIGNED_ACTIONS).toEqual(['called', 'cancel', 'done']);
    expect(isSignedAction('done')).toBe(true);
    const exp = Date.now() + 60_000;
    expect(verifyDone(ID, String(exp), signDone(ID, exp))).toBe(true);
    expect(verifyDone(ID, exp, signDone(ID, exp))).toBe(true);
    expect(verifyDone(ID, String(exp), sign('done', ID))).toBe(false); // no expiry bound
    expect(verifyDone(ID, String(exp), signTrack('track-drive', ID, exp))).toBe(false);
    expect(verifyDone(ID, String(exp), sign('called', ID))).toBe(false);
    expect(verifyDone(ID, String(exp + 1), signDone(ID, exp))).toBe(false); // exp swapped
    expect(verifyDone(ID, null, signDone(ID, exp))).toBe(false);
    expect(verifyTrack('track-drive', ID, String(exp), signDone(ID, exp))).toBe(false);
    expect(verify('called', ID, signDone(ID, exp))).toBe(false);
    expect(doneQuery(ID, exp)).toBe(`e=${exp}&sig=${encodeURIComponent(signDone(ID, exp)!)}`);
  });

  it('done links expire at createdAt + TRACK_LINK_TTL_MS', () => {
    const created = Date.now() - TRACK_LINK_TTL_MS + 1000;
    const exp = doneExpiry(created);
    expect(exp).toBe(created + TRACK_LINK_TTL_MS);
    expect(verifyDone(ID, String(exp), signDone(ID, exp))).toBe(true);
    expect(verifyDone(ID, String(exp), signDone(ID, exp), exp)).toBe(false); // at expiry
    const past = Date.now() - 1;
    expect(verifyDone(ID, String(past), signDone(ID, past))).toBe(false);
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
