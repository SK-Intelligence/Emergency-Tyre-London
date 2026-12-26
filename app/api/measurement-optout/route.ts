// POST /api/measurement-optout: remembers "Reject" as a cookie set by the server. Safari drops cookies and storage
// written by script after about 7 days, and a forgotten Reject would silently turn measurement back on.
// Readable by script on purpose: readStoredConsent() checks it. Stores and logs nothing.
import { OPTOUT_COOKIE, OPTOUT_MAX_AGE } from '@/lib/measurement-gate';
import { isOriginAllowed } from '@/lib/origin';
import { NO_STORE } from '../_lib/http';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export function POST(req: Request): Response {
  if (!isOriginAllowed(req.headers, req.url)) return new Response(null, { status: 403, headers: NO_STORE });
  const secure = new URL(req.url).protocol === 'https:' ? '; Secure' : '';
  return new Response(null, {
    status: 204,
    headers: { ...NO_STORE, 'Set-Cookie': `${OPTOUT_COOKIE}=1; Max-Age=${OPTOUT_MAX_AGE}; Path=/; SameSite=Lax${secure}` },
  });
}
