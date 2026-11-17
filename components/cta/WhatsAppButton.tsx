import { site } from '@/lib/config';

const ICON =
  'M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm0 18.2a8.2 8.2 0 0 1-4.2-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2Zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8-.2-.1-.4-.1-.6.1l-.8 1c-.1.2-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.3-.4.3-.4.7-1.4.1-.2 0-.3 0-.5l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 2.9 2.9 0 0 0-.9 2.2 5 5 0 0 0 1 2.7 11.5 11.5 0 0 0 4.4 3.9c1.6.7 2.3.8 3.1.6.5-.1 1.5-.6 1.7-1.2.2-.6.2-1.1.2-1.2-.1-.1-.3-.2-.5-.3Z';
/** Pre-filled chat: a short template the driver completes, so dispatch gets the key facts in one message. */
const MSG = [
  'Hi, I need emergency tyre help.',
  '',
  'Location (road, junction or postcode): ',
  'Car (make and model): ',
  'Problem (flat, puncture or blowout): ',
  'Tyre size if known (e.g. 205/55 R16): ',
].join('\n');

/** WhatsApp chat link; renders nothing while site.whatsappWaMe is unset. Default is a full button; 'link' is a quiet text link. */
export function WhatsAppButton({ className = '', variant = 'button' }: { className?: string; variant?: 'button' | 'link' }) {
  if (!site.whatsappWaMe) return null;
  const href = `https://wa.me/${site.whatsappWaMe}?text=${encodeURIComponent(MSG)}`;
  if (variant === 'link') {
    return (
      <a href={href} target="_blank" rel="noopener noreferrer" className={`inline-flex min-h-12 items-center gap-2 font-bold text-white underline underline-offset-4 ${className}`}>
        <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false" className="size-5 shrink-0 text-[#22c55e]">
          <path fill="currentColor" d={ICON} />
        </svg>
        or message us on WhatsApp
      </a>
    );
  }
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className={`flex min-h-14 w-full items-center justify-center gap-2 rounded-2xl bg-[#146c38] px-6 text-lg font-extrabold text-white no-underline active:bg-[#0f5a2e] md:inline-flex md:w-auto md:min-w-64 ${className}`}
    >
      <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false" className="size-6 shrink-0">
        <path fill="currentColor" d={ICON} />
      </svg>
      WhatsApp us
    </a>
  );
}
