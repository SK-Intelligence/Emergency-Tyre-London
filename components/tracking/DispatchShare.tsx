'use client';
// Dispatcher tracking page island: open the driver link, send the customer link by WhatsApp, copy.
// The customer's number comes from the URL fragment (#to=447...), which never reaches the server,
// or is typed here. Nothing on this page is sent anywhere except by the dispatcher's own tap.
import { site } from '@/lib/config';
import { useEffect, useRef, useState } from 'react';
import { SOLID_BUTTON } from '@/components/callback/ui';

type Props = { driverUrl: string; viewUrl: string; endUrl: string; brand: string };

/** UK-friendly: "07700 900123" -> "447700900123". Returns '' when it can't be a phone number. */
export function waDigits(input: string): string {
  let d = input.replace(/\D/g, '');
  if (d.startsWith('00')) d = d.slice(2);
  else if (d.startsWith('0')) d = `44${d.slice(1)}`;
  return /^\d{8,15}$/.test(d) ? d : '';
}

function CopyButton({ text, label }: { text: string; label: string }) {
  const [done, setDone] = useState(false);
  const t = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => {
    if (t.current) clearTimeout(t.current);
  }, []);
  return (
    <button
      type="button"
      onClick={() => {
        navigator.clipboard?.writeText(text).then(
          () => {
            setDone(true);
            if (t.current) clearTimeout(t.current);
            t.current = setTimeout(() => setDone(false), 2000);
          },
          () => undefined,
        );
      }}
      className="min-h-12 rounded-xl border-2 border-ink bg-white px-4 font-extrabold text-ink active:bg-surface"
    >
      {done ? 'Copied' : label}
    </button>
  );
}

export function DispatchShare({ driverUrl, viewUrl, endUrl, brand }: Props) {
  const [phone, setPhone] = useState('');
  const [stop, setStop] = useState<'idle' | 'busy' | 'done' | 'failed' | 'expired'>('idle');
  const stopTracking = async () => {
    setStop('busy');
    try {
      const res = await fetch(endUrl, { method: 'POST', cache: 'no-store' });
      setStop(res.ok ? 'done' : res.status === 403 ? 'expired' : 'failed');
    } catch {
      setStop('failed');
    }
  };
  useEffect(() => {
    const m = /(?:^#|&)to=(\d{8,15})(?:&|$)/.exec(location.hash);
    if (m) setPhone(m[1]);
  }, []);
  const digits = waDigits(phone);
  const text = `${brand}: your technician is on the way. Follow the van live here (the link stops when the job is done): ${viewUrl}`;
  const wa = `https://wa.me/${digits}?text=${encodeURIComponent(text)}`;

  return (
    <div className="mt-6 flex flex-col gap-8">
      <section aria-labelledby="drv-h" className="rounded-2xl bg-surface px-5 py-4">
        <h2 id="drv-h" className="m-0 text-xl font-extrabold">1. Driver</h2>
        <p className="m-0 mt-1 text-muted">Open this on the driver&apos;s phone and tap Start sharing.</p>
        <a href={driverUrl} className={`${SOLID_BUTTON} mt-4 inline-flex items-center justify-center bg-brand-strong no-underline`}>
          Open as driver
        </a>
        <p className="m-0 mt-3 break-all text-sm text-muted" data-testid="driver-url">{driverUrl}</p>
        <div className="mt-3">
          <CopyButton text={driverUrl} label="Copy driver link" />
        </div>
      </section>

      <section aria-labelledby="cust-h" className="rounded-2xl bg-surface px-5 py-4">
        <h2 id="cust-h" className="m-0 text-xl font-extrabold">2. Customer</h2>
        <p className="m-0 mt-1 text-muted">Send the customer their private map link. Use the {site.phone.display} phone so it comes from that number.</p>
        <label htmlFor="cust-phone" className="mt-4 block font-extrabold">Customer&apos;s mobile</label>
        <input
          id="cust-phone"
          type="tel"
          inputMode="tel"
          autoComplete="off"
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
          className="mt-1 min-h-12 w-full rounded-xl border-2 border-ink bg-white px-3 text-lg"
        />
        {digits ? (
          <a href={wa} target="_blank" rel="noopener noreferrer" className={`${SOLID_BUTTON} mt-4 inline-flex items-center justify-center bg-[#14753a] no-underline`}>
            Send on WhatsApp
          </a>
        ) : (
          <p className="m-0 mt-3 text-sm text-muted">Enter the customer&apos;s mobile to send it on WhatsApp, or copy the link.</p>
        )}
        <p className="m-0 mt-3 break-all text-sm text-muted" data-testid="view-url">{viewUrl}</p>
        <div className="mt-3">
          <CopyButton text={viewUrl} label="Copy customer link" />
        </div>
      </section>

      <section aria-labelledby="stop-h" className="rounded-2xl bg-surface px-5 py-4">
        <h2 id="stop-h" className="m-0 text-xl font-extrabold">3. Finished?</h2>
        <p className="m-0 mt-1 text-muted">Ends sharing for this job and deletes the van&apos;s position, even if the driver forgot.</p>
        {stop === 'done' ? (
          <p className="m-0 mt-4 text-lg font-extrabold" role="status">Tracking stopped. The customer&apos;s link now shows the job as finished.</p>
        ) : (
          <button type="button" onClick={stopTracking} disabled={stop === 'busy'} className={`${SOLID_BUTTON} mt-4 bg-ink disabled:opacity-60`}>
            Stop tracking
          </button>
        )}
        {stop === 'failed' ? (
          <p className="m-0 mt-2 text-sm text-muted" role="status">Couldn&apos;t stop it just now (no signal or the server is busy). Please try again.</p>
        ) : null}
        {stop === 'expired' ? <p className="m-0 mt-2 text-sm text-muted" role="status">This link has expired, so sharing has already stopped.</p> : null}
      </section>
    </div>
  );
}
