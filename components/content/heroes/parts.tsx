import Image, { getImageProps } from 'next/image';
import { preload } from 'react-dom';
import { TEAM_NOTE } from '@/components/cta/copy';
import { OUTLINE_BUTTON } from '@/components/cta/styles';
import { CallNowButton } from '@/components/cta/CallNowButton';
import { PhoneLine } from '@/components/cta/PhoneLine';
import { WhatsAppButton } from '@/components/cta/WhatsAppButton';
import { TickBadgeIcon } from '@/components/cta/icons';
import { PriceStrip } from '@/components/home/TrustTiles';
import { QuickHelpLauncher } from '@/components/quick-help/QuickHelpLauncher';
import { linkPhones } from '../linkPhones';

/** Class hooks shared with the home hero: white phone line and links; `.dark-band` gives a white focus ring (globals.css). */
export const DARK_BAND =
  'dark-band text-white [&_.phone-line]:text-white/85 [&_.phone-line_a]:text-white [&_p_a:not(.call-now):not(.cant-talk)]:text-white';

/** What ContentPage hands every page-type hero: the page's own H1, the hero lede (first part of the intro), its path and the dark breadcrumbs. */
export type HeroBase = { h1: string; lede: string; source: string; breadcrumbs: React.ReactNode };

/** Stable in-page anchor for a heading ("Your tyre" -> "your-tyre"), used by the hero jump links. */
export function anchorId(text: string): string {
  return text
    .toLowerCase()
    .replace(/[’']/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

type Texture = 'plain' | 'hazard' | 'map';

const TEXTURE: Record<Texture, string> = {
  plain: '',
  // A faint street-grid: area pages read as "a map of where we work" without an image request.
  map: 'bg-[linear-gradient(rgb(255_255_255/0.045)_1px,transparent_1px),linear-gradient(90deg,rgb(255_255_255/0.045)_1px,transparent_1px)] bg-[size:28px_28px]',
  hazard: '',
};

/**
 * Dark band every inner hero sits in (the brand's #111 + white type). Each page type composes its own
 * layout inside it; `texture` adds the amber hazard stripe (motorway / safety) or the area map grid.
 */
export function HeroFrame({
  base,
  texture = 'plain',
  price = true,
  children,
}: {
  base: HeroBase;
  texture?: Texture;
  /** Show the "Tyres from £X" strip at the top of the band. Off on pages where the figure does not apply or is the hero. */
  price?: boolean;
  children: React.ReactNode;
}) {
  return (
    <section data-cta="hero" aria-labelledby="page-h1" className={`relative isolate overflow-hidden bg-[#111] ${TEXTURE[texture]} ${DARK_BAND}`}>
      {texture === 'hazard' ? (
        <div aria-hidden="true" className="h-2 bg-[repeating-linear-gradient(135deg,var(--color-hazard)_0_14px,#111_14px_28px)]" />
      ) : null}
      {base.breadcrumbs}
      <div className="mx-auto max-w-6xl px-4 pb-8 pt-2 md:pb-14 md:pt-6">
        {price ? <PriceStrip className="mb-3" /> : null}
        {children}
      </div>
    </section>
  );
}

/** Small label above the H1 naming the page type. Purely presentational text. */
export function Eyebrow({ children, tone = 'red', icon }: { children: React.ReactNode; tone?: 'red' | 'hazard'; icon?: React.ReactNode }) {
  return (
    <p className={`m-0 mb-3 flex items-center gap-2 text-[0.8125rem] font-extrabold uppercase tracking-[0.12em] ${tone === 'hazard' ? 'text-hazard' : 'text-white/75'}`}>
      {icon ?? <span aria-hidden="true" className="inline-block h-4 w-1 rounded-full bg-brand" />}
      {children}
    </p>
  );
}

/** H1 + lede. The lede stays the mobile LCP element on every page type, so nothing above the fold may out-size it. */
export function HeroTitle({ base, size = 'lg', eyebrow }: { base: HeroBase; size?: 'lg' | 'md'; eyebrow?: React.ReactNode }) {
  const h1Size = size === 'lg' ? 'text-[2.125rem] md:text-5xl lg:text-[3.5rem]' : 'text-[1.875rem] md:text-[2.75rem]';
  return (
    <>
      {eyebrow}
      <h1 id="page-h1" className={`m-0 break-words leading-[1.08] tracking-tight text-white ${h1Size}`}>{base.h1}</h1>
      <p className="mb-0 mt-3 max-w-[60ch] text-[1.0625rem] text-white/90 md:text-xl">{linkPhones(base.lede)}</p>
    </>
  );
}

/** Call now, the number, the team-message button and WhatsApp: the same calls to action as the home hero, trimmed per page type. */
export function HeroActions({
  source,
  pill = true,
  whatsapp = true,
  note = true,
  className = 'mt-5',
}: {
  source: string;
  pill?: boolean;
  whatsapp?: boolean;
  note?: boolean;
  className?: string;
}) {
  return (
    <div className={className}>
      <div className="flex flex-col gap-3 md:flex-row md:items-center md:gap-8">
        <CallNowButton className="md:shrink-0" price={pill} />
        <PhoneLine className="hidden md:block" />
      </div>
      <div className="mt-3">
        <QuickHelpLauncher source={source} variant="outline" className={OUTLINE_BUTTON} />
        {whatsapp ? <WhatsAppButton variant="link" className="mt-3" /> : null}
        {note ? (
          <p className="mb-0 mt-2 text-[0.9375rem] text-white/85">{TEAM_NOTE}</p>
        ) : null}
      </div>
    </div>
  );
}

/** Pill-shaped tag on the dark band. With `href` it is a jump/nav link (44px tall target). */
export function Chip({ children, href, tone = 'plain' }: { children: React.ReactNode; href?: string; tone?: 'plain' | 'hazard' }) {
  const look =
    tone === 'hazard'
      ? 'border-hazard/70 bg-hazard/10 text-white'
      : 'border-white/20 bg-white/[0.07] text-white';
  const cls = `inline-flex items-center gap-1.5 rounded-full border px-3 text-[0.875rem] font-bold leading-tight ${look}`;
  return href ? (
    <a href={href} className={`${cls} min-h-11 py-1.5 no-underline decoration-white/50 hover:underline`}>
      {children}
    </a>
  ) : (
    <span className={`${cls} min-h-9 py-1.5`}>{children}</span>
  );
}

/** Tick list on the dark band (green badge = the brand tick). */
export function TickList({ items, className = '' }: { items: ReadonlyArray<React.ReactNode>; className?: string }) {
  return (
    <ul className={`m-0 grid list-none gap-2 p-0 text-[0.9375rem] font-semibold ${className}`}>
      {items.map((it, i) => (
        <li key={i} className="flex items-start gap-2">
          <TickBadgeIcon className="mt-0.5 size-5 shrink-0" />
          <span>{it}</span>
        </li>
      ))}
    </ul>
  );
}

/**
 * Owner photo as a rounded card. Kept small on phones (`className` sets the box) so the hero text stays the
 * mobile LCP element; next/image serves a size-matched variant via `sizes`. Lazy by default.
 * - `loading="eager"`: only for a photo that is visible in the first screen at every width. An eager image inside a
 *   `display:none` box is still downloaded, so never set it on a `hidden md:block` photo.
 * - `preloadMedia`: for a desktop-only photo that is the desktop LCP element. Adds a high-priority image preload
 *   limited to that media query, with the same srcset/sizes as the img, so desktop fetches it early and phones
 *   never fetch it. Never use next/image `priority` here: its preload has no media query.
 */
export function PhotoCard({
  src,
  width,
  height,
  alt,
  sizes,
  className = '',
  loading,
  preloadMedia,
}: {
  src: string;
  width: number;
  height: number;
  alt: string;
  sizes: string;
  className?: string;
  loading?: 'eager' | 'lazy';
  preloadMedia?: string;
}) {
  if (preloadMedia) {
    const { props } = getImageProps({ src, width, height, alt, sizes });
    preload(props.src, { as: 'image', imageSrcSet: props.srcSet, imageSizes: props.sizes, fetchPriority: 'high', media: preloadMedia });
  }
  const img = (
    <Image
      src={src}
      width={width}
      height={height}
      alt={alt}
      sizes={sizes}
      loading={loading}
      className="block h-full w-full rounded-xl object-cover ring-1 ring-white/15"
    />
  );
  // min-h-0 + overflow-hidden: inside a flex column the aspect box would otherwise grow to the photo's own ratio.
  return <div className={`min-h-0 overflow-hidden rounded-xl ${className}`}>{img}</div>;
}

export function PinIcon({ className = 'size-5' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false" className={className}>
      <path fill="currentColor" d="M12 2a7 7 0 0 0-7 7c0 5.2 6.2 12.1 6.5 12.4a.7.7 0 0 0 1 0C12.8 21.1 19 14.2 19 9a7 7 0 0 0-7-7Zm0 9.6A2.6 2.6 0 1 1 12 6.4a2.6 2.6 0 0 1 0 5.2Z" />
    </svg>
  );
}

export function WarningIcon({ className = 'size-5' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false" className={className}>
      <path fill="currentColor" d="M10.3 3.2a2 2 0 0 1 3.4 0l8.6 15a2 2 0 0 1-1.7 3H3.4a2 2 0 0 1-1.7-3l8.6-15Z" />
      <path fill="#111" d="M11 9h2v6h-2zm0 7.5h2v2h-2z" />
    </svg>
  );
}
