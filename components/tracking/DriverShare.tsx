'use client';
// Driver page island: share this phone's location for one job. watchPosition (high accuracy) keeps
// the latest fix; a 5 s timer posts it. Screen Wake Lock where supported. Coordinates go only to
// /api/track/[id]/ping and are never logged or sent to analytics.
import { useCallback, useEffect, useRef, useState } from 'react';
import { SOLID_BUTTON } from '@/components/callback/ui';

type Props = { id: string; query: string; intervalMs: number };
type Phase = 'idle' | 'locating' | 'live' | 'denied' | 'unsupported' | 'ended' | 'expired' | 'out_of_area';
type Fix = { lat: number; lng: number; accuracy: number | null; heading: number | null; speed: number | null; ts: number };

type WakeLockLike = { release(): Promise<void> };
type NavWithWake = Navigator & { wakeLock?: { request(type: 'screen'): Promise<WakeLockLike> } };

const num = (v: number | null | undefined) => (typeof v === 'number' && Number.isFinite(v) ? v : null);

export function DriverShare({ id, query, intervalMs }: Props) {
  const [phase, setPhase] = useState<Phase>('idle');
  const [offline, setOffline] = useState(false);
  const [lastSent, setLastSent] = useState<number | null>(null);
  const [now, setNow] = useState(() => Date.now());
  const [ending, setEnding] = useState(false);
  const watchId = useRef<number | null>(null);
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);
  const latest = useRef<Fix | null>(null);
  const sentTs = useRef<number>(0);
  const wake = useRef<WakeLockLike | null>(null);
  const wantWake = useRef(false);

  const stop = useCallback(() => {
    if (watchId.current !== null) navigator.geolocation.clearWatch(watchId.current);
    watchId.current = null;
    if (timer.current) clearInterval(timer.current);
    timer.current = null;
    wantWake.current = false;
    wake.current?.release().catch(() => undefined);
    wake.current = null;
  }, []);

  const lockScreen = useCallback(async () => {
    const nav = navigator as NavWithWake;
    if (!nav.wakeLock || document.visibilityState !== 'visible') return;
    try {
      wake.current = await nav.wakeLock.request('screen');
    } catch {
      /* not allowed (battery saver etc.): sharing still works while the screen is on */
    }
  }, []);

  const send = useCallback(async () => {
    const fix = latest.current;
    if (!fix || Date.now() - sentTs.current < intervalMs - 250) return;
    sentTs.current = Date.now();
    try {
      const res = await fetch(`/api/track/${id}/ping?${query}`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(fix),
        cache: 'no-store',
      });
      setOffline(false);
      if (res.ok) {
        setLastSent(Date.now());
        setPhase('live');
      } else if (res.status === 410) {
        stop();
        setPhase('ended');
      } else if (res.status === 403) {
        stop();
        setPhase('expired');
      } else if (res.status === 422) {
        setPhase('out_of_area');
      }
    } catch {
      setOffline(true);
    }
  }, [id, query, intervalMs, stop]);

  const start = useCallback(() => {
    if (!('geolocation' in navigator)) {
      setPhase('unsupported');
      return;
    }
    setPhase('locating');
    wantWake.current = true;
    void lockScreen();
    watchId.current = navigator.geolocation.watchPosition(
      (p) => {
        latest.current = {
          lat: p.coords.latitude,
          lng: p.coords.longitude,
          accuracy: num(p.coords.accuracy),
          heading: num(p.coords.heading),
          speed: num(p.coords.speed),
          ts: Math.round(p.timestamp),
        };
        void send(); // first fix goes out at once; later ones are throttled to the interval
      },
      (err) => {
        if (err.code === err.PERMISSION_DENIED) {
          stop();
          setPhase('denied');
        }
        // POSITION_UNAVAILABLE / TIMEOUT: keep watching; the timer re-sends the last fix.
      },
      { enableHighAccuracy: true, maximumAge: 0, timeout: 20_000 },
    );
    timer.current = setInterval(() => void send(), intervalMs);
  }, [intervalMs, lockScreen, send, stop]);

  const end = useCallback(async () => {
    setEnding(true);
    try {
      const res = await fetch(`/api/track/${id}/end?${query}`, { method: 'POST', cache: 'no-store' });
      if (res.ok || res.status === 403) {
        stop();
        setPhase(res.ok ? 'ended' : 'expired');
      } else setOffline(true);
    } catch {
      setOffline(true);
    } finally {
      setEnding(false);
    }
  }, [id, query, stop]);

  useEffect(() => {
    const onVis = () => {
      if (wantWake.current && document.visibilityState === 'visible') void lockScreen();
    };
    const onNet = () => setOffline(!navigator.onLine);
    document.addEventListener('visibilitychange', onVis);
    window.addEventListener('online', onNet);
    window.addEventListener('offline', onNet);
    const tick = setInterval(() => setNow(Date.now()), 1000);
    return () => {
      document.removeEventListener('visibilitychange', onVis);
      window.removeEventListener('online', onNet);
      window.removeEventListener('offline', onNet);
      clearInterval(tick);
      stop();
    };
  }, [lockScreen, stop]);

  const sharing = phase === 'locating' || phase === 'live' || phase === 'out_of_area';
  const ago = lastSent ? Math.max(0, Math.round((now - lastSent) / 1000)) : null;

  return (
    <div className="mt-6 flex flex-col gap-4" aria-live="polite">
      {phase === 'idle' && (
        <>
          <p className="m-0 text-lg">Tap the button and allow location. Keep this page open while you drive to the customer.</p>
          <button type="button" onClick={start} className={`${SOLID_BUTTON} min-h-20 bg-brand-strong text-xl`}>
            Start sharing location
          </button>
        </>
      )}
      {sharing && (
        <div className="rounded-2xl bg-surface px-5 py-4" data-testid="driver-status">
          <p className="m-0 flex items-center gap-3 text-2xl font-extrabold">
            <span aria-hidden="true" className={`inline-block h-4 w-4 rounded-full ${phase === 'live' ? 'bg-ok' : 'bg-hazard'}`} />
            {phase === 'live' ? 'Sharing live' : phase === 'locating' ? 'Finding your location…' : 'Location outside our area'}
          </p>
          <p className="m-0 mt-2 text-muted">
            {phase === 'out_of_area'
              ? "Your phone's location looks far outside London and the M25 area, so it isn't being shown to the customer."
              : ago === null
                ? 'Waiting for the first GPS fix.'
                : `Last sent ${ago}s ago. Keep this page open and the screen on.`}
          </p>
        </div>
      )}
      {offline && sharing && (
        <p className="m-0 rounded-xl border-2 border-warn-ink bg-warn-bg px-4 py-3 font-extrabold text-warn-ink">
          No signal right now. We&apos;ll keep trying; the customer sees your last position.
        </p>
      )}
      {sharing && (
        <button type="button" onClick={end} disabled={ending} className={`${SOLID_BUTTON} bg-ink disabled:opacity-60`}>
          Job done, stop sharing
        </button>
      )}
      {phase === 'denied' && (
        <div className="rounded-xl border-2 border-warn-ink bg-warn-bg px-4 py-3 text-warn-ink">
          <p className="m-0 font-extrabold">Location is blocked for this browser.</p>
          <p className="m-0 mt-1">Turn on location for this site in your browser settings, then tap Try again.</p>
          <button type="button" onClick={start} className={`${SOLID_BUTTON} mt-3 bg-brand-strong`}>
            Try again
          </button>
        </div>
      )}
      {phase === 'unsupported' && <p className="m-0 text-lg font-extrabold">This browser can&apos;t share location. Open the link in Chrome or Safari.</p>}
      {phase === 'ended' && <p className="m-0 text-2xl font-extrabold">Job finished. Location sharing has stopped and the position was deleted.</p>}
      {phase === 'expired' && <p className="m-0 text-lg font-extrabold">This link has expired. Ask dispatch for a new one.</p>}
    </div>
  );
}
