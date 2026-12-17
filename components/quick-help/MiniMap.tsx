'use client';
// Static OSM preview: a few 256 px tiles at zoom 16 placed by Web Mercator maths, pin in the centre.
// Lazy chunk (loaded only after a fix). Budget: <= 4 kB gzip, checked by scripts/check-js-budget.ts
// via the class marker below. Must not import anything from the quick-help island.
import { useState } from 'react';

const Z = 16;
const T = 256;
/** Half the area we draw tiles for: the card is at most ~360 px wide and 148 px tall. */
const HALF_W = 200;
const HALF_H = 80;

type Props = { lat: number; lng: number; accuracy?: number };

/** Global pixel position at zoom Z. */
export function project(lat: number, lng: number) {
  const n = T * 2 ** Z;
  const s = Math.sin((lat * Math.PI) / 180);
  return { x: ((lng + 180) / 360) * n, y: (0.5 - Math.log((1 + s) / (1 - s)) / (4 * Math.PI)) * n };
}

export default function MiniMap({ lat, lng, accuracy }: Props) {
  const [failed, setFailed] = useState(0);
  const { x, y } = project(lat, lng);
  const tx = Math.floor(x / T);
  const ty = Math.floor(y / T);
  const tiles: Array<{ k: string; src: string; dx: number; dy: number }> = [];
  for (let i = -1; i <= 1; i++)
    for (let j = -1; j <= 1; j++) {
      const dx = (tx + i) * T - x;
      const dy = (ty + j) * T - y;
      if (dx > HALF_W || dx + T < -HALF_W || dy > HALF_H || dy + T < -HALF_H) continue;
      tiles.push({ k: `${i}${j}`, src: `https://tile.openstreetmap.org/${Z}/${tx + i}/${ty + j}.png`, dx, dy });
    }
  // Metres per CSS pixel at this latitude and zoom -> accuracy ring radius, clamped to the card.
  const mpp = (156543.034 * Math.cos((lat * Math.PI) / 180)) / 2 ** Z;
  const r = accuracy ? Math.min(140, Math.max(10, accuracy / mpp)) : 0;
  const offline = failed >= tiles.length;

  return (
    <div className="etl-minimap">
      <div role="img" aria-label={offline ? `Pinned at ${lat.toFixed(5)}, ${lng.toFixed(5)}` : 'Map with a pin at your location'}>
        {!offline &&
          tiles.map((t) => (
            // Raw OSM tiles: next/image would proxy them through our origin (and add to the chunk).
            // eslint-disable-next-line @next/next/no-img-element
            <img
              key={t.k}
              src={t.src}
              alt=""
              width={T}
              height={T}
              decoding="async"
              draggable={false}
              referrerPolicy="origin"
              onError={() => setFailed((f) => f + 1)}
              style={{ left: `calc(50% + ${Math.round(t.dx)}px)`, top: `calc(50% + ${Math.round(t.dy)}px)` }}
            />
          ))}
        {offline && <p className="etl-minimap__off">Pinned at {lat.toFixed(5)}, {lng.toFixed(5)}</p>}
        {r > 0 && <span className="etl-minimap__acc" style={{ width: r * 2, height: r * 2 }} />}
        <svg className="etl-minimap__pin" width="34" height="44" viewBox="0 0 34 44" aria-hidden="true" focusable="false">
          <path d="M17 43s15-14.2 15-26A15 15 0 0 0 2 17c0 11.8 15 26 15 26Z" />
          <circle cx="17" cy="17" r="5.5" />
        </svg>
      </div>
      <a className="etl-minimap__attr" href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">
        © OpenStreetMap
      </a>
    </div>
  );
}
