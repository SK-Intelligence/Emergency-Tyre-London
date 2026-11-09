import { site } from '@/lib/config';
import { PhoneIcon } from './icons';

type Props = {
  variant: 'primary' | 'outline';
  label?: string;
  onCallNow?: () => void;
};

/** The one tel: link every state keeps. Primary = AAA brand-strong fill; outline = Design 1 "Can't wait?" button. */
export function CallNowButton({ variant, label, onCallNow }: Props) {
  return (
    <a
      href={`tel:${site.phone.e164}`}
      className={`qh-btn ${variant === 'primary' ? 'qh-btn--primary' : 'qh-btn--outline'}`}
      onClick={onCallNow}
    >
      <PhoneIcon size={20} />
      <span>{label ?? 'Call us now'}</span>
      <span className="qh-sr"> on {site.phone.display}</span>
    </a>
  );
}
