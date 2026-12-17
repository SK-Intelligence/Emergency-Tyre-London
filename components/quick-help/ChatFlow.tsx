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
import type { ChatLocation, ChatSubmission, Problem } from './types';

type Step = 'safe' | 'unsafe' | 'location' | 'problem' | 'phone';
type Msg = { id: number; from: 'bot' | 'user'; text: string; location?: boolean };

const STEP_NO: Record<Step, 1 | 2 | 3 | 4> = { safe: 1, unsafe: 1, location: 2, problem: 3, phone: 4 };

const TYPING_MS = 600;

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

  useEffect(() => () => void (timer.current && window.clearTimeout(timer.current)), []);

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

  const push = useCallback((m: Omit<Msg, 'id'>) => setMsgs((p) => [...p, { ...m, id: idRef.current++ }]), []);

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
        {msgs.map((m) => (
          <p key={m.id} className={`qh-bubble qh-bubble--${m.from}${m.location ? ' qh-bubble--loc' : ''}`}>
            {m.text}
          </p>
        ))}
        {typing && <TypingDot />}
      </div>
      <div className="qh-foot qh-foot--chat" ref={footRef}>
        {!typing && step === 'safe' && <ChatStepSafe onAnswer={onSafe} />}
        {!typing && step === 'unsafe' && <ChatStepUnsafe onNowSafe={onNowSafe} onCallNow={onCallNow} />}
        {!typing && step === 'location' && (
          <ChatStepLocation onLocation={onLocation} onSkip={() => onLocation(null, "I'll tell them on the call")} />
        )}
        {!typing && step === 'problem' && <ChatStepProblem onPick={onProblem} />}
        {!typing && step === 'phone' && <ChatStepPhone onSubmit={onPhone} />}
      </div>
    </>
  );
}
