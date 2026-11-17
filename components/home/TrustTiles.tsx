import { TickBadgeIcon } from '@/components/cta/icons';
import { claim } from '@/lib/claims';
import { site } from '@/lib/config';
import { areas } from '@/content/areas';

/**
 * Hero stats strip (sits on the dark hero image). A tile renders only when its figure is real:
 * claim tiles are empty unless the owner confirmed them; site.stats / site.rating stay hidden while null.
 */
/** Owner-confirmed facts (2026-11-17): in-house fitters and call team, price agreed before dispatch, own tyre changer/balancer. */
const TICKS = [
  'Our own fitters, not subcontractors',
  'Price agreed before the fitter sets off',
  'Roadside, home or work: we come to you',
  'Fitted and balanced with pro equipment',
] as const;

export function TrustTicks() {
  return (
    <ul className="m-0 mt-4 grid list-none gap-x-6 gap-y-2 p-0 text-[0.9375rem] font-semibold text-white sm:grid-cols-2 md:max-w-3xl">
      {TICKS.map((t) => (
        <li key={t} className="flex items-start gap-2">
          <TickBadgeIcon className="mt-0.5 size-5 shrink-0" />
          <span>{t}</span>
        </li>
      ))}
    </ul>
  );
}

export function TrustTiles() {
  const tiles: Array<{ big: string; small: string }> = [];
  if (site.rating) tiles.push({ big: `${site.rating.value.toFixed(1)}★`, small: `${site.rating.count} Google reviews` });
  if (site.stats.tyresFitted) tiles.push({ big: `${site.stats.tyresFitted.toLocaleString('en-GB')}+`, small: 'tyres fitted' });
  if (site.stats.yearsTrading) tiles.push({ big: `${site.stats.yearsTrading} yrs`, small: 'fitting tyres' });
  const dispatch = claim('dispatchMinutes', 'statTile');
  if (dispatch) tiles.push({ big: dispatch, small: 'fitter on the way' });
  const arrival = claim('londonArrival', 'statTile');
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
