import { STEPS } from './homeData';

export function HowItWorks() {
  return (
    <section aria-labelledby="how-h2" className="mx-auto max-w-6xl px-4 pt-8">
      <h2 id="how-h2" className="m-0 mb-3 text-[1.5rem] md:text-3xl">How it works</h2>
      <ol className="m-0 grid list-none grid-cols-[repeat(auto-fit,minmax(min(100%,9rem),1fr))] gap-2 p-0 md:grid-cols-4 md:gap-4 [&_span]:break-words">
        {STEPS.map((s, i) => (
          <li key={s.title} className="rounded-xl bg-surface p-3 md:p-4">
            <span aria-hidden="true" className="mb-2 flex size-8 items-center justify-center rounded-full bg-brand text-[0.9375rem] font-extrabold text-white">
              {i + 1}
            </span>
            <span className="block text-base font-extrabold leading-tight">
              <span className="sr-only">Step {i + 1}: </span>
              {s.title}
            </span>
            <span className="mt-0.5 block text-[0.8125rem] text-muted">{s.note}</span>
          </li>
        ))}
      </ol>
    </section>
  );
}
