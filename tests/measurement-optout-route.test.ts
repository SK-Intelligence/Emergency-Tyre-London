import { describe, expect, it } from 'vitest';
import { POST } from '@/app/api/measurement-optout/route';

const post = (origin: string | null, url = 'http://localhost:3000/api/measurement-optout') =>
  POST(new Request(url, { method: 'POST', headers: { host: new URL(url).host, ...(origin ? { origin } : {}) } }));

describe('POST /api/measurement-optout', () => {
  it('sets the opt-out cookie for six months, readable by the consent gate', () => {
    const res = post('http://localhost:3000');
    expect(res.status).toBe(204);
    expect(res.headers.get('set-cookie')).toBe('etl_measurement_optout=1; Max-Age=15552000; Path=/; SameSite=Lax');
    expect(res.headers.get('cache-control')).toContain('no-store');
  });
  it('refuses another site and sets nothing', () => {
    const res = post('https://evil.example');
    expect(res.status).toBe(403);
    expect(res.headers.get('set-cookie')).toBeNull();
  });
});
