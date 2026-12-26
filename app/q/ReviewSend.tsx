// The dispatcher's review-request button. A plain form POST that lands in WhatsApp with the customer and message filled
// in, so it goes from the phone it is tapped on. Server component; the number is never in the page.
import { StarIcon } from '@/app/q/ActionLink';
import { SOLID_BUTTON } from '@/components/callback/ui';
import { site } from '@/lib/config';
import { sign } from '@/lib/sign';

export const REVIEW_HINT = `Opens WhatsApp with the message ready. Press send. Use the ${site.phone.display} phone so it comes from that number.`;

/** Only render behind a dispatcher link: it carries the called signature. */
export function ReviewSend({ id, label, className = 'm-0 mt-6' }: { id: string; label: string; className?: string }) {
  return (
    <form method="post" action="/api/review-request" className={className}>
      <input type="hidden" name="id" value={id} />
      <input type="hidden" name="sig" value={sign('called', id) ?? ''} />
      <button type="submit" className={`${SOLID_BUTTON} inline-flex min-h-16 items-center justify-center gap-3 bg-brand-strong`}>
        <StarIcon />
        {label}
      </button>
      <p className="m-0 mt-2 text-sm text-muted">{REVIEW_HINT}</p>
    </form>
  );
}
