import { exampleSize, loadIndexTable, speedTable } from '@/content/guide';
import { Eyebrow, HeroActions, HeroFrame, HeroTitle, anchorId, type HeroBase } from './parts';

const SIZE_TEXT = `${exampleSize.width}/${exampleSize.aspect} ${exampleSize.construction}${exampleSize.rim} ${exampleSize.load}${exampleSize.speed}`;
const loadKg = loadIndexTable.find(([i]) => String(i) === exampleSize.load)?.[1];
const speedKmh = speedTable.find(([s]) => s === exampleSize.speed)?.[1];

// Tyre geometry: a wheel centred below the frame, so only the top of the sidewall shows as a wide arc.
const CX = 200;
const CY = 400;
/** A point on a circle round the wheel centre, `deg` degrees either side of straight up. */
const at = (r: number, deg: number) => {
  const a = (deg * Math.PI) / 180;
  return `${(CX + r * Math.sin(a)).toFixed(1)} ${(CY - r * Math.cos(a)).toFixed(1)}`;
};
const arc = (r: number, deg: number) => `M ${at(r, -deg)} A ${r} ${r} 0 0 1 ${at(r, deg)}`;

/** The sidewall itself: inline SVG (no image request), the size moulded round the arc like the real thing. */
function SidewallSvg({ titleId, descId }: { titleId: string; descId: string }) {
  return (
    <svg viewBox="0 0 400 200" role="img" aria-labelledby={`${titleId} ${descId}`} className="block h-auto w-full">
      <title id={titleId}>{`Tyre sidewall marked ${SIZE_TEXT}`}</title>
      <desc id={descId}>{`A close-up of the top of a car tyre. The size ${SIZE_TEXT} is moulded into the rubber of the sidewall, above the silver wheel rim.`}</desc>
      <defs>
        <radialGradient id="gh-rubber" cx={CX} cy={CY} r="380" gradientUnits="userSpaceOnUse">
          <stop offset="0.68" stopColor="#1a1a1a" />
          <stop offset="0.82" stopColor="#2b2b2b" />
          <stop offset="0.95" stopColor="#1f1f1f" />
        </radialGradient>
        <linearGradient id="gh-rim" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#d9dde2" />
          <stop offset="1" stopColor="#7c838c" />
        </linearGradient>
        <path id="gh-size-arc" d={arc(300, 34)} />
        <path id="gh-small-arc" d={arc(338, 30)} />
      </defs>
      {/* Tread blocks, sidewall, then the rim and its lip. */}
      <circle cx={CX} cy={CY} r="371" fill="none" stroke="#0c0c0c" strokeWidth="22" strokeDasharray="15 7" />
      <circle cx={CX} cy={CY} r="360" fill="url(#gh-rubber)" />
      <circle cx={CX} cy={CY} r="262" fill="#0f0f0f" />
      <circle cx={CX} cy={CY} r="254" fill="url(#gh-rim)" />
      <circle cx={CX} cy={CY} r="236" fill="none" stroke="#5f666e" strokeWidth="2" />
      {/* Moulded lettering: a dark copy offset below reads as relief on the rubber. */}
      <g fontFamily="inherit" fontWeight="800" textAnchor="middle">
        <text fontSize="35" letterSpacing="1.5" fill="#000" fillOpacity="0.7" transform="translate(0 1.6)">
          <textPath href="#gh-size-arc" startOffset="50%">{SIZE_TEXT}</textPath>
        </text>
        <text fontSize="35" letterSpacing="1.5" fill="#ededed">
          <textPath href="#gh-size-arc" startOffset="50%">{SIZE_TEXT}</textPath>
        </text>
        <text fontSize="10" letterSpacing="3" fill="#6f6f6f">
          <textPath href="#gh-small-arc" startOffset="50%">RADIAL · TUBELESS</textPath>
        </text>
      </g>
    </svg>
  );
}

/**
 * Tyre-size guide: reference-led. The first screen is the sidewall itself with the example size moulded in,
 * and under it a decoder: each part of the size is a tile that jumps to the section explaining it. No photo,
 * no stat tiles, no price pill: the page teaches, it does not sell.
 */
export function GuideHero({ base, sectionHeadings }: { base: HeroBase; sectionHeadings: { size: string; load: string; speed: string } }) {
  const parts = [
    { token: exampleSize.width, label: 'Width', note: 'mm', href: sectionHeadings.size },
    { token: exampleSize.aspect, label: 'Aspect', note: '% of width', href: sectionHeadings.size },
    { token: exampleSize.construction, label: 'Radial', note: 'construction', href: sectionHeadings.size },
    { token: exampleSize.rim, label: 'Rim', note: 'inches', href: sectionHeadings.size },
    { token: exampleSize.load, label: 'Load', note: loadKg ? `${loadKg} kg` : 'index', href: sectionHeadings.load, key: true },
    { token: exampleSize.speed, label: 'Speed', note: speedKmh ? `${speedKmh} km/h` : 'symbol', href: sectionHeadings.speed, key: true },
  ];
  return (
    <HeroFrame base={base} price={false}>
      <div className="xl:grid xl:grid-cols-[minmax(0,1fr)_minmax(0,30rem)] xl:gap-12">
        <div>
          <HeroTitle base={base} size="md" eyebrow={<Eyebrow>Guide · read your sidewall</Eyebrow>} />
        </div>
        <figure className="m-0 mt-5 overflow-hidden rounded-2xl border border-white/15 bg-black/40 md:max-w-xl xl:row-span-2 xl:mt-0 xl:max-w-none xl:self-start">
          <SidewallSvg titleId="guide-svg-title" descId="guide-svg-desc" />
          <figcaption className="border-t border-white/10 p-3 md:p-4">
            <p className="m-0 mb-2 text-[0.75rem] font-extrabold uppercase tracking-[0.12em] text-white/70">Tap a part to jump to it</p>
            <ol className="m-0 grid list-none grid-cols-3 gap-2 p-0 sm:grid-cols-6 xl:grid-cols-3">
              {parts.map((p) => (
                <li key={p.label}>
                  <a
                    href={`#${anchorId(p.href)}`}
                    className={`flex min-h-12 flex-col rounded-lg border-t-2 bg-white/[0.06] px-2 pb-1.5 pt-1 text-white no-underline hover:bg-white/[0.12] ${p.key ? 'border-hazard' : 'border-brand'}`}
                  >
                    <span className={`text-[1.5rem] font-extrabold leading-tight [font-variant-numeric:tabular-nums] ${p.key ? 'text-hazard' : 'text-white'}`}>{p.token}</span>
                    <span className="text-[0.8125rem] font-bold leading-tight">{p.label}</span>
                    <span className="text-[0.75rem] leading-tight text-white/70">{p.note}</span>
                  </a>
                </li>
              ))}
            </ol>
          </figcaption>
        </figure>
        <div className="xl:col-start-1 [&_.phone-line-number]:whitespace-nowrap">
          <HeroActions source={base.source} pill={false} />
        </div>
      </div>
    </HeroFrame>
  );
}
