'use client';
// /send-location: share a pin (movable), say if you're safe, leave a mobile, and it goes to dispatch
// through POST /api/callback (same origin check, honeypot, rate limits, WhatsApp -> email fallback).
// No GA here (private path), no coordinate in any href.
import { useRef, useState } from 'react';
import { LocationCard } from '@/components/quick-help/LocationCard';
import { type GeoFailReason, type GeoFix, requestGeoDetailed } from '@/components/quick-help/geolocation';
import { fetchPlace } from '@/components/quick-help/placeLookup';
import { PinIcon } from '@/components/quick-help/icons';
import '@/components/quick-help/quick-help.css';
import type { CallbackResponse } from '@/lib/callback-contract';
import type { CallbackInput } from '@/lib/callback-schema';
import { site } from '@/lib/config';
import { PHONE_ERROR, validateUkMobile } from '@/lib/phone';
import type { Place } from '@/lib/share-location';
import { CONTROL_OR_FORMAT, LINK } from '@/lib/text-guards';

type Geo = 'idle' | 'locating' | GeoFailReason;
type Sent = null | 'sending' | 'paged' | 'email' | 'busy' | 'failed' | 'unknown';

const GEO_FAIL: Record<GeoFailReason, string> = {
  denied: "Couldn't get your location: location is off for this site. Type the road, junction or postcode below.",
  timeout: "Couldn't get your location. Try again, or type where you are.",
  unavailable: "Couldn't get your location. Try again, or type where you are.",
  unsupported: 'Type the road, junction or postcode below.',
};

const field =
  'block w-full min-h-14 rounded-xl border-2 border-ink/25 bg-white px-4 py-3 text-ink placeholder:text-muted focus:border-ink focus:outline-none focus-visible:ring-4 focus-visible:ring-ink/20';
const choice =
  'flex min-h-14 cursor-pointer items-center gap-3 rounded-xl border-2 border-ink/25 bg-white px-4 py-2 leading-snug has-[:checked]:border-ink has-[:checked]:bg-surface has-[:focus-visible]:ring-4 has-[:focus-visible]:ring-ink/20';
const legend = 'mb-2 flex items-start gap-3 p-0 font-extrabold leading-snug';
const err = 'm-0 mt-2 font-extrabold text-brand-strong';

function Step({ n }: { n: number }) {
  return (
    <span aria-hidden="true" className="mt-px grid h-7 w-7 shrink-0 place-items-center rounded-full bg-ink text-sm font-extrabold leading-none text-white">
      {n}
    </span>
  );
}

export function SendLocation() {
  const [geo, setGeo] = useState<Geo>('idle');
  const [fix, setFix] = useState<GeoFix | null>(null);
  const [pin, setPin] = useState<{ lat: number; lng: number } | null>(null);
  const [place, setPlace] = useState<Place | null | undefined>(undefined);
  const [text, setText] = useState('');
  const [safe, setSafe] = useState<boolean | null>(null);
  const [phone, setPhone] = useState('');
  const [errors, setErrors] = useState<{ loc?: string; safe?: string; phone?: string }>({});
  const [sent, setSent] = useState<Sent>(null);
  const attempt = useRef<{ payload: string; id: string } | null>(null);
  const placeRun = useRef(0);
  const hp = useRef<HTMLInputElement>(null);
  const textRef = useRef<HTMLInputElement>(null);
  /** Bumped to drop a search in progress when they type or send instead: a late fix must not replace that. */
  const search = useRef(0);
  const stopSearch = () => {
    search.current++;
    setGeo((g) => (g === 'locating' ? 'idle' : g));
  };
  const canGeo = geo !== 'unsupported';

  const lookup = (lat: number, lng: number) => {
    const run = ++placeRun.current;
    setPlace(undefined);
    void fetchPlace(lat, lng).then((result) => {
      if (placeRun.current === run) setPlace(result);
    });
  };

  // Geolocation only from this tap.
  const share = async () => {
    const mine = ++search.current;
    setGeo('locating');
    const r = await requestGeoDetailed();
    if (search.current !== mine) return;
    if (!r.ok) {
      setGeo(r.reason);
      if (r.reason === 'denied' || r.reason === 'unsupported') textRef.current?.focus();
      return;
    }
    setGeo('idle');
    setFix(r.fix);
    setPin(null);
    setErrors((e) => ({ ...e, loc: undefined }));
    lookup(r.fix.lat, r.fix.lng);
  };

  const onMove = (p: { lat: number; lng: number }) => {
    setPin(p);
    lookup(p.lat, p.lng);
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (sent === 'sending') return;
    const t = text.trim();
    const ph = validateUkMobile(phone);
    let locationError: string | undefined;
    if (!fix && t.length < 3) locationError = 'Share your location, or type a road or postcode';
    if (!fix && (CONTROL_OR_FORMAT.test(t) || LINK.test(t))) {
      locationError = 'Enter the road, junction or postcode without a link';
    }
    const next = {
      loc: locationError,
      safe: safe === null ? 'Tell us if you are somewhere safe' : undefined,
      phone: ph.ok ? undefined : ph.error || PHONE_ERROR,
    };
    setErrors(next);
    if (next.loc || next.safe || next.phone || !ph.ok) return;

    const location: CallbackInput['location'] = fix
      ? pin
        ? { kind: 'geo', lat: pin.lat, lng: pin.lng, adjusted: true }
        : { kind: 'geo', lat: fix.lat, lng: fix.lng, ...(fix.accuracy !== undefined ? { accuracy: fix.accuracy } : {}) }
      : { kind: 'text', text: t.slice(0, 200) };
    const request: Omit<CallbackInput, 'idempotencyKey'> = {
      phone: ph.e164,
      safe: safe!,
      location,
      problem: 'not_sure',
      source: '/send-location',
      ...(hp.current?.value ? { website: hp.current.value } : {}),
    };
    const payload = JSON.stringify(request);
    if (attempt.current?.payload !== payload) {
      attempt.current = { payload, id: crypto.randomUUID() };
    }
    const body: CallbackInput = { ...request, idempotencyKey: attempt.current.id };
    stopSearch();
    setSent('sending');
    try {
      const res = await fetch('/api/callback', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(body),
        signal: AbortSignal.timeout(15_000),
      });
      if (res.status === 429) return setSent('busy');
      if (res.status === 409) return setSent('unknown');
      const r = (await res.json().catch(() => null)) as (CallbackResponse | { ok: false; fields?: string[] }) | null;
      if (res.status === 400 && r && !r.ok && 'fields' in r && r.fields?.includes('location') && !fix) {
        setErrors((previous) => ({ ...previous, loc: 'Enter the road, junction or postcode without a link' }));
        setSent(null);
        return;
      }
      if (!res.ok || !r?.ok || r.mode === 'failed') return setSent('failed');
      setSent(r.mode === 'email_only' ? 'email' : 'paged');
    } catch {
      setSent('unknown');
    }
  };

  if (sent === 'paged' || sent === 'email') {
    return (
      <div className="mt-6 rounded-2xl bg-surface px-5 py-6" role="status">
        <p className="m-0 text-[1.375rem] font-extrabold leading-tight">Sent. The team has your location.</p>
        <p className="mb-0 mt-2 text-muted">
          {sent === 'paged' ? 'A dispatcher will ring you on the number you gave.' : 'A dispatcher will ring you back. If it is urgent, call now.'}
        </p>
        <a href={`tel:${site.phone.e164}`} className="mt-4 inline-flex min-h-14 w-full items-center justify-center rounded-2xl bg-brand-strong px-6 text-lg font-extrabold text-white no-underline">
          Call {site.phone.display}
        </a>
      </div>
    );
  }

  const failed = geo !== 'idle' && geo !== 'locating' ? geo : null;
  const retry = failed === 'timeout' || failed === 'unavailable';

  return (
    <form onSubmit={submit} noValidate className="mt-6 flex flex-col gap-6">
      <div className="contents" inert={sent === 'sending'}>
        <div aria-hidden="true" style={{ position: 'absolute', left: '-10000px', width: 1, height: 1, overflow: 'hidden' }}>
          <label>
            Website
            <input ref={hp} type="text" name="website" tabIndex={-1} autoComplete="off" defaultValue="" />
          </label>
        </div>

        <div>
          <p className={legend}>
            <Step n={1} />
            <span>Where is the car?</span>
          </p>
          {fix ? (
            <div className="flex flex-col">
              <LocationCard
                fix={pin ? { ...pin } : fix}
                anchor={fix}
                adjusted={!!pin}
                place={place}
                live
                onMove={onMove}
                onChange={() => {
                  placeRun.current++;
                  setFix(null);
                  setPin(null);
                  setPlace(undefined);
                }}
              />
            </div>
          ) : (
            canGeo && (
              <button type="button" className="qh-btn qh-btn--primary w-full" onClick={share} disabled={geo === 'locating'}>
                <PinIcon size={20} />
                <span>{geo === 'locating' ? 'Finding you… (tap Allow if asked)' : retry ? 'Try again' : 'Share location'}</span>
              </button>
            )
          )}
          {failed && (
            <p role="alert" className="m-0 mt-2 text-muted">
              {GEO_FAIL[failed]}
            </p>
          )}
          {!fix && (
            <div className="mt-3">
              <label htmlFor="sl-loc" className="mb-1 block text-sm font-extrabold">
                {canGeo ? 'Or type a road or postcode' : 'Type a road or postcode'}
              </label>
              <input
                ref={textRef}
                id="sl-loc"
                type="text"
                autoComplete="street-address"
                enterKeyHint="next"
                maxLength={200}
                placeholder="e.g. A406 Brent Cross, or N3 1AB"
                value={text}
                onChange={(e) => {
                  setText(e.target.value);
                  stopSearch();
                }}
                aria-invalid={errors.loc ? true : undefined}
                aria-describedby={errors.loc ? 'sl-loc-err' : undefined}
                className={field}
              />
            </div>
          )}
          {errors.loc && (
            <p id="sl-loc-err" role="alert" className={err}>
              {errors.loc}
            </p>
          )}
        </div>

        <fieldset className="m-0 border-0 p-0">
          <legend className={legend}>
            <Step n={2} />
            <span>Are you somewhere safe, away from traffic?</span>
          </legend>
          <div className="grid grid-cols-2 gap-2">
            <label className={choice}>
              <input type="radio" name="safe" checked={safe === true} onChange={() => setSafe(true)} className="h-6 w-6 shrink-0 accent-ink" /> Yes
            </label>
            <label className={choice}>
              <input type="radio" name="safe" checked={safe === false} onChange={() => setSafe(false)} className="h-6 w-6 shrink-0 accent-ink" /> No
            </label>
          </div>
          {safe === false && (
            <p className="m-0 mt-2 rounded-xl bg-warn-bg px-4 py-3 text-warn-ink">
              If you are in danger, <a href="tel:999" className="font-extrabold text-warn-ink underline underline-offset-4">call 999</a>. If you can get out safely, exit on the side furthest from traffic and wait behind a barrier if there is one.
            </p>
          )}
          {errors.safe && (
            <p role="alert" className={err}>
              {errors.safe}
            </p>
          )}
        </fieldset>

        <div>
          <label htmlFor="sl-phone" className={legend}>
            <Step n={3} />
            <span>Your UK mobile number, so the team can ring you</span>
          </label>
          <input
            id="sl-phone"
            type="tel"
            inputMode="tel"
            autoComplete="tel"
            enterKeyHint="send"
            maxLength={32}
            placeholder="07123 456789"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            aria-invalid={errors.phone ? true : undefined}
            aria-describedby={errors.phone ? 'sl-phone-err' : undefined}
            className={field}
          />
          {errors.phone && (
            <p id="sl-phone-err" role="alert" className={err}>
              {errors.phone}
            </p>
          )}
        </div>

      </div>

      <div>
        <button
          type="submit"
          disabled={sent === 'sending'}
          className="min-h-16 w-full rounded-2xl border-0 bg-brand-strong px-6 text-[1.375rem] font-extrabold leading-tight text-white active:brightness-90 disabled:opacity-70"
        >
          {sent === 'sending' ? 'Sending…' : 'Send my location to the team'}
        </button>
        {(sent === 'failed' || sent === 'busy' || sent === 'unknown') && (
          <p role="alert" className="m-0 mt-3 rounded-xl border-2 border-warn-ink bg-warn-bg px-4 py-3 font-extrabold text-warn-ink">
            {sent === 'busy' && 'Too many tries from this connection.'}
            {sent === 'unknown' && 'We may not have received it.'}
            {sent === 'failed' && "Couldn't send that."} Please call{' '}
            <a href={`tel:${site.phone.e164}`} className="text-warn-ink underline underline-offset-4">
              {site.phone.display}
            </a>
            .
          </p>
        )}
        <p className="m-0 mt-3 text-center text-sm text-muted">
          Your location and mobile number go to our dispatcher so they can ring you and send a fitter.{' '}
          <a href="/privacy" className="inline-flex min-h-12 items-center underline underline-offset-4">
            Privacy notice
          </a>
        </p>
      </div>
    </form>
  );
}
