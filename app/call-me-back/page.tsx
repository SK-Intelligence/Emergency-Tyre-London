// No-JS fallback callback form (plan D2). Server-rendered, noindex, no-store.
// Phone-first polish: numbered steps like the chat, 48px rows with 8px gaps, submit sits above the fixed Call bar.
import type { Metadata } from 'next';
import { randomUUID } from 'node:crypto';
import { PriceStrip } from '@/components/home/TrustTiles';
import { OutlineCall } from '@/components/callback/ui';
import { teamMessageText } from '@/lib/claims';
import { site } from '@/lib/config';
import { PHONE_ERROR } from '@/lib/phone';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: teamMessageText('label'),
  description: 'Tell us where you are and the team will ring you back. If it is urgent, calling is fastest.',
  robots: { index: false, follow: false },
  // same-origin, not no-referrer: the form POST needs its same-origin Referer (UTM logging, and the /sent page's
  // generate_lead check), while nothing from this page reaches another site.
  referrer: 'same-origin',
};

const SOURCE_RE = /^\/[A-Za-z0-9\-_/]*$/;

const PROBLEMS = [
  ['puncture', 'Puncture or flat'],
  ['blowout', 'Blowout'],
  ['damaged_wheel', 'Damaged wheel'],
  ['not_sure', 'Not sure'],
] as const;

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

const field =
  'block w-full min-h-14 rounded-xl border-2 border-ink/25 bg-white px-4 py-3 text-ink placeholder:text-muted focus:border-ink focus:outline-none focus-visible:ring-4 focus-visible:ring-ink/20';
const choice =
  'flex min-h-14 cursor-pointer items-center gap-3 rounded-xl border-2 border-ink/25 bg-white px-4 py-2 leading-snug has-[:checked]:border-ink has-[:checked]:bg-surface has-[:focus-visible]:ring-4 has-[:focus-visible]:ring-ink/20';
const radio = 'h-6 w-6 shrink-0 accent-ink';
const legend = 'mb-2 flex items-start gap-3 p-0 font-extrabold leading-snug';

function Step({ n }: { n: number }) {
  return (
    <span
      aria-hidden="true"
      className="mt-px grid h-7 w-7 shrink-0 place-items-center rounded-full bg-ink text-sm font-extrabold leading-none text-white"
    >
      {n}
    </span>
  );
}

export default async function CallMeBackPage({ searchParams }: Props) {
  const sp = await searchParams;
  const from = typeof sp.from === 'string' && SOURCE_RE.test(sp.from) && sp.from.length <= 200 ? sp.from : '/call-me-back';
  const error = sp.error === 'phone' ? PHONE_ERROR : sp.error === 'invalid' ? 'Please check the form and try again.' : null;

  return (
    <main id="main" className="mx-auto w-full max-w-xl px-4 pb-8 pt-6 md:pb-12 md:pt-10">
      <PriceStrip tone="dark" className="mb-3" />
      <h1 className="m-0 text-[1.75rem] leading-tight">{teamMessageText('label')}</h1>
      <p className="mb-4 mt-2 text-muted">
        Tell us where you are; the team will ring you back. If it&apos;s urgent, calling is fastest.
      </p>
      <OutlineCall label="Call now" />

      {error && (
        <p role="alert" className="mt-4 rounded-xl border-2 border-warn-ink bg-warn-bg px-4 py-3 font-extrabold text-warn-ink">
          {error}
        </p>
      )}

      <form method="post" action="/api/callback" className="mt-6 flex flex-col gap-6">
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
          <legend className={legend}>
            <Step n={1} />
            <span>Are you somewhere safe, away from traffic?</span>
          </legend>
          <div className="grid grid-cols-2 gap-2">
            <label className={choice}>
              <input type="radio" name="safe" value="yes" required className={radio} /> Yes
            </label>
            <label className={choice}>
              <input type="radio" name="safe" value="no" className={radio} /> No
            </label>
          </div>
          <p className="m-0 mt-1">
            <a
              href="tel:999"
              className="inline-flex min-h-12 items-center font-extrabold text-ink underline underline-offset-4"
            >
              In danger? Call 999
            </a>
          </p>
        </fieldset>

        <div>
          <label htmlFor="location" className={legend}>
            <Step n={2} />
            <span>Where are you?</span>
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
          <legend className={legend}>
            <Step n={3} />
            <span>What&apos;s the problem?</span>
          </legend>
          <div className="grid gap-2">
            {PROBLEMS.map(([v, label], i) => (
              <label key={v} className={choice}>
                <input type="radio" name="problem" value={v} required={i === 0} className={radio} /> {label}
              </label>
            ))}
          </div>
        </fieldset>

        <div>
          <label htmlFor="phone" className={legend}>
            <Step n={4} />
            <span>Your UK mobile number</span>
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
            className={`${field} ${sp.error === 'phone' ? 'border-brand-strong' : ''}`}
          />
          {sp.error === 'phone' && (
            <p id="phone-error" className="m-0 mt-2 font-extrabold text-brand-strong">
              {PHONE_ERROR}
            </p>
          )}
        </div>

        <div>
          <button
            type="submit"
            className="min-h-16 w-full rounded-2xl border-0 bg-brand-strong px-6 text-[1.375rem] font-extrabold leading-tight text-white active:brightness-90"
          >
            Send to the team
          </button>
          <p className="m-0 mt-3 text-center text-sm text-muted">
            We use your number to call you about this breakdown, to WhatsApp you a live tracking link if a fitter is sent, and once the job is done to send one WhatsApp asking for a review. Don&apos;t want the review message? Tell us on the call or reply STOP.{' '}
            <a href="/privacy" className="inline-flex min-h-12 items-center underline underline-offset-4">
              Privacy notice
            </a>
          </p>
        </div>
      </form>

      <p className="m-0 mt-4 text-center text-sm text-muted">
        Prefer to talk?{' '}
        <a href={`tel:${site.phone.e164}`} className="inline-flex min-h-12 items-center font-extrabold text-ink underline underline-offset-4">
          {site.phone.display}
        </a>
      </p>
    </main>
  );
}
