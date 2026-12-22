// Shared by /q/[id]/done and /q/review. Server component only.
import { REVIEW_LINK, REVIEW_TEMPLATE_BODY } from '@/lib/delivery/whatsapp';

/** Manual fallback: the static review link, selectable in one tap, plus a WhatsApp share. */
export function ReviewFallback() {
  const share = `https://wa.me/?text=${encodeURIComponent(`${REVIEW_TEMPLATE_BODY} ${REVIEW_LINK}`)}`;
  return (
    <div className="mt-4 rounded-2xl bg-surface px-5 py-4" data-testid="review-fallback">
      <p className="m-0 font-extrabold">Send the review link yourself:</p>
      <p className="m-0 mt-2 select-all break-all rounded-xl border-2 border-ink bg-white px-4 py-3 font-extrabold [font-variant-numeric:tabular-nums]">
        {REVIEW_LINK}
      </p>
      <a
        href={share}
        rel="noopener noreferrer"
        className="mt-2 inline-flex min-h-12 items-center font-extrabold text-brand-strong underline underline-offset-4"
      >
        Share the link on WhatsApp
      </a>
    </div>
  );
}
