/** Static "Open now" pill: the business runs 24/7, so no clock logic (and no hydration). */
export function OpenNowPill() {
  return (
    <span className="inline-flex shrink-0 items-center gap-1.5 text-[0.8125rem] font-extrabold leading-tight text-[#0f7a36]">
      <span aria-hidden="true" className="size-2 rounded-full bg-ok" />
      Open now
    </span>
  );
}
