'use client';
// "Where are you?" on the plain /call-me-back form. Share location is the quick way; typing always works, and is all
// there is without JavaScript. A shared pin travels as hidden fields in the same form post.
import { useRef, useState, type ReactNode } from 'react';
import { LocationCard } from '@/components/quick-help/LocationCard';
import { type GeoFailReason, type GeoFix, requestGeoDetailed } from '@/components/quick-help/geolocation';
import { PinIcon } from '@/components/quick-help/icons';
import { fetchPlace } from '@/components/quick-help/placeLookup';
import '@/components/quick-help/quick-help.css';
import type { Place } from '@/lib/share-location';

const FAIL: Record<GeoFailReason, string> = {
  denied: "Couldn't get your location: location is off for this site. Type the road, junction or postcode below.",
  timeout: "Couldn't get your location. Try again, or type where you are.",
  unavailable: "Couldn't get your location. Try again, or type where you are.",
  unsupported: 'Type the road, junction or postcode below.',
};

/** Plain decimals: a longitude near Greenwich would otherwise print as 1e-7. */
const coord = (v: number) => v.toFixed(6);

export function LocationField({ label, inputClass }: { label: ReactNode; inputClass: string }) {
  const [geo, setGeo] = useState<'idle' | 'locating' | GeoFailReason>('idle');
  const [fix, setFix] = useState<GeoFix | null>(null);
  const [pin, setPin] = useState<{ lat: number; lng: number } | null>(null);
  const [place, setPlace] = useState<Place | null | undefined>(undefined);
  const run = useRef(0);
  const input = useRef<HTMLInputElement>(null);
  /** Bumped to drop a search in progress when they type instead: a late fix must not replace what they typed. */
  const search = useRef(0);

  const lookup = (lat: number, lng: number) => {
    const mine = ++run.current;
    setPlace(undefined);
    void fetchPlace(lat, lng).then((p) => {
      if (run.current === mine) setPlace(p);
    });
  };

  // Geolocation only from this tap, never on load.
  const share = async () => {
    const mine = ++search.current;
    setGeo('locating');
    const r = await requestGeoDetailed();
    if (search.current !== mine) return;
    if (!r.ok) {
      setGeo(r.reason);
      if (r.reason === 'denied' || r.reason === 'unsupported') input.current?.focus();
      return;
    }
    setGeo('idle');
    setPin(null);
    setFix(r.fix);
    lookup(r.fix.lat, r.fix.lng);
  };

  const failed = geo !== 'idle' && geo !== 'locating' ? geo : null;
  const at = pin ?? fix;

  return (
    <div>
      {label}
      {fix && at ? (
        <div className="flex flex-col">
          <LocationCard
            fix={pin ?? fix}
            anchor={fix}
            adjusted={!!pin}
            place={place}
            live
            onMove={(p) => {
              setPin(p);
              lookup(p.lat, p.lng);
            }}
            onChange={() => {
              run.current++;
              setFix(null);
              setPin(null);
            }}
          />
          <input type="hidden" name="lat" value={coord(at.lat)} />
          <input type="hidden" name="lng" value={coord(at.lng)} />
          {pin ? <input type="hidden" name="adjusted" value="1" /> : null}
          {!pin && fix.accuracy !== undefined ? <input type="hidden" name="accuracy" value={fix.accuracy} /> : null}
        </div>
      ) : geo !== 'unsupported' ? (
        <>
          <noscript>
            <style>{'[data-share-location]{display:none}'}</style>
          </noscript>
          <button type="button" data-share-location="" className="qh-btn qh-btn--primary w-full" onClick={share} disabled={geo === 'locating'}>
            <PinIcon size={20} />
            <span>{geo === 'locating' ? 'Finding you… (tap Allow if asked)' : failed && failed !== 'denied' ? 'Try again' : 'Share location'}</span>
          </button>
        </>
      ) : null}
      {failed ? (
        <p role="alert" className="m-0 mt-2 text-muted">
          {FAIL[failed]}
        </p>
      ) : null}
      {/* Kept in the page while a pin is showing, so the label and anything already typed survive Change. */}
      <div hidden={!!fix} className="mt-3">
        <p id="location-hint" className="m-0 mb-1 text-sm font-extrabold">
          Or type a road or postcode
        </p>
        <input
          ref={input}
          id="location"
          name="location"
          type="text"
          onChange={() => {
            search.current++;
            setGeo((g) => (g === 'locating' ? 'idle' : g));
          }}
          required={!fix}
          disabled={!!fix}
          minLength={3}
          maxLength={200}
          autoComplete="street-address"
          enterKeyHint="next"
          placeholder="Road, junction or postcode"
          aria-describedby="location-hint"
          className={inputClass}
        />
      </div>
    </div>
  );
}
