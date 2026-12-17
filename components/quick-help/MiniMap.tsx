'use client';
// Static OSM preview: a few 256 px tiles at zoom 16 placed by Web Mercator maths, pin in the centre.
// With onMove it becomes movable: drag the map under the pin, tap a point to centre it, or use the
// arrow keys. Moves are clamped to MAX_MOVE_M from the phone's own fix. touch-action:none is set on
// this element only, so the sheet around it still scrolls.
// Lazy chunk (loaded only after a fix). Budget: <= 4 kB gzip, checked by scripts/check-js-budget.ts
// via the class marker below. Must not import anything from the quick-help island.
import { useRef, useState } from 'react';

const Z = 16;
const T = 256;
const N = T * 2 ** Z;
/** Half the area we draw tiles for: the card is at most ~360 px wide and 148 px tall. */
const HALF_W = 200;
const HALF_H = 80;
const MAX_MOVE_M = 2000;
const TAP_SLOP = 6;
const KEY_STEP = 12;

type LatLng = { lat: number; lng: number };
type Props = LatLng & {
  accuracy?: number;
  /** Makes the map movable. Called once per finished gesture / key press. */
  onMove?: (p: LatLng) => void;
  /** Where the phone put the pin: moves are clamped to MAX_MOVE_M from here. */
  anchor?: LatLng;
};

const rad = (d: number) => (d * Math.PI) / 180;

/** Global pixel position at zoom Z. */
export function project(lat: number, lng: number) {
  const s = Math.sin(rad(lat));
  return { x: ((lng + 180) / 360) * N, y: (0.5 - Math.log((1 + s) / (1 - s)) / (4 * Math.PI)) * N };
}

export function unproject(x: number, y: number): LatLng {
  return { lat: (Math.atan(Math.sinh(Math.PI * (1 - (2 * y) / N))) * 180) / Math.PI, lng: (x / N) * 360 - 180 };
}

/** Pull p back onto the circle of radius MAX_MOVE_M around a (equirectangular: fine at 2 km). */
export function clamp(p: LatLng, a: LatLng): LatLng {
  const k = Math.cos(rad(a.lat));
  const dy = (p.lat - a.lat) * 111_320;
  const dx = (p.lng - a.lng) * 111_320 * k;
  const d = Math.hypot(dx, dy);
  if (d <= MAX_MOVE_M) return p;
  const f = MAX_MOVE_M / d;
  return { lat: a.lat + (p.lat - a.lat) * f, lng: a.lng + (p.lng - a.lng) * f };
}

export default function MiniMap({ lat, lng, accuracy, onMove, anchor }: Props) {
  const [failed, setFailed] = useState<ReadonlySet<string>>(() => new Set());
  const [off, setOff] = useState({ x: 0, y: 0 });
  const g = useRef<{ id: number; sx: number; sy: number; moved: boolean } | null>(null);
  const { x, y } = project(lat, lng);
  const tx = Math.floor(x / T);
  const ty = Math.floor(y / T);
  const tiles: Array<{ k: string; src: string; dx: number; dy: number }> = [];
  for (let i = -1; i <= 1; i++)
    for (let j = -1; j <= 1; j++) {
      const dx = (tx + i) * T - x;
      const dy = (ty + j) * T - y;
      if (dx > HALF_W || dx + T < -HALF_W || dy > HALF_H || dy + T < -HALF_H) continue;
      tiles.push({ k: `${tx + i}/${ty + j}`, src: `https://tile.openstreetmap.org/${Z}/${tx + i}/${ty + j}.png`, dx, dy });
    }
  // Metres per CSS pixel at this latitude and zoom -> accuracy ring radius, clamped to the card.
  const mpp = (156543.034 * Math.cos(rad(lat))) / 2 ** Z;
  const r = accuracy ? Math.min(140, Math.max(10, accuracy / mpp)) : 0;
  const offline = tiles.every(({ k }) => failed.has(k));

  /** Move the centre by (dx, dy) screen pixels. */
  const commit = (dx: number, dy: number) => {
    if (!onMove || (!dx && !dy)) return;
    const p = unproject(x + dx, y + dy);
    onMove(anchor ? clamp(p, anchor) : p);
  };

  const live = !!onMove;
  const handlers = live
    ? {
        tabIndex: 0,
        role: 'group',
        'aria-label': 'Map. Drag the map or tap where the car is to move the pin. Arrow keys move it too.',
        onPointerDown: (e: React.PointerEvent<HTMLDivElement>) => {
          if (g.current || (e.pointerType === 'mouse' && e.button !== 0)) return;
          e.currentTarget.setPointerCapture?.(e.pointerId);
          g.current = { id: e.pointerId, sx: e.clientX, sy: e.clientY, moved: false };
        },
        onPointerMove: (e: React.PointerEvent<HTMLDivElement>) => {
          const s = g.current;
          if (!s || s.id !== e.pointerId) return;
          const dx = e.clientX - s.sx;
          const dy = e.clientY - s.sy;
          if (!s.moved && Math.hypot(dx, dy) < TAP_SLOP) return;
          s.moved = true;
          setOff({ x: dx, y: dy });
        },
        onPointerUp: (e: React.PointerEvent<HTMLDivElement>) => {
          const s = g.current;
          if (!s || s.id !== e.pointerId) return;
          g.current = null;
          setOff({ x: 0, y: 0 });
          if (s.moved) return commit(-(e.clientX - s.sx), -(e.clientY - s.sy));
          const b = e.currentTarget.getBoundingClientRect();
          commit(e.clientX - (b.left + b.width / 2), e.clientY - (b.top + b.height / 2));
        },
        onPointerCancel: () => {
          g.current = null;
          setOff({ x: 0, y: 0 });
        },
        onKeyDown: (e: React.KeyboardEvent<HTMLDivElement>) => {
          const k = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
          if (!k) return;
          e.preventDefault();
          commit(k[0] * KEY_STEP, k[1] * KEY_STEP);
        },
      }
    : {};

  return (
    <div className={`etl-minimap${live ? ' is-live' : ''}`} {...handlers}>
      <div
        className="etl-minimap__layer"
        role={live ? undefined : 'img'}
        aria-label={live ? undefined : offline ? `Pinned at ${lat.toFixed(5)}, ${lng.toFixed(5)}` : 'Map with a pin at your location'}
        style={off.x || off.y ? { transform: `translate(${off.x}px, ${off.y}px)` } : undefined}>
        {tiles.map((t) => (
            // Raw OSM tiles: next/image would proxy them through our origin (and add to the chunk).
            // eslint-disable-next-line @next/next/no-img-element
            <img
              key={t.k}
              src={t.src}
              alt=""
              width={T}
              height={T}
              decoding="async"
              className={failed.has(t.k) ? 'invisible' : undefined}
              draggable={false}
              referrerPolicy="origin"
              onError={() => setFailed((previous) => new Set(previous).add(t.k))}
              style={{ left: `calc(50% + ${Math.round(t.dx)}px)`, top: `calc(50% + ${Math.round(t.dy)}px)` }}
            />
          ))}
        {r > 0 && <span className="etl-minimap__acc" style={{ width: r * 2, height: r * 2 }} />}
      </div>
      {offline && <p className="etl-minimap__off">Pinned at {lat.toFixed(5)}, {lng.toFixed(5)}</p>}
      <svg className="etl-minimap__pin" width="34" height="44" viewBox="0 0 34 44" aria-hidden="true" focusable="false">
        <path d="M17 43s15-14.2 15-26A15 15 0 0 0 2 17c0 11.8 15 26 15 26Z" />
        <circle cx="17" cy="17" r="5.5" />
      </svg>
      <a className="etl-minimap__attr" onPointerDown={(e) => e.stopPropagation()} href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">
        © OpenStreetMap
      </a>
    </div>
  );
}
