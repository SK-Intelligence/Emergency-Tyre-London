// The 3-step tyre-size finder, shared by /find-my-tyre-size (first section, on the dark band) and the
// chat's "Where do I find it?" disclosure (compact, on white). No hooks and no client APIs, so it renders
// on the server for the page and inside the quick-help island without adding a dependency.
import { site } from '@/lib/config';

/** /tyre-size-guide. A literal, not lib/routes: that module pulls every page's content into the chat island. */
export const GUIDE_PATH = '/tyre-size-guide';

export const SIZE_EXAMPLE = { car: '205/55 R16', van: '215/65 R16C' } as const;

/** Pre-filled WhatsApp text for step 3. Only a prompt: the customer attaches the photo themselves. */
export const PHOTO_MESSAGE = "Here's my tyre wall:";

export const photoWhatsAppHref = (): string | null =>
  site.whatsappWaMe ? `https://wa.me/${site.whatsappWaMe}?text=${encodeURIComponent(PHOTO_MESSAGE)}` : null;

type Variant = 'page' | 'compact';

const SIZE_PARTS = [
  { token: '205', label: 'Width', note: 'mm' },
  { token: '55', label: 'Profile', note: '% of width' },
  { token: 'R16', label: 'Rim', note: 'inches' },
] as const;

/**
 * Owner photo 12 (a real sidewall, Nissan alloy), cropped to the band near the rim where the size is moulded.
 * The lettering is worn and too soft to read at this size, so the photo shows *where* to look and the amber
 * spotlight marks the row; the example size is printed beside it rather than claimed from the photo.
 * Pre-encoded AVIF + WebP (the image optimiser is WebP-only, next.config.ts), so it also costs the island no JS.
 */
export function SidewallPhoto({ eager = false, className = '' }: { eager?: boolean; className?: string }) {
  return (
    <figure className={`relative m-0 overflow-hidden rounded-xl bg-[#2a2522] ${className}`}>
      <picture>
        <source type="image/avif" srcSet="/images/tyre-size/sidewall-size-row.avif" />
        <img
          src="/images/tyre-size/sidewall-size-row.webp"
          width={480}
          height={300}
          alt="A real car tyre photographed by our team: the size is the row of moulded letters on the sidewall, just above the wheel rim, highlighted in amber"
          loading={eager ? 'eager' : 'lazy'}
          fetchPriority={eager ? 'high' : undefined}
          decoding="async"
          className="block aspect-[8/5] h-auto w-full object-cover"
        />
      </picture>
      {/* Spotlight: the box-shadow dims the rest of the photo so the size row reads first. */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute left-[27%] top-[40%] h-[15%] w-[49%] -rotate-1 rounded-lg border-[3px] border-hazard shadow-[0_0_0_9999px_rgb(0_0_0/0.5)]"
      />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute left-[27%] top-[40%] -translate-y-[calc(100%+6px)] rounded-md bg-hazard px-2 py-0.5 text-[0.8125rem] font-extrabold leading-tight text-ink"
      >
        Size is here
      </span>
    </figure>
  );
}

function StepNumber({ n, variant }: { n: 1 | 2 | 3; variant: Variant }) {
  const look = variant === 'page' ? 'bg-hazard text-ink' : 'bg-ink text-white';
  return (
    <span
      aria-hidden="true"
      className={`grid size-9 shrink-0 place-items-center rounded-full text-[1.0625rem] font-extrabold [font-variant-numeric:tabular-nums] ${look}`}
    >
      {n}
    </span>
  );
}

/** The size as it's printed, in a moulded-rubber chip. */
function SizeChip({ children, variant }: { children: React.ReactNode; variant: Variant }) {
  const look = variant === 'page' ? 'bg-[#111] text-white ring-hazard' : 'bg-[#1b1b1b] text-white ring-hazard';
  return (
    <b className={`inline-block whitespace-nowrap rounded-md px-1.5 py-0.5 text-[1rem] font-extrabold leading-tight tracking-wide ring-2 [font-variant-numeric:tabular-nums] ${look}`}>
      {children}
    </b>
  );
}

export function TyreSizeSteps({
  variant = 'page',
  headingLevel = 2,
  eagerPhoto = false,
}: {
  variant?: Variant;
  /** h2 on the page (the steps are its first section), h3 inside the chat disclosure. */
  headingLevel?: 2 | 3;
  /** Page only: the photo is in the first screen, so it loads eagerly at high priority. */
  eagerPhoto?: boolean;
}) {
  const page = variant === 'page';
  const H = headingLevel === 2 ? 'h2' : 'h3';
  const wa = photoWhatsAppHref();
  // Inside the chat a link must not navigate the customer out of their half-finished request.
  const away = page ? {} : { target: '_blank', rel: 'noopener' };

  const card = page
    ? 'rounded-2xl bg-white p-4 text-ink md:p-5'
    : 'rounded-xl border border-line bg-white p-3';
  const heading = page ? 'm-0 text-[1.25rem] leading-tight md:text-[1.375rem]' : 'm-0 text-[1rem] leading-tight';
  const body = page ? 'm-0 mt-2 text-[1rem] leading-relaxed' : 'm-0 mt-1.5 text-[0.9375rem] leading-snug';

  return (
    <div data-tyre-size-steps={variant}>
      <ol className={`m-0 grid list-none p-0 ${page ? 'gap-3 md:grid-cols-3 md:gap-4' : 'gap-2'}`}>
        <li className={card}>
          <div className="flex items-center gap-3">
            <StepNumber n={1} variant={variant} />
            <H className={heading}>On the side of the tyre</H>
          </div>
          <p className={body}>Look at the tyre wall, just above the wheel rim, for a row of numbers like these. Vans end with a C.</p>
          <p className={`m-0 flex flex-wrap items-center gap-x-4 gap-y-2 ${page ? 'mt-3' : 'mt-2'}`}>
            <span className="inline-flex items-center gap-2 text-[0.875rem] font-bold text-muted">
              Car <SizeChip variant={variant}>{SIZE_EXAMPLE.car}</SizeChip>
            </span>
            <span className="inline-flex items-center gap-2 text-[0.875rem] font-bold text-muted">
              Van <SizeChip variant={variant}>{SIZE_EXAMPLE.van}</SizeChip>
            </span>
          </p>
          <SidewallPhoto eager={eagerPhoto} className={page ? 'mt-3' : 'mt-2'} />
          {page ? (
            <dl className="m-0 mt-3 grid grid-cols-3 gap-2" aria-label={`What ${SIZE_EXAMPLE.car} means`}>
              {SIZE_PARTS.map((p) => (
                <div key={p.label} className="rounded-lg border-t-2 border-hazard bg-surface px-2 pb-1.5 pt-1">
                  <dt className="text-[0.8125rem] font-bold leading-tight text-muted">{p.label}</dt>
                  <dd className="m-0">
                    <span className="block text-[1.375rem] font-extrabold leading-tight [font-variant-numeric:tabular-nums]">{p.token}</span>
                    <span className="block text-[0.75rem] leading-tight text-muted">{p.note}</span>
                  </dd>
                </div>
              ))}
            </dl>
          ) : null}
        </li>

        <li className={card}>
          <div className="flex items-center gap-3">
            <StepNumber n={2} variant={variant} />
            <H className={heading}>Can&apos;t read it? Driver&apos;s door frame or the handbook</H>
          </div>
          <p className={body}>
            Open the driver&apos;s door: a sticker on the frame lists the tyre size next to the pressures. On some cars it&apos;s inside the fuel
            flap. The handbook has it too.
          </p>
          {/* eslint-disable-next-line @next/next/no-img-element -- static SVG drawing, no optimiser needed */}
          <img
            src="/images/tyre-size/door-sticker.svg"
            width={480}
            height={300}
            alt="Drawing of the tyre sticker in a driver's door frame, with the size row 205/55 R16 91V highlighted. The pressures are only an example."
            loading="lazy"
            decoding="async"
            className={`block aspect-[8/5] h-auto w-full rounded-xl ${page ? 'mt-3' : 'mt-2'}`}
          />
        </li>

        <li className={card}>
          <div className="flex items-center gap-3">
            <StepNumber n={3} variant={variant} />
            <H className={heading}>Still stuck? Send us a photo</H>
          </div>
          <p className={body}>
            {wa
              ? 'Take a photo of the tyre wall and WhatsApp it to the team. We’ll read the size for you.'
              : 'Give us a call. We’ll help you find the size, or bring the right tyre once we know the car.'}
          </p>
          <div className={`grid gap-2 ${page ? 'mt-4' : 'mt-2'}`}>
            {wa ? (
              <a
                href={wa}
                target="_blank"
                rel="noopener noreferrer"
                className={`flex items-center justify-center gap-2 rounded-xl bg-[#146c38] px-4 font-extrabold text-white no-underline active:bg-[#0f5a2e] ${page ? 'min-h-14 text-[1.0625rem]' : 'min-h-12 text-[1rem]'}`}
              >
                <CameraIcon />
                WhatsApp a photo
              </a>
            ) : null}
            <a
              href={`tel:${site.phone.e164}`}
              className={`flex items-center justify-center gap-2 rounded-xl border-2 border-ink bg-white px-4 font-extrabold text-ink no-underline active:bg-surface ${page ? 'min-h-14 text-[1.0625rem]' : 'min-h-12 text-[1rem]'}`}
            >
              Just call, we&apos;ll sort it
              <span className="sr-only"> on {site.phone.display}</span>
            </a>
          </div>
        </li>
      </ol>
      <p className={`m-0 ${page ? 'mt-4' : 'mt-2'}`}>
        <a
          href={GUIDE_PATH}
          {...away}
          className={`inline-flex min-h-11 items-center gap-1 font-extrabold underline underline-offset-4 ${page ? 'text-white' : 'text-ink'}`}
        >
          Full guide to tyre sizes <span aria-hidden="true">›</span>
        </a>
      </p>
    </div>
  );
}

function CameraIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false" className="size-5 shrink-0">
      <path
        fill="currentColor"
        d="M9 3.5a1 1 0 0 0-.85.47L7.1 5.5H4.5A2.5 2.5 0 0 0 2 8v10a2.5 2.5 0 0 0 2.5 2.5h15A2.5 2.5 0 0 0 22 18V8a2.5 2.5 0 0 0-2.5-2.5h-2.6l-1.05-1.53A1 1 0 0 0 15 3.5H9Zm3 5a4.5 4.5 0 1 1 0 9 4.5 4.5 0 0 1 0-9Zm0 2a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5Z"
      />
    </svg>
  );
}
