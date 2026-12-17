'use client';
// The 4-step conversation. Owns the step state; emits ChatSubmission once at the end.
import { useCallback, useEffect, useRef, useState } from 'react';
import { ChatHeader } from './ChatHeader';
import {
  ChatStepLocation,
  ChatStepPhone,
  ChatStepProblem,
  ChatStepSafe,
  ChatStepUnsafe,
  problemLabel,
} from './ChatSteps';
import { TypingDot } from './TypingDot';
import { formatTyreSize } from '@/lib/tyre-size';
import type { GeoFix } from './geolocation';
import { LocationCard } from './LocationCard';
import { fetchPlace } from './placeLookup';
import type { Place } from '@/lib/share-location';
import type { ChatLocation, ChatSubmission, Problem } from './types';

type Step = 'safe' | 'unsafe' | 'location' | 'problem' | 'phone';
type Msg = { id: number; from: 'bot' | 'user'; text: string; location?: boolean; pin?: GeoFix };

const STEP_NO: Record<Step, 1 | 2 | 3 | 4> = { safe: 1, unsafe: 1, location: 2, problem: 3, phone: 4 };

const TYPING_MS = 600;
/** How long the location step waits for the nearest postcode before moving on (it fills in late). */
export const PLACE_WAIT_MS = 2500;

const reducedMotion = () =>
  typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

type Props = { onClose(): void; onSubmit(s: ChatSubmission): void; onCallNow(): void };

export function ChatFlow({ onClose, onSubmit, onCallNow }: Props) {
  const [step, setStep] = useState<Step>('safe');
  const [msgs, setMsgs] = useState<Msg[]>([
    { id: 0, from: 'bot', text: "Are you somewhere safe?" },
  ]);
  const [typing, setTyping] = useState(false);
  const idRef = useRef(1);
  const timer = useRef<number | null>(null);
  const answers = useRef<{ location: ChatLocation | null; problem: Problem | null; tyreSize?: string }>({ location: null, problem: null });
  const logRef = useRef<HTMLDivElement>(null);
  const footRef = useRef<HTMLDivElement>(null);
  /** Nearest postcode per pin message id: undefined while looking up, null when none. */
  const [places, setPlaces] = useState<Record<number, Place | null>>({});
  const [livePin, setLivePin] = useState<number | null>(null);
  /** Bumped by Change or unmount so a late lookup never schedules another step. */
  const pinRun = useRef(0);

  useEffect(() => () => {
    pinRun.current++;
    if (timer.current !== null) window.clearTimeout(timer.current);
  }, []);

  // Keep the newest message in view.
  useEffect(() => {
    const el = logRef.current;
    if (el) el.scrollTo({ top: el.scrollHeight, behavior: reducedMotion() ? 'auto' : 'smooth' });
  }, [msgs, typing]);

  // After each step change put focus on the first control so keyboard / screen-reader users keep their place.
  useEffect(() => {
    if (typing) return;
    const first = footRef.current?.querySelector<HTMLElement>('button, a[href], input');
    first?.focus({ preventScroll: true });
  }, [step, typing]);

  const push = useCallback((m: Omit<Msg, 'id'>) => {
    const id = idRef.current++;
    setMsgs((p) => [...p, { ...m, id }]);
    return id;
  }, []);

  /** user bubble -> typing dot (<= 600 ms) -> bot reply -> next step. Instant under reduced motion. */
  const advance = useCallback(
    (user: Omit<Msg, 'id' | 'from'>, bot: string, next: Step) => {
      push({ from: 'user', ...user });
      const done = () => {
        setTyping(false);
        push({ from: 'bot', text: bot });
        setStep(next);
      };
      if (reducedMotion()) return done();
      setTyping(true);
      timer.current = window.setTimeout(done, TYPING_MS);
    },
    [push],
  );

  const onSafe = (safe: boolean) =>
    safe
      ? advance({ text: "Yes, I'm safe" }, "Good. Where's the car?", 'location')
      : advance(
          { text: 'Not safe' },
          "If you're in danger, call 999. Get everyone out on the side away from traffic, stand behind the barrier and keep hazards on. Then call us and stay on the line.",
          'unsafe',
        );

  const onNowSafe = () => advance({ text: "I'm safe now" }, "Good. Where's the car?", 'location');

  const onLocation = (loc: ChatLocation | null, label: string) => {
    answers.current.location = loc;
    advance({ text: label, location: loc?.kind === 'geo' }, 'Got it. What happened to the tyre?', 'problem');
  };

  /** Fix in: show the pin card, wait up to PLACE_WAIT_MS for the postcode, then move on (no extra tap). */
  const onGeo = (fix: GeoFix) => {
    answers.current.location = { kind: 'geo', ...fix };
    const id = push({ from: 'user', text: 'Location shared', location: true, pin: fix });
    setLivePin(id);
    setTyping(true);
    const run = ++pinRun.current;
    const t0 = Date.now();
    const place = fetchPlace(fix.lat, fix.lng).then((p) => {
      setPlaces((m) => ({ ...m, [id]: p }));
      return p;
    });
    let placeTimer: number;
    const wait = new Promise<void>((resolve) => { placeTimer = window.setTimeout(resolve, PLACE_WAIT_MS); });
    void Promise.race([place, wait]).then(() => {
      window.clearTimeout(placeTimer);
      if (run !== pinRun.current) return;
      const left = reducedMotion() ? 0 : Math.max(0, TYPING_MS - (Date.now() - t0));
      timer.current = window.setTimeout(() => {
        if (run !== pinRun.current) return;
        setTyping(false);
        push({ from: 'bot', text: 'Got it. What happened to the tyre?' });
        setStep('problem');
      }, left);
    });
  };

  /** "Change" on the live card: back to the location step; typed text or a new pin replaces it. */
  const onChangeLocation = () => {
    pinRun.current++;
    if (timer.current) window.clearTimeout(timer.current);
    answers.current.location = null;
    setLivePin(null);
    setTyping(false);
    push({ from: 'bot', text: "No problem. Where's the car? Type the road or postcode, or share again." });
    setStep('location');
  };

  const onProblem = (p: Problem, tyreSize?: string) => {
    answers.current.problem = p;
    answers.current.tyreSize = tyreSize;
    const label = tyreSize ? `${problemLabel(p)} · ${formatTyreSize(tyreSize) ?? tyreSize}` : problemLabel(p);
    advance({ text: label }, 'Last thing: your mobile number. The team will ring you back.', 'phone');
  };

  const onPhone = (phoneE164: string, phoneDisplayMasked: string) => {
    onSubmit({
      location: answers.current.location,
      problem: answers.current.problem ?? 'unsure',
      phoneE164,
      phoneDisplayMasked,
      ...(answers.current.tyreSize ? { tyreSize: answers.current.tyreSize } : {}),
    });
  };

  return (
    <>
      <ChatHeader step={STEP_NO[step]} onClose={onClose} />
      <div className="qh-body qh-body--chat" ref={logRef} role="log" aria-live="polite" aria-relevant="additions">
        {msgs.map((m) =>
          m.pin ? (
            <LocationCard
              key={m.id}
              fix={m.pin}
              place={m.id in places ? places[m.id] : undefined}
              live={livePin === m.id}
              onChange={onChangeLocation}
            />
          ) : (
            <p key={m.id} className={`qh-bubble qh-bubble--${m.from}${m.location ? ' qh-bubble--loc' : ''}`}>
              {m.text}
            </p>
          ),
        )}
        {typing && <TypingDot />}
      </div>
      <div className="qh-foot qh-foot--chat" ref={footRef}>
        {!typing && step === 'safe' && <ChatStepSafe onAnswer={onSafe} />}
        {!typing && step === 'unsafe' && <ChatStepUnsafe onNowSafe={onNowSafe} onCallNow={onCallNow} />}
        {!typing && step === 'location' && (
          <ChatStepLocation onLocation={onLocation} onGeo={onGeo} onSkip={() => onLocation(null, "I'll tell them on the call")} />
        )}
        {!typing && step === 'problem' && <ChatStepProblem onPick={onProblem} />}
        {!typing && step === 'phone' && <ChatStepPhone onSubmit={onPhone} />}
      </div>
    </>
  );
}
