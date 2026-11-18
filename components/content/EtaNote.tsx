import { TickBadgeIcon } from '@/components/cta/icons';

export function EtaNote({ children, title = 'How quickly we get there' }: { children: React.ReactNode; title?: string }) {
  return (
    <section aria-label={title} className="eta-note rounded-xl bg-[#111] p-4 text-white md:p-5">
      <h2 className="m-0 mb-1 flex items-center gap-2 text-[1.125rem] text-white">
        <TickBadgeIcon className="size-5 shrink-0" />
        {title}
      </h2>
      <p className="m-0 text-[0.9375rem] text-white/85">{children}</p>
    </section>
  );
}
