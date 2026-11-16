import { claim } from '@/lib/claims';
import { site } from '@/lib/config';

/** Only tiles whose data exists render. Rating is hidden while site.rating is null. */
export function TrustTiles() {
  const tiles: Array<{ big: string; small: string }> = [];
  if (site.rating) tiles.push({ big: `${site.rating.value.toFixed(1)}★`, small: 'Google rating' });
  tiles.push({ big: '24/7', small: claim('bankHolidays', 'tile') });
  tiles.push({ big: 'All', small: 'London + M25' });
  return (
    <ul className="m-0 mt-5 flex list-none gap-2 p-0 md:max-w-xl">
      {tiles.map((t) => (
        <li key={t.small} className="flex-1 rounded-xl bg-surface px-2 py-3 text-center">
          <span className="block text-[1.125rem] font-extrabold leading-tight">{t.big}</span>
          <span className="block text-[0.75rem] leading-tight text-muted">{t.small}</span>
        </li>
      ))}
    </ul>
  );
}
