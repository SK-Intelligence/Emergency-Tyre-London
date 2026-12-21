import { TickBadgeIcon } from '@/components/cta/icons';
import { claim } from '@/lib/claims';
import { site } from '@/lib/config';
import { areas } from '@/content/areas';

/**
 * Hero stats strip (sits on the dark hero image). A tile renders only when its figure is real:
 * claim tiles are empty unless the owner confirmed them; site.stats stay hidden while null.
 */
/** Owner-confirmed facts (2026-11-17): in-house fitters, price agreed before dispatch, plus site.trust flags. */
function tickItems(roadside: boolean): string[] {
  const t = site.trust;
  return [
    'Our own fitters',
    t.noHiddenFees ? 'No hidden fees: price agreed before we set off' : 'Price agreed before the fitter sets off',
    ...(t.fullyInsured ? ['Fully insured'] : []),
    ...(t.workmanshipGuarantee ? ['Workmanship guarantee on every fitting'] : []),
    ...(roadside ? ['Roadside, home or work: we come to you'] : []),
    'Fitted and balanced with pro equipment',
  ];
}

/** `roadside={false}` on pages whose offering is confirmed without roadside cover (van, booked, HGV). */
export function TrustTicks({ roadside = true }: { roadside?: boolean } = {}) {
  return (
    <ul className="m-0 mt-4 grid list-none gap-x-6 gap-y-2 p-0 text-[0.9375rem] font-semibold text-white sm:grid-cols-2 md:max-w-3xl">
      {tickItems(roadside).map((t) => (
        <li key={t} className="flex items-start gap-2">
          <TickBadgeIcon className="mt-0.5 size-5 shrink-0" />
          <span>{t}</span>
        </li>
      ))}
    </ul>
  );
}

/** "Tyres from £X" pill shown by the call buttons; hidden while tyresFromGbp is null. */
export function PriceFromPill() {
  const from = site.trust.tyresFromGbp;
  if (!from) return null;
  return (
    <p className="m-0 mb-3 inline-flex items-center gap-2 rounded-full bg-white px-3 py-1.5 text-[0.9375rem] font-extrabold text-ink">
      <TickBadgeIcon className="size-5 shrink-0" />
      Tyres from £{from}
      {site.trust.noHiddenFees ? <span className="font-semibold text-muted">· no hidden fees</span> : null}
    </p>
  );
}

/**
 * One-line "Tyres from £X · price agreed first" strip (no 24/7 wording: booked, van and HGV pages use it too) for the top of a page, so the price is on the first screen
 * even where the call buttons sit lower. Hidden while tyresFromGbp is null. `tone="dark"` for light backgrounds.
 */
export function PriceStrip({ className = '', tone = 'light' }: { className?: string; tone?: 'light' | 'dark' }) {
  const from = site.trust.tyresFromGbp;
  if (!from) return null;
  const look = tone === 'light' ? 'bg-white text-ink' : 'bg-ink text-white';
  return (
    <p className={`m-0 inline-flex max-w-full items-center gap-2 rounded-full px-3 py-1.5 text-[0.875rem] font-extrabold leading-tight ${look} ${className}`}>
      <TickBadgeIcon className="size-5 shrink-0" />
      <span>
        Tyres from £{from} <span className="font-semibold">· price agreed first</span>
      </span>
    </p>
  );
}

/** Accepted payment methods as text pills (no third-party logo files). */
export function PaymentRow() {
  const methods = site.trust.payments;
  if (!methods.length) return null;
  return (
    <div className="mt-4 flex flex-wrap items-center gap-2 text-[0.8125rem] text-white/85">
      <span className="font-semibold">We accept</span>
      {methods.map((m) => (
        <span key={m} className="rounded-md border border-white/25 bg-black/40 px-2 py-1 font-bold text-white">
          {m}
        </span>
      ))}
    </div>
  );
}

/**
 * `londonArrival`: show the London arrival tile. Off unless a page opts in (home, Greater London area pages):
 * M25, motorway, outside-London and general pages must never show London arrival wording.
 */
export function TrustTiles({ londonArrival = false }: { londonArrival?: boolean } = {}) {
  const tiles: Array<{ big: string; small: string }> = [];
  // The Google rating has its own RatingBadge (components/home/RatingBadge.tsx); not repeated as a tile.
  if (site.stats.tyresFitted) tiles.push({ big: `${site.stats.tyresFitted.toLocaleString('en-GB')}+`, small: 'tyres fitted' });
  if (site.stats.yearsTrading) tiles.push({ big: `${site.stats.yearsTrading} yrs`, small: 'fitting tyres' });
  const dispatch = claim('dispatchMinutes', 'statTile');
  if (dispatch) tiles.push({ big: dispatch, small: 'fitter on the way' });
  const arrival = londonArrival ? claim('londonArrival', 'statTile') : '';
  if (arrival) tiles.push({ big: arrival, small: 'max wait in London' });
  tiles.push({ big: '24/7', small: claim('bankHolidays', 'tile') });
  tiles.push({ big: `${areas.length}+`, small: 'areas + the M25' });
  return (
    <ul className="m-0 mt-6 grid list-none grid-cols-2 gap-2 p-0 sm:grid-cols-3 md:mt-8 md:max-w-3xl md:grid-cols-4">
      {tiles.slice(0, 4).map((t) => (
        <li key={t.small} className="rounded-xl border border-white/15 bg-black/45 px-3 py-3 text-center md:text-left">
          <span className="flex items-center justify-center gap-1.5 text-[1.375rem] font-extrabold leading-tight text-white md:justify-start md:text-[1.75rem]">
            <TickBadgeIcon className="size-5 shrink-0 md:size-6" />
            {t.big}
          </span>
          <span className="block text-[0.8125rem] leading-tight text-white/80">{t.small}</span>
        </li>
      ))}
    </ul>
  );
}
