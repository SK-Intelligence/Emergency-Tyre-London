'use client';
// "Location shared" card: static map (movable while live), nearest postcode as a hint, accuracy in
// plain words, Change / Open in Maps / WhatsApp us. No coordinates in any rendered href: every
// coordinate URL is built on tap and leaves through navigate(). Used in the chat thread and on
// /send-location.
import { Suspense, lazy } from 'react';
import { type Fix, type Place, accuracyText, isRough, mapsLink, navigate, placeText, roughText, whatsappUrl } from '@/lib/share-location';
import { trackEvent } from '@/lib/beacon';
import { site } from '@/lib/config';
import { holdContact } from '@/lib/ga-events';
import { CheckIcon } from './icons';

const MiniMap = lazy(() => import('./MiniMap'));

type Props = {
  /** Current pin (moved or not). */
  fix: Fix;
  /** Where the phone put it: the move clamp centre. Defaults to fix. */
  anchor?: Fix;
  /** True once the customer moved the pin. */
  adjusted?: boolean;
  /** undefined = still looking up, null = none / failed. */
  place: Place | null | undefined;
  /** False once the customer tapped Change (the card stays in the thread as history). */
  live: boolean;
  onChange?(): void;
  /** Makes the pin movable while live. */
  onMove?(p: { lat: number; lng: number }): void;
  /** Show the "Send only my location" link to /send-location (chat only). */
  sendLink?: boolean;
};

export function LocationCard({ fix, anchor, adjusted, place, live, onChange, onMove, sendLink }: Props) {
  const acc = adjusted ? null : accuracyText(fix.accuracy);
  const sendWa = () => {
    const u = whatsappUrl(fix, place ?? null);
    if (!u) return;
    // A button, not a link, so the page's click counters cannot see it.
    trackEvent('whatsapp_click');
    holdContact('whatsapp_click', { link_location: 'dialog' });
    navigate(u);
  };
  return (
    <div className={`qh-loc-card${live ? '' : ' is-old'}`}>
      <Suspense fallback={<div className="qh-loc-card__map-ph" aria-hidden="true" />}>
        <MiniMap
          lat={fix.lat}
          lng={fix.lng}
          accuracy={adjusted ? undefined : fix.accuracy}
          anchor={anchor ?? fix}
          onMove={live ? onMove : undefined}
        />
      </Suspense>
      <div className="qh-loc-card__body">
        <p className="qh-loc-card__title">
          <CheckIcon size={18} className="qh-loc-card__tick" />
          {adjusted ? 'Pin moved' : 'Location shared'}
        </p>
        <p className="qh-loc-card__place" aria-live="polite">
          {place === undefined ? 'Finding the nearest postcode…' : place ? placeText(place) : 'Pinned on the map'}
        </p>
        {acc && <p className="qh-loc-card__acc">{acc}</p>}
        {!adjusted && isRough(fix.accuracy) && <p className="qh-loc-card__rough">{roughText(fix.accuracy)}</p>}
        {live && (
          <>
            {onMove && <p className="qh-loc-card__note">Pin in the wrong place? Drag the map or tap where the car is.</p>}
            {sendLink && <p className="qh-loc-card__note">The team gets this pin with your call-back request.</p>}
            <div className="qh-loc-card__actions">
              {onChange && (
                <button type="button" className="qh-loc-card__link" onClick={onChange}>
                  Change
                </button>
              )}
              <button type="button" className="qh-loc-card__link" onClick={() => navigate(mapsLink(fix))}>
                Open in Maps
              </button>
              {site.whatsappWaMe && (
                <button type="button" className="qh-loc-card__link" onClick={sendWa}>
                  WhatsApp us
                </button>
              )}
              {sendLink && (
                <a href="/send-location" className="qh-loc-card__link" target="_blank" rel="noopener">
                  Send only my location
                </a>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
