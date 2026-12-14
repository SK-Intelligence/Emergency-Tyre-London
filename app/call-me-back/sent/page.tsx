// No-JS result page after the /call-me-back form (303 target). noindex, no-store.
import type { Metadata } from 'next';
import { CheckGlyph, LINK_ACTION, OutlineCall, PAGE_MAIN, StatusBadge } from '@/components/callback/ui';
import { CallNowButton } from '@/components/cta/CallNowButton';
import { teamMessageText } from '@/lib/claims';
import { site } from '@/lib/config';
import { ordinal } from '@/lib/ordinal';
import { getStatus, isRequestId, type StatusResult } from '@/lib/queue';
import { redisConfigured } from '@/lib/redis';
import { headers } from 'next/headers';
import { ipFromHeaders } from '@/app/api/_lib/http';
import { createDeadline } from '@/lib/deadline';
import { hit, pollBuckets } from '@/lib/ratelimit';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Message sent',
  robots: { index: false, follow: false },
  referrer: 'no-referrer',
};

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };
const STATES = ['paged', 'dev', 'email', 'failed', 'cancelled', 'cancel_failed'] as const;
type State = (typeof STATES)[number];

const one = (v: string | string[] | undefined) => (typeof v === 'string' ? v : undefined);

async function liveStatus(id: string): Promise<StatusResult | null> {
  if (!redisConfigured()) return null;
  try {
    // Same per-requestId / per-IP poll limits as GET /api/queue/[id]; over them, show no live data.
    const rl = await hit(pollBuckets(ipFromHeaders(await headers()), id), createDeadline(site.queue.redisTimeoutMs * 2));
    if (!rl.ok) return null;
    return await getStatus(id, Date.now(), AbortSignal.timeout(site.queue.redisTimeoutMs));
  } catch {
    return null;
  }
}

/** live=false: the number came from the URL at submit time, so say so rather than imply it's current. */
function positionLine(pos: number | null, live: boolean): string {
  if (pos === null) return "You're in line — the next available dispatcher will ring you";
  if (!live) return `You were ${ordinal(pos)} when you joined — it may have changed`;
  return pos === 1 ? "You're next in the queue" : `You're ${ordinal(pos)} in the queue`;
}

export default async function SentPage({ searchParams }: Props) {
  const sp = await searchParams;
  const raw = one(sp.state);
  const state: State = (STATES as readonly string[]).includes(raw ?? '') ? (raw as State) : 'failed';
  const id = isRequestId(one(sp.id)) ? one(sp.id)! : null;
  const posParam = Number(one(sp.pos));
  let pos = Number.isInteger(posParam) && posParam >= 1 && posParam <= 999 ? posParam : null;

  let closed: string | null = null;
  let calling = false;
  let posLive = false;
  if (id && (state === 'paged' || state === 'dev')) {
    const live = await liveStatus(id);
    if (live) {
      if (live.status === 'called') {
        closed = 'Dispatch has picked up your request.';
        calling = true;
      }
      else if (live.status !== 'open') closed = 'This request has closed — call us now.';
      else {
        pos = live.position;
        posLive = true;
      }
    }
  }

  let heading: string;
  let tone: 'ok' | 'bad' | 'muted' | 'info' = 'info';
  let glyph: React.ReactNode = '!';
  let body: React.ReactNode;
  // Failure-type states put Call now first and large; others keep it as the outlined fallback.
  let callFirst = false;
  switch (state) {
    case 'paged':
    case 'dev':
      heading = closed ?? "Message sent";
      tone = closed && !calling ? 'muted' : 'ok';
      glyph = <CheckGlyph />;
      body = closed ? null : (
        <>
          <p className="m-0 mt-4 text-[1.125rem] font-extrabold">{positionLine(pos, posLive)}</p>
          <p className="m-0 mt-2 text-muted">{teamMessageText('sent')} Keep your phone nearby.</p>
          {state === 'dev' && <p className="m-0 mt-2 text-sm text-muted">Test mode: no message was actually sent.</p>}
        </>
      );
      callFirst = !!closed;
      break;
    case 'email':
      heading = "We've sent your details to dispatch";
      tone = 'info';
      glyph = <CheckGlyph />;
      body = <p className="m-0 mt-2 text-muted">For the fastest help, call now.</p>;
      callFirst = true;
      break;
    case 'cancelled':
      heading = 'Your request is cancelled';
      tone = 'muted';
      glyph = <CheckGlyph />;
      body = <p className="m-0 mt-2 text-muted">If you still need help, call us any time.</p>;
      break;
    case 'cancel_failed':
      heading = "We couldn't cancel it";
      tone = 'bad';
      body = <p className="m-0 mt-2 text-muted">A dispatcher may still ring you. Call us if you need to change anything.</p>;
      callFirst = true;
      break;
    default:
      heading = "We couldn't send it — call us now";
      tone = 'bad';
      callFirst = true;
      body = (
        <p className="m-0 mt-2 text-muted">
          {one(sp.reason) === 'busy'
            ? "We've had several requests from this connection. Please call us instead."
            : 'Something went wrong sending your request. Calling is the fastest way to get help.'}
        </p>
      );
  }

  const isQueued = state === 'paged' || state === 'dev';
  const callLabel = isQueued && !closed ? "Can't wait? Call us now" : 'Call now';
  const canCancel = id && !closed && (state === 'paged' || state === 'dev' || state === 'email');
  const bad = tone === 'bad';

  return (
    <main id="main" className={PAGE_MAIN}>
      <div className="flex flex-col items-center text-center">
        <StatusBadge tone={tone}>{glyph}</StatusBadge>
        <h1 className={`m-0 mt-4 text-[1.75rem] leading-tight ${bad ? 'text-brand-strong' : ''}`} tabIndex={-1}>
          {heading}
        </h1>
        <div aria-live="polite">{body}</div>
      </div>

      <div className="mt-auto flex flex-col gap-2 pt-8 md:mx-auto md:w-full md:max-w-sm">
        {callFirst ? <CallNowButton label={callLabel} /> : <OutlineCall label={callLabel} />}
        {state === 'failed' && (
          <a href="/call-me-back" className={LINK_ACTION}>
            Try the form again
          </a>
        )}
        {isQueued && !closed && id && (
          <a href={`/call-me-back/sent?state=${state}&id=${id}`} className={LINK_ACTION}>
            Check my place again
          </a>
        )}
        {canCancel && (
          <form method="post" action={`/api/queue/${id}/self`} className="m-0 flex">
            <input type="hidden" name="reason" value="cancel" />
            <button
              type="submit"
              className="min-h-12 w-full rounded-xl border-0 bg-transparent px-2 font-extrabold text-brand-strong underline underline-offset-4"
            >
              Cancel my request
            </button>
          </form>
        )}
      </div>
    </main>
  );
}
