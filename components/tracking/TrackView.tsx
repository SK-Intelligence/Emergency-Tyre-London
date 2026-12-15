'use client';
// Customer's live map island. Polls GET /api/track/[id] every few seconds and moves one dot.
// Leaflet (+ its CSS) is only ever imported by this route, and the JS is loaded with a dynamic
// import, so no other page pays for it. "Show my location" stays in this browser: the customer's
// position is never sent anywhere, only used to work out the straight-line distance.
import 'leaflet/dist/leaflet.css';
import { useCallback, useEffect, useRef, useState } from 'react';
import { distanceText, milesBetween } from '@/lib/distance';

type Props = { id: string; query: string; intervalMs: number };
/** at: server receive time; ts: the phone's own fix time. */
type Live = { lat: number; lng: number; accuracy: number | null; ts: number; at: number };
type State = 'loading' | 'waiting' | 'live' | 'stale' | 'ended' | 'expired' | 'error';

type LeafletNS = typeof import('leaflet');
type MapBits = { L: LeafletNS; map: import('leaflet').Map; van: import('leaflet').CircleMarker; me: import('leaflet').CircleMarker | null };

const LONDON: [number, number] = [51.5072, -0.1276];

export function TrackView({ id, query, intervalMs }: Props) {
  const [state, setState] = useState<State>('loading');
  const [live, setLive] = useState<Live | null>(null);
  const [skew, setSkew] = useState(0);
  const [now, setNow] = useState(() => Date.now());
  const [me, setMe] = useState<{ lat: number; lng: number } | null>(null);
  const [meError, setMeError] = useState<string | null>(null);
  const mapEl = useRef<HTMLDivElement | null>(null);
  const bits = useRef<MapBits | null>(null);
  const centred = useRef(false);

  const poll = useCallback(async (): Promise<boolean> => {
    try {
      const res = await fetch(`/api/track/${id}?${query}`, { cache: 'no-store' });
      if (res.status === 403) {
        setState('expired');
        return false;
      }
      const j = (await res.json()) as { ok: boolean; state?: string; serverNow?: number } & Partial<Live>;
      if (!res.ok || !j.ok) {
        setState((s) => (s === 'loading' ? 'error' : s));
        return true;
      }
      if (typeof j.serverNow === 'number') setSkew(Date.now() - j.serverNow);
      if (j.state === 'ended') {
        setLive(null);
        setState('ended');
        return false;
      }
      if (j.state === 'live' && typeof j.lat === 'number' && typeof j.lng === 'number' && typeof j.at === 'number') {
        setLive({ lat: j.lat, lng: j.lng, accuracy: j.accuracy ?? null, ts: typeof j.ts === 'number' ? j.ts : j.at, at: j.at });
        setState('live');
      } else setState(j.state === 'stale' ? 'stale' : 'waiting');
      return true;
    } catch {
      setState((s) => (s === 'loading' ? 'error' : s));
      return true;
    }
  }, [id, query]);

  // Poll until the job ends or the link expires; pause while the tab is hidden.
  useEffect(() => {
    let stopped = false;
    let t: ReturnType<typeof setTimeout> | null = null;
    const loop = async () => {
      if (stopped) return;
      const more = document.visibilityState === 'hidden' ? true : await poll();
      if (more && !stopped) t = setTimeout(loop, intervalMs);
    };
    void loop();
    const tick = setInterval(() => setNow(Date.now()), 1000);
    return () => {
      stopped = true;
      if (t) clearTimeout(t);
      clearInterval(tick);
    };
  }, [poll, intervalMs]);

  // Map: created on the first live position, then the dot moves.
  useEffect(() => {
    if (!live || !mapEl.current) return;
    let cancelled = false;
    void (async () => {
      if (!bits.current) {
        const L = (await import('leaflet')).default as unknown as LeafletNS;
        if (cancelled || !mapEl.current || bits.current) return;
        const map = L.map(mapEl.current, { zoomControl: true, attributionControl: true }).setView(LONDON, 11);
        L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
          maxZoom: 19,
          // The page sends no referrer (capability URL); tiles still get the bare origin OSM requires.
          referrerPolicy: 'origin',
          attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
        }).addTo(map);
        const van = L.circleMarker([live.lat, live.lng], {
          radius: 11,
          color: '#ffffff',
          weight: 3,
          fillColor: '#a30f14',
          fillOpacity: 1,
          className: 'etl-van',
        })
          .bindTooltip('Your technician', { permanent: false })
          .addTo(map);
        bits.current = { L, map, van, me: null };
      }
      const b = bits.current;
      b.van.setLatLng([live.lat, live.lng]);
      if (!centred.current) {
        b.map.setView([live.lat, live.lng], 14);
        centred.current = true;
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [live]);

  // Customer's own dot, and fit both on screen once.
  useEffect(() => {
    const b = bits.current;
    if (!b || !me) return;
    if (!b.me) {
      b.me = b.L.circleMarker([me.lat, me.lng], { radius: 8, color: '#ffffff', weight: 3, fillColor: '#1f5fd1', fillOpacity: 1 })
        .bindTooltip('You')
        .addTo(b.map);
      if (live) b.map.fitBounds(b.L.latLngBounds([me.lat, me.lng], [live.lat, live.lng]), { padding: [40, 40], maxZoom: 15 });
    } else b.me.setLatLng([me.lat, me.lng]);
  }, [me, live]);

  // The map container is display:none outside 'live'; Leaflet must re-measure when it is shown again.
  useEffect(() => {
    if (state !== 'live' || !bits.current) return;
    const raf = requestAnimationFrame(() => bits.current?.map.invalidateSize());
    return () => cancelAnimationFrame(raf);
  }, [state]);

  useEffect(
    () => () => {
      bits.current?.map.remove();
      bits.current = null;
    },
    [],
  );

  const showMe = () => {
    setMeError(null);
    if (!('geolocation' in navigator)) {
      setMeError("This browser can't share your location.");
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (p) => setMe({ lat: p.coords.latitude, lng: p.coords.longitude }),
      (err) => setMeError(err.code === err.PERMISSION_DENIED ? 'Location is off for this browser, so we can’t show the distance.' : 'Couldn’t find your location. Try again in a moment.'),
      { enableHighAccuracy: true, timeout: 15_000, maximumAge: 30_000 },
    );
  };

  // Age of the fix itself (a phone can re-send an old fix), never newer than when the server got it.
  const ago = live ? Math.max(0, Math.round((now - skew - Math.min(live.ts, live.at)) / 1000)) : null;
  const dist = live && me ? distanceText(milesBetween(me, live)) : null;
  const showMap = state === 'live';
  const showSlot = state === 'loading' || state === 'waiting' || state === 'live' || state === 'stale';

  return (
    <div className="mt-4 flex flex-col gap-4">
      <div aria-live="polite" data-testid="track-state" data-state={state}>
        {state === 'loading' && <p className="m-0 text-lg">Loading…</p>}
        {state === 'waiting' && (
          <p className="m-0 text-xl font-extrabold leading-snug">Waiting for your technician to start sharing their location. This page updates by itself.</p>
        )}
        {state === 'live' && (
          <div>
            <p className="m-0 flex items-center gap-3 text-xl font-extrabold">
              <span aria-hidden="true" className="inline-block h-4 w-4 rounded-full bg-ok" />
              Your technician is on the way
            </p>
            <p className="m-0 mt-1 text-muted" data-testid="track-updated">
              {ago !== null && ago > 90 ? `Last updated ${Math.round(ago / 60)} min ago (they may have weak signal)` : `Last updated ${ago}s ago`}
              {dist ? <span data-testid="track-distance"> · {dist}</span> : null}
            </p>
          </div>
        )}
        {state === 'stale' && (
          <p className="m-0 text-xl font-extrabold leading-snug">
            Live location is no longer being shared. If you&apos;re still waiting, please call us. This page updates by itself.
          </p>
        )}
        {state === 'ended' && <p className="m-0 text-xl font-extrabold leading-snug">This job is finished. Live location sharing has ended.</p>}
        {state === 'expired' && <p className="m-0 text-xl font-extrabold leading-snug">This tracking link has expired or isn&apos;t valid.</p>}
        {state === 'error' && <p className="m-0 text-lg">We can&apos;t load the map right now. Please call us if you need an update.</p>}
      </div>

      {/* The map slot is reserved from the first paint (loading, waiting, live) so the call button and the
          privacy note never jump when the first position arrives. Finished / expired links drop it. */}
      <div className={`${showSlot ? 'relative' : 'hidden'} h-[55dvh] min-h-72 w-full overflow-hidden rounded-2xl border-2 border-line bg-surface`}>
        <div
          ref={mapEl}
          data-testid="track-map"
          className={`${showMap ? 'block' : 'hidden'} h-full w-full`}
          role="region"
          aria-label="Map showing your technician's van"
        />
        {!showMap && (
          <p className="absolute inset-0 m-0 grid place-items-center px-8 text-center text-lg text-muted" aria-hidden="true">
            {state === 'stale' ? 'The map comes back if your technician starts sharing again.' : 'The map appears here as soon as your technician starts sharing.'}
          </p>
        )}
      </div>

      {state === 'live' && (
        <div>
          <button
            type="button"
            onClick={showMe}
            className="min-h-12 w-full rounded-xl border-2 border-ink bg-white px-4 font-extrabold text-ink active:bg-surface md:w-auto"
          >
            {me ? 'Update my location' : 'Show my location'}
          </button>
          {meError ? <p className="m-0 mt-2 text-sm text-muted">{meError}</p> : null}
        </div>
      )}
    </div>
  );
}
