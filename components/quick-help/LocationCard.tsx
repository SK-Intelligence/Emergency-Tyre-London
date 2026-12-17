'use client';
// "Location shared" card in the chat thread: static map, nearest postcode as a hint, accuracy in
// plain words, Change / Open in Maps / WhatsApp it. No coordinates in any rendered href: every
// coordinate URL is built on tap and leaves through navigate().
import { Suspense, lazy } from 'react';
import { type Fix, type Place, accuracyText, isRough, mapsLink, navigate, placeText, roughText, whatsappUrl } from '@/lib/share-location';
import { site } from '@/lib/config';
import { CheckIcon } from './icons';

const MiniMap = lazy(() => import('./MiniMap'));

type Props = {
  fix: Fix;
  /** undefined = still looking up, null = none / failed. */
  place: Place | null | undefined;
  /** False once the customer tapped Change (the card stays in the thread as history). */
  live: boolean;
  onChange(): void;
};

export function LocationCard({ fix, place, live, onChange }: Props) {
  const acc = accuracyText(fix.accuracy);
  const sendWa = () => {
    const u = whatsappUrl(fix, place ?? null);
    if (u) navigate(u);
  };
  return (
    <div className={`qh-loc-card${live ? '' : ' is-old'}`}>
      <Suspense fallback={<div className="qh-loc-card__map-ph" aria-hidden="true" />}>
        <MiniMap lat={fix.lat} lng={fix.lng} accuracy={fix.accuracy} />
      </Suspense>
      <div className="qh-loc-card__body">
        <p className="qh-loc-card__title">
          <CheckIcon size={18} className="qh-loc-card__tick" />
          Location shared
        </p>
        <p className="qh-loc-card__place" aria-live="polite">
          {place === undefined ? 'Finding the nearest postcode…' : place ? placeText(place) : 'Pinned on the map'}
        </p>
        {acc && <p className="qh-loc-card__acc">{acc}</p>}
        {isRough(fix.accuracy) && <p className="qh-loc-card__rough">{roughText(fix.accuracy)}</p>}
        {live && (
          <>
            <p className="qh-loc-card__note">The team gets this pin with your call-back request.</p>
            <div className="qh-loc-card__actions">
              <button type="button" className="qh-loc-card__link" onClick={onChange}>
                Change
              </button>
              <button type="button" className="qh-loc-card__link" onClick={() => navigate(mapsLink(fix))}>
                Open in Maps
              </button>
              {site.whatsappWaMe && (
                <button type="button" className="qh-loc-card__link" onClick={sendWa}>
                  WhatsApp us
                </button>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
