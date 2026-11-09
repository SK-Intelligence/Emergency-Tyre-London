// No-JS fallback callback form (plan D2). Server-rendered, noindex, no-store. A designer polishes it later.
import type { Metadata } from 'next';
import { randomUUID } from 'node:crypto';
import { CallNowButton } from '@/components/cta/CallNowButton';
import { site } from '@/lib/config';
import { PHONE_ERROR } from '@/lib/phone';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Request a callback',
  description: "Can't talk right now? Leave your mobile number and a dispatcher will ring you back.",
  robots: { index: false, follow: false },
};

const SOURCE_RE = /^\/[A-Za-z0-9\-_/]*$/;

const PROBLEMS = [
  ['puncture', 'Puncture or flat'],
  ['blowout', 'Blowout'],
  ['damaged_wheel', 'Damaged wheel'],
  ['not_sure', 'Not sure'],
] as const;

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

const field = 'block w-full min-h-12 rounded-xl border-2 border-line bg-white px-4 py-3 text-ink focus:border-ink';
const choice =
  'flex min-h-12 items-center gap-3 rounded-xl border-2 border-line px-4 py-2 has-[:checked]:border-ink has-[:checked]:bg-surface';

export default async function CallMeBackPage({ searchParams }: Props) {
  const sp = await searchParams;
  const from = typeof sp.from === 'string' && SOURCE_RE.test(sp.from) && sp.from.length <= 200 ? sp.from : '/call-me-back';
  const error = sp.error === 'phone' ? PHONE_ERROR : sp.error === 'invalid' ? 'Please check the form and try again.' : null;

  return (
    <main id="main" className="mx-auto max-w-xl px-4 pb-10 pt-6">
      <h1 className="m-0 text-[1.75rem] leading-tight">Can&apos;t talk? We&apos;ll call you</h1>
      <p className="mb-5 mt-2 text-muted">
        Leave your mobile number and a dispatcher will ring you back. If it&apos;s urgent, calling is fastest.
      </p>
      <div className="mb-6">
        <CallNowButton label="Call now" />
      </div>

      {error && (
        <p role="alert" className="mb-4 rounded-xl bg-warn-bg px-4 py-3 font-extrabold text-warn-ink">
          {error}
        </p>
      )}

      <form method="post" action="/api/callback" className="flex flex-col gap-5">
        <input type="hidden" name="idempotencyKey" value={randomUUID()} />
        <input type="hidden" name="source" value={from} />
        {/* Honeypot: hidden from people and assistive tech. */}
        <div aria-hidden="true" style={{ position: 'absolute', left: '-10000px', width: 1, height: 1, overflow: 'hidden' }}>
          <label>
            Website
            <input type="text" name="website" tabIndex={-1} autoComplete="off" defaultValue="" />
          </label>
        </div>

        <fieldset className="m-0 border-0 p-0">
          <legend className="mb-2 font-extrabold">Are you somewhere safe, away from traffic?</legend>
          <div className="grid grid-cols-2 gap-3">
            <label className={choice}>
              <input type="radio" name="safe" value="yes" required className="h-5 w-5" /> Yes
            </label>
            <label className={choice}>
              <input type="radio" name="safe" value="no" className="h-5 w-5" /> No
            </label>
          </div>
        </fieldset>

        <div>
          <label htmlFor="location" className="mb-2 block font-extrabold">
            Where are you?
          </label>
          <input
            id="location"
            name="location"
            type="text"
            required
            minLength={3}
            maxLength={200}
            autoComplete="street-address"
            enterKeyHint="next"
            placeholder="Road, junction or postcode"
            className={field}
          />
        </div>

        <fieldset className="m-0 border-0 p-0">
          <legend className="mb-2 font-extrabold">What&apos;s the problem?</legend>
          <div className="grid gap-3">
            {PROBLEMS.map(([v, label], i) => (
              <label key={v} className={choice}>
                <input type="radio" name="problem" value={v} required={i === 0} className="h-5 w-5" /> {label}
              </label>
            ))}
          </div>
        </fieldset>

        <div>
          <label htmlFor="phone" className="mb-2 block font-extrabold">
            Your UK mobile number
          </label>
          <input
            id="phone"
            name="phone"
            type="tel"
            inputMode="tel"
            autoComplete="tel"
            enterKeyHint="send"
            required
            maxLength={32}
            placeholder="07123 456789"
            aria-invalid={sp.error === 'phone' ? true : undefined}
            aria-describedby={sp.error === 'phone' ? 'phone-error' : undefined}
            className={field}
          />
          {sp.error === 'phone' && (
            <p id="phone-error" className="mt-2 text-brand-strong">
              {PHONE_ERROR}
            </p>
          )}
        </div>

        <div className="sticky bottom-0 -mx-4 bg-white px-4 pb-[calc(12px+var(--safe-b))] pt-3">
          <button
            type="submit"
            className="min-h-14 w-full rounded-2xl border-0 bg-brand-strong px-6 text-lg font-extrabold text-white"
          >
            Call me back
          </button>
        </div>
      </form>

      <p className="mt-6 text-sm text-muted">
        We only use your number to call you about this breakdown. Prefer to talk?{' '}
        <a href={`tel:${site.phone.e164}`} className="font-extrabold text-ink">
          {site.phone.display}
        </a>
      </p>
    </main>
  );
}
