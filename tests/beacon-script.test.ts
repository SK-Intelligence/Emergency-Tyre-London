import { describe, expect, it, vi } from 'vitest';
import { CLICK_BEACON_SCRIPT } from '@/lib/beacon-script';

// No jsdom in this repo: run the inline script against minimal document/location/navigator stubs.
function setup(pathname = '/prices') {
  let handler: ((e: unknown) => void) | undefined;
  let opts: unknown;
  const sendBeacon = vi.fn();
  const document = { addEventListener: (_: string, h: (e: unknown) => void, o: unknown) => ((handler = h), (opts = o)) };
  new Function('document', 'location', 'navigator', CLICK_BEACON_SCRIPT)(document, { pathname }, { sendBeacon });
  const click = (href: string | null) => {
    const preventDefault = vi.fn();
    const target = { closest: () => (href === null ? null : { getAttribute: () => href }) };
    handler!({ target, preventDefault });
    return preventDefault;
  };
  return { sendBeacon, click, opts: () => opts };
}

describe('inline click beacon script', () => {
  it('tel: click -> one sendBeacon with a text/plain JSON string, never preventDefault', () => {
    const { sendBeacon, click, opts } = setup();
    const pd = click('tel:+442079460000');
    expect(sendBeacon).toHaveBeenCalledTimes(1);
    const [url, body] = sendBeacon.mock.calls[0];
    expect(url).toBe('/api/event');
    expect(typeof body).toBe('string'); // a string body is sent as text/plain;charset=UTF-8
    expect(JSON.parse(body)).toEqual({ type: 'call_click', path: '/prices' });
    expect(pd).not.toHaveBeenCalled();
    expect(opts()).toEqual({ capture: true, passive: true });
  });

  it('WhatsApp links -> whatsapp_click; other links and non-links are ignored', () => {
    const { sendBeacon, click } = setup('/');
    click('https://wa.me/442079460000?text=hi');
    expect(JSON.parse(sendBeacon.mock.calls[0][1])).toEqual({ type: 'whatsapp_click', path: '/' });
    click('/prices');
    click('https://example.com/');
    click(null);
    expect(sendBeacon).toHaveBeenCalledTimes(1);
  });

  it('private /q/ pages are never reported; a throwing sendBeacon is swallowed', () => {
    const q = setup('/q/abc');
    q.click('tel:+442079460000');
    expect(q.sendBeacon).not.toHaveBeenCalled();
    const t = setup();
    t.sendBeacon.mockImplementation(() => {
      throw new Error('blocked');
    });
    expect(() => t.click('tel:+442079460000')).not.toThrow();
  });
});
