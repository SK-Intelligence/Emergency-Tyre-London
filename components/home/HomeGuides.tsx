import { homeSections } from '@/content/pages';
import { servicePath } from '@/lib/routes';

export function HomeGuides() {
  return (
    <div className="mx-auto grid max-w-6xl gap-6 px-4 pt-8 md:grid-cols-2">
      {(['pricing', 'motorway', 'repairs'] as const).map((key) => {
        const section = homeSections[key];
        return (
          <section key={key} aria-labelledby={`${key}-h2`} className={key === 'repairs' ? 'md:col-span-2' : ''}>
            <h2 id={`${key}-h2`} className="m-0 mb-3 text-[1.5rem] md:text-3xl">{section.heading}</h2>
            {section.body.split(/\n{2,}/).map((body) => <p key={body} className="mb-3 mt-0 max-w-[65ch] text-[1.0625rem] leading-relaxed">{body}</p>)}
            <a href={section.href} className="inline-flex min-h-12 items-center font-extrabold text-ink underline underline-offset-4">{section.label}</a>
            {key === 'motorway' ? (
              <p className="m-0">
                <a href={servicePath('m4-emergency-tyre-fitting')} className="inline-flex min-h-12 items-center font-extrabold text-ink underline underline-offset-4">
                  M4 emergency tyre fitting near Heathrow and Slough
                </a>
              </p>
            ) : null}
          </section>
        );
      })}
    </div>
  );
}
