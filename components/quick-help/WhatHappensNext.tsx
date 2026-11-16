import { dispatchStepShort } from '@/lib/claims';

const hhmm = (ms: number) =>
  new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit', hour12: false, timeZone: 'Europe/London' }).format(ms);

type Props = {
  /** Server deadline (ms) or null: no time is promised when null or in email-only mode. */
  deadline: number | null;
};

export function WhatHappensNext({ deadline }: Props) {
  const steps: ReadonlyArray<{ t: React.ReactNode; d: string }> = [
    {
      t: deadline === null ? 'A dispatcher will ring you back' : `A dispatcher rings you by ${hhmm(deadline)}`,
      d: 'Confirm tyre size and price',
    },
    { t: `Fitter dispatched · ${dispatchStepShort()}`, d: 'Nearest fitter, right tyre on board' },
    { t: 'Live ETA by text', d: 'Name, van and arrival time' },
    { t: 'Tyre fitted at the roadside', d: "You're back on the road" },
  ];
  return (
    <section className="qh-next" aria-labelledby="qh-next-h">
      <h3 id="qh-next-h">What happens next</h3>
      <ol>
        {steps.map((s, i) => (
          <li key={i}>
            <span className="qh-next__n" aria-hidden="true">
              {i + 1}
            </span>
            <span>
              <strong>{s.t}</strong>
              <span className="qh-next__d">{s.d}</span>
            </span>
          </li>
        ))}
      </ol>
    </section>
  );
}
