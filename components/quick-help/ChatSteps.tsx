'use client';
// Footer controls for each chat step. Presentational: ChatFlow owns the conversation state.
import { useRef, useState } from 'react';
import { PHONE_ERROR, maskPhone, validateUkMobile } from '@/lib/phone';
import { site } from '@/lib/config';
import { type GeoFailReason, type GeoFix, requestGeoDetailed } from './geolocation';
import { PhoneIcon, PinIcon } from './icons';
import type { ChatLocation, Problem } from './types';

const scrollIntoView = (e: React.FocusEvent<HTMLElement>) => {
  const el = e.currentTarget;
  window.setTimeout(() => el.scrollIntoView?.({ block: 'center', behavior: 'smooth' }), 80);
};

export function ChatStepSafe({ onAnswer }: { onAnswer(safe: boolean): void }) {
  return (
    <div className="qh-pills qh-pills--two">
      <button type="button" className="qh-pill" onClick={() => onAnswer(true)}>
        Yes, I&apos;m safe
      </button>
      <button type="button" className="qh-pill" onClick={() => onAnswer(false)}>
        Not safe
      </button>
    </div>
  );
}

/** "Not safe" branch: safety advice sits in the thread, this is the footer. */
export function ChatStepUnsafe({ onNowSafe, onCallNow }: { onNowSafe(): void; onCallNow?: () => void }) {
  return (
    <>
      <a href={`tel:${site.phone.e164}`} className="qh-btn qh-btn--primary" onClick={onCallNow}>
        <PhoneIcon size={20} />
        <span>Call now</span>
        <span className="qh-sr"> on {site.phone.display}</span>
      </a>
      <a href="tel:999" className="qh-btn qh-btn--outline">
        <span>Danger? Call 999</span>
      </a>
      <button type="button" className="qh-btn qh-btn--ghost" onClick={onNowSafe}>
        I&apos;m safe now, continue
      </button>
    </>
  );
}

type GeoState = 'idle' | 'locating' | GeoFailReason;

const GEO_FAIL: Record<GeoFailReason, string> = {
  denied: "Couldn't get your location: location is off for this site. Type the road, junction or postcode.",
  timeout: "Couldn't get your location. Try again, or type where you are.",
  unavailable: "Couldn't get your location. Try again, or type where you are.",
  unsupported: "Couldn't get your location. Type the road, junction or postcode.",
};

export function ChatStepLocation({
  onLocation,
  onGeo,
  onSkip,
}: {
  onLocation(l: ChatLocation | null, label: string): void;
  /** A fix arrived: ChatFlow shows the pin card and moves on. */
  onGeo(fix: GeoFix): void;
  onSkip(): void;
}) {
  const [geo, setGeo] = useState<GeoState>('idle');
  const [text, setText] = useState('');
  const [err, setErr] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);
  const canGeo = typeof navigator !== 'undefined' && 'geolocation' in navigator && geo !== 'unsupported';

  // Geolocation is requested ONLY from this tap handler, never on load.
  const share = async () => {
    setGeo('locating');
    const r = await requestGeoDetailed();
    if (r.ok) return onGeo(r.fix);
    setGeo(r.reason);
    if (r.reason === 'denied' || r.reason === 'unsupported') inputRef.current?.focus();
  };

  const submitManual = (e: React.FormEvent) => {
    e.preventDefault();
    const v = text.trim();
    if (v.length < 3) return setErr('Enter a road name or postcode');
    onLocation({ kind: 'manual', text: v.slice(0, 200) }, v);
  };

  const failed = geo !== 'idle' && geo !== 'locating' ? geo : null;
  const retry = failed === 'timeout' || failed === 'unavailable';

  return (
    <>
      {canGeo && (
        <button type="button" className="qh-btn qh-btn--primary" onClick={share} disabled={geo === 'locating'}>
          <PinIcon size={20} />
          <span>{geo === 'locating' ? 'Finding you… (tap Allow if asked)' : retry ? 'Try again' : 'Share location'}</span>
        </button>
      )}
      {failed && (
        <p className="qh-note" role="alert">
          {GEO_FAIL[failed]}
        </p>
      )}
      <form onSubmit={submitManual} noValidate className="qh-field">
        <label htmlFor="qh-loc" className="qh-label">
          {canGeo ? 'Or type a road or postcode' : 'Type a road or postcode'}
        </label>
        <div className="qh-field__row">
          <input
            ref={inputRef}
            id="qh-loc"
            name="location"
            type="text"
            autoComplete="street-address"
            enterKeyHint="next"
            placeholder="e.g. A406 Brent Cross, or N3 1AB"
            value={text}
            onChange={(e) => {
              setText(e.target.value);
              setErr('');
            }}
            onFocus={scrollIntoView}
            aria-invalid={err ? true : undefined}
            aria-describedby={err ? 'qh-loc-err' : undefined}
            className="qh-input"
          />
          <button type="submit" className="qh-btn qh-btn--dark qh-btn--inline">
            Next
          </button>
        </div>
        {err && (
          <p id="qh-loc-err" className="qh-error" role="alert">
            {err}
          </p>
        )}
      </form>
      <button type="button" className="qh-btn qh-btn--ghost" onClick={onSkip}>
        Skip, I&apos;ll tell them on the call
      </button>
    </>
  );
}

const PROBLEMS: ReadonlyArray<{ id: Problem; label: string }> = [
  { id: 'blowout', label: 'Blowout' },
  { id: 'flat', label: 'Flat or slow puncture' },
  { id: 'damaged', label: 'Damaged wheel' },
  { id: 'unsure', label: 'Not sure' },
];

export const problemLabel = (p: Problem) => PROBLEMS.find((x) => x.id === p)?.label ?? '';

export function ChatStepProblem({ onPick }: { onPick(p: Problem): void }) {
  return (
    <div className="qh-pills">
      {PROBLEMS.map((p) => (
        <button key={p.id} type="button" className="qh-pill" onClick={() => onPick(p.id)}>
          {p.label}
        </button>
      ))}
    </div>
  );
}

export function ChatStepPhone({ onSubmit }: { onSubmit(e164: string, masked: string): void }) {
  const [value, setValue] = useState('');
  const [err, setErr] = useState('');

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const r = validateUkMobile(value);
    if (!r.ok) return setErr(r.error || PHONE_ERROR);
    onSubmit(r.e164, maskPhone(r.e164));
  };

  return (
    <form onSubmit={submit} noValidate className="qh-field">
      <label htmlFor="qh-phone" className="qh-label">
        Last step: your mobile number
      </label>
      <div className="qh-field__row">
        <input
          id="qh-phone"
          name="phone"
          type="tel"
          inputMode="tel"
          autoComplete="tel"
          enterKeyHint="send"
          placeholder="07…"
          value={value}
          onChange={(e) => {
            setValue(e.target.value);
            setErr('');
          }}
          onFocus={scrollIntoView}
          aria-invalid={err ? true : undefined}
          aria-describedby={err ? 'qh-phone-err' : undefined}
          className="qh-input"
        />
        <button type="submit" className="qh-btn qh-btn--primary qh-btn--inline">
          Send to the team
        </button>
      </div>
      <p className="qh-note">
        We use your number to call you about this breakdown, to WhatsApp you a tracking link if a fitter is sent, and once the job is done to send one WhatsApp asking for a review (reply STOP or tell us to opt out).{' '}
        <a href="/privacy" target="_blank" rel="noopener" className="qh-link">Privacy notice</a>
      </p>
      {err && (
        <p id="qh-phone-err" className="qh-error" role="alert">
          {err}
        </p>
      )}
    </form>
  );
}
