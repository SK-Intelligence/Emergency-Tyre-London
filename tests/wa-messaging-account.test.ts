import { afterEach, describe, expect, it } from 'vitest';
import { withMessagingAccount } from '@/lib/delivery/whatsapp';

const body = { messaging_product: 'whatsapp', to: '447700900123', type: 'text' };

describe('withMessagingAccount', () => {
  afterEach(() => {
    delete process.env.WHATSAPP_MESSAGING_ACCOUNT_ID;
  });

  it('leaves the body unchanged when the env var is unset', () => {
    expect(withMessagingAccount(body)).toEqual(body);
  });

  it('adds messaging_account_id when set to a numeric id', () => {
    process.env.WHATSAPP_MESSAGING_ACCOUNT_ID = ' 1492527969651697 ';
    expect(withMessagingAccount(body)).toEqual({ ...body, messaging_account_id: '1492527969651697' });
    expect(body).not.toHaveProperty('messaging_account_id');
  });

  it('ignores a non-numeric value', () => {
    process.env.WHATSAPP_MESSAGING_ACCOUNT_ID = 'abc';
    expect(withMessagingAccount(body)).toEqual(body);
  });
});
