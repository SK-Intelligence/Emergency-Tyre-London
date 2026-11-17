import { TickBadgeIcon } from '@/components/cta/icons';

const RANGES = [
  { name: 'Budget', line: 'Good-value tyres for everyday driving.' },
  { name: 'Mid-range', line: 'Well-known makes with longer tread life.' },
  { name: 'Premium', line: 'Top brands, run-flats and performance sizes.' },
] as const;

export function TyreRange() {
  return (
    <section aria-labelledby="range-h2" className="mx-auto max-w-6xl px-4 pt-10">
      <h2 id="range-h2" className="m-0 text-[1.5rem] md:text-3xl">Tyres for every budget</h2>
      <p className="mb-4 mt-2 max-w-[65ch] text-[1.0625rem] text-muted">
        Tell us the size on the sidewall and we will talk you through the options before anyone sets off.
      </p>
      <ul className="m-0 grid list-none gap-3 p-0 sm:grid-cols-3">
        {RANGES.map((r) => (
          <li key={r.name} className="flex items-start gap-3 rounded-xl bg-surface px-4 py-3">
            <TickBadgeIcon className="mt-1 size-6 shrink-0" />
            <span>
              <span className="block text-lg font-extrabold">{r.name}</span>
              <span className="block text-[0.9375rem] text-muted">{r.line}</span>
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}
