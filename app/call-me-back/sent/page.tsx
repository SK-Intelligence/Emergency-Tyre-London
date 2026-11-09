// No-JS result page after the /call-me-back form (303 target). noindex, no-store.
import type { Metadata } from 'next';
import { CallNowButton } from '@/components/cta/CallNowButton';
import { site } from '@/lib/config';
import { ordinal } from '@/lib/ordinal';
import { getStatus, isRequestId, type StatusResult } from '@/lib/queue';
import { redisConfigured } from '@/lib/redis';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Callback request',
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
    return await getStatus(id, Date.now(), AbortSignal.timeout(site.queue.redisTimeoutMs));
  } catch {
    return null;
  }
}

function positionLine(pos: number | null): string {
  if (pos === null) return "You're in the queue — next available dispatcher";
  return pos === 1 ? "You're next in the callback queue" : `You're ${ordinal(pos)} in the callback queue`;
}

export default async function SentPage({ searchParams }: Props) {
  const sp = await searchParams;
  const raw = one(sp.state);
  const state: State = (STATES as readonly string[]).includes(raw ?? '') ? (raw as State) : 'failed';
  const id = isRequestId(one(sp.id)) ? one(sp.id)! : null;
  const posParam = Number(one(sp.pos));
  let pos = Number.isInteger(posParam) && posParam >= 1 && posParam <= 999 ? posParam : null;

  let closed: string | null = null;
  if (id && (state === 'paged' || state === 'dev')) {
    const live = await liveStatus(id);
    if (live) {
      if (live.status === 'called') closed = 'Dispatch is calling you now.';
      else if (live.status !== 'open') closed = 'This request has closed — call us now.';
      else pos = live.position;
    }
  }

  let heading: string;
  let body: React.ReactNode;
  switch (state) {
    case 'paged':
    case 'dev':
      heading = closed ?? "You're in the queue";
      body = closed ? null : (
        <>
          <p className="my-3 text-lg font-extrabold">{positionLine(pos)}</p>
          <p className="text-muted">A dispatcher will ring you back shortly. Keep your phone nearby.</p>
          {state === 'dev' && <p className="text-sm text-muted">Test mode: no message was actually sent.</p>}
          {id && (
            <p>
              <a href={`/call-me-back/sent?state=${state}&id=${id}`} className="inline-flex min-h-12 items-center font-extrabold underline underline-offset-4">
                Check my place again
              </a>
            </p>
          )}
        </>
      );
      break;
    case 'email':
      heading = "We've sent your details to dispatch";
      body = <p className="text-muted">For the fastest help, call now.</p>;
      break;
    case 'cancelled':
      heading = 'Your request is cancelled';
      body = <p className="text-muted">If you still need help, call us any time.</p>;
      break;
    case 'cancel_failed':
      heading = "We couldn't cancel it";
      body = <p className="text-muted">A dispatcher may still ring you. Call us if you need to change anything.</p>;
      break;
    default:
      heading = "We couldn't send it — call us now";
      body = (
        <p className="text-muted">
          {one(sp.reason) === 'busy'
            ? "We've had several requests from this connection. Please call us instead."
            : 'Something went wrong sending your request. Calling is the fastest way to get help.'}
        </p>
      );
  }

  const canCancel = id && !closed && (state === 'paged' || state === 'dev' || state === 'email');

  return (
    <main id="main" className="mx-auto max-w-xl px-4 pb-10 pt-6">
      <h1 className="m-0 text-[1.75rem] leading-tight">{heading}</h1>
      <div aria-live="polite">{body}</div>
      <div className="mt-6">
        <CallNowButton label={state === 'paged' || state === 'dev' ? 'Call us now' : 'Call now'} />
      </div>
      {state === 'failed' && (
        <p className="mt-4">
          <a href="/call-me-back" className="inline-flex min-h-12 items-center font-extrabold underline underline-offset-4">
            Try the form again
          </a>
        </p>
      )}
      {canCancel && (
        <form method="post" action={`/api/queue/${id}/self`} className="mt-6">
          <input type="hidden" name="reason" value="cancel" />
          <button type="submit" className="min-h-12 rounded-xl border-2 border-ink bg-white px-5 font-extrabold text-ink">
            Cancel my request
          </button>
        </form>
      )}
    </main>
  );
}
