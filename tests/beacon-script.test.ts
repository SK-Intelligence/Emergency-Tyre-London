import { describe, expect, it, vi } from 'vitest';
import { AI_REFERRAL_SCRIPT, CLICK_BEACON_SCRIPT, VISIT_SOURCE_SCRIPT } from '@/lib/beacon-script';

// No jsdom in this repo: run the inline script against minimal document/location/navigator stubs.
function setup(pathname = '/prices', win: { __etlFrom?: string } = {}) {
  let handler: ((e: unknown) => void) | undefined;
  let opts: unknown;
  const sendBeacon = vi.fn();
  const document = { addEventListener: (_: string, h: (e: unknown) => void, o: unknown) => ((handler = h), (opts = o)) };
  new Function('document', 'location', 'navigator', 'window', CLICK_BEACON_SCRIPT)(document, { pathname }, { sendBeacon }, win);
  const click = (href: string | null) => {
    const preventDefault = vi.fn();
    const target = { closest: () => (href === null ? null : { getAttribute: () => href }) };
    handler!({ target, preventDefault });
    return preventDefault;
  };
  return { sendBeacon, click, opts: () => opts };
}

describe('visit source script', () => {
  const origin = 'https://emergencytyrelondon.co.uk';
  const from = (referrer: string, search = '') => {
    const win: { __etlFrom?: string } = {};
    new Function('window', 'document', 'location', 'URL', VISIT_SOURCE_SCRIPT)(win, { referrer }, { search, origin }, URL);
    return win.__etlFrom;
  };
  it.each([
    ['https://www.google.com/', '?gclid=abcdefghij', 'ad'],
    ['', '?gad_source=1&gbraid=abcdefghij', 'ad'],
    [`${origin}/?gclid=abcdefghij`, '', 'ad'],
    [`${origin}/prices`, '', 'site'],
    ['https://www.google.co.uk/', '', 'search'],
    ['https://www.bing.com/', '', 'search'],
    ['https://chatgpt.com/', '', 'ai'],
    ['https://gemini.google.com/', '', 'ai'],
    ['https://m.facebook.com/', '', 'social'],
    ['https://www.freeindex.co.uk/profile', '', 'referral'],
    ['https://notgoogle.com.evil.io/', '', 'referral'],
    ['https://evil.io/?gclid=abcdefghij', '', 'referral'],
    ['', '', 'direct'],
  ])('%s %s -> %s', (referrer, search, want) => { expect(from(referrer, search)).toBe(want); });
});

describe('inline click beacon script', () => {
  it('adds the visit source, counts email and chat taps, and never counts 999', () => {
    const { sendBeacon, click } = setup('/', { __etlFrom: 'ad' });
    click('tel:999');
    expect(sendBeacon).not.toHaveBeenCalled();
    click('tel:+442079460000');
    click('mailto:help@example.com');
    click('/call-me-back?from=%2F');
    expect(sendBeacon.mock.calls.map((c) => JSON.parse(c[1]))).toEqual([
      { type: 'call_click', path: '/', from: 'ad' }, { type: 'email_click', path: '/', from: 'ad' }, { type: 'message_click', path: '/', from: 'ad' },
    ]);
  });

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
    for (const path of ['/drive/abc', '/track/abc']) {
      const p = setup(path);
      p.click('tel:+442079460000');
      expect(p.sendBeacon, path).not.toHaveBeenCalled();
    }
    const t = setup();
    t.sendBeacon.mockImplementation(() => {
      throw new Error('blocked');
    });
    expect(() => t.click('tel:+442079460000')).not.toThrow();
  });
});

describe('inline AI-referral landing script', () => {
  // performance: a navigation-timing stub; undefined -> the API is missing (script must still fire).
  function land(referrer: string, search = '', pathname = '/prices', performance: unknown = { getEntriesByType: () => [{ type: 'navigate' }] }) {
    const sendBeacon = vi.fn();
    new Function('document', 'location', 'navigator', 'performance', AI_REFERRAL_SCRIPT)({ referrer }, { pathname, search }, { sendBeacon }, performance);
    return sendBeacon;
  }
  const navType = (type: string) => ({ getEntriesByType: (t: string) => (t === 'navigation' ? [{ type }] : []) });

  it.each([
    ['https://chatgpt.com/', 'chatgpt'],
    ['https://www.chatgpt.com/c/abc', 'chatgpt'],
    ['https://chat.openai.com/', 'chatgpt'],
    ['https://perplexity.ai/search?q=x', 'perplexity'],
    ['https://www.perplexity.ai/', 'perplexity'],
    ['https://copilot.microsoft.com/', 'copilot'],
    ['https://gemini.google.com/app', 'gemini'],
    ['https://claude.ai/chat/1', 'claude'],
    ['https://www.claude.ai/', 'claude'],
  ])('referrer %s -> one beacon with src=%s, path only', (ref, src) => {
    const sb = land(ref);
    expect(sb).toHaveBeenCalledTimes(1);
    const [url, body] = sb.mock.calls[0];
    expect(url).toBe('/api/event');
    expect(JSON.parse(body)).toEqual({ type: 'ai_landing', path: '/prices', src });
    expect(body).not.toMatch(/https?:/); // the raw referrer never leaves the browser
  });

  it('utm_source=chatgpt.com -> chatgpt (no referrer), anywhere in the query', () => {
    for (const q of ['?utm_source=chatgpt.com&x=1', '?x=1&utm_source=chatgpt.com']) {
      const sb = land('', q);
      expect(sb).toHaveBeenCalledTimes(1);
      expect(JSON.parse(sb.mock.calls[0][1])).toEqual({ type: 'ai_landing', path: '/prices', src: 'chatgpt' });
    }
  });

  it.each(['reload', 'back_forward', 'prerender'])('navigation type %s sends nothing (no re-count)', (type) => {
    expect(land('https://chatgpt.com/', '', '/prices', navType(type))).not.toHaveBeenCalled();
    expect(land('', '?utm_source=chatgpt.com', '/prices', navType(type))).not.toHaveBeenCalled();
  });

  it('navigation timing missing, empty or throwing -> still fires once', () => {
    const throwing = {
      getEntriesByType: () => {
        throw new Error('nope');
      },
    };
    for (const perf of [undefined, { getEntriesByType: () => [] }, throwing]) expect(land('https://claude.ai/', '', '/prices', perf)).toHaveBeenCalledTimes(1);
  });

  it.each([
    'https://chatgpt.com.evil.io/',
    'https://evilchatgpt.com/',
    'https://evil.com/?r=chatgpt.com',
    'https://sub.claude.ai/',
    'https://www.google.com/',
    'https://www.bing.com/search?q=tyre',
    'https://emergencytyrelondon.co.uk/prices',
    '',
    'not a url',
  ])('referrer %j sends nothing', (ref) => {
    expect(land(ref)).not.toHaveBeenCalled();
  });

  it('other utm_source values, prototype keys and /q/ pages send nothing; a throwing sendBeacon is swallowed', () => {
    expect(land('', '?utm_source=perplexity')).not.toHaveBeenCalled();
    expect(land('', '?utm_source=chatgpt.com.evil.io')).not.toHaveBeenCalled();
    expect(land('', '?utm_source=chatgpt.comx')).not.toHaveBeenCalled();
    expect(land('', '?xutm_source=chatgpt.com')).not.toHaveBeenCalled();
    expect(land('http://constructor/')).not.toHaveBeenCalled();
    expect(land('http://__proto__/')).not.toHaveBeenCalled();
    expect(land('https://chatgpt.com/', '', '/q/abc')).not.toHaveBeenCalled();
    const sendBeacon = vi.fn(() => {
      throw new Error('blocked');
    });
    expect(() =>
      new Function('document', 'location', 'navigator', AI_REFERRAL_SCRIPT)({ referrer: 'https://chatgpt.com/' }, { pathname: '/', search: '' }, { sendBeacon }),
    ).not.toThrow();
  });

  it('stays under 600 bytes', () => {
    expect(AI_REFERRAL_SCRIPT.length).toBeLessThan(600);
  });
});
