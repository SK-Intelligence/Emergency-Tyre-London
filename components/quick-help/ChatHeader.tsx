import { site } from '@/lib/config';
import { ChatIcon, CloseIcon, PhoneIcon } from './icons';

type Props = { step: 1 | 2 | 3 | 4; onClose(): void };

export function ChatHeader({ step, onClose }: Props) {
  const name = site.dispatcher.name;
  const secondsLeft = (5 - step) * 10;
  return (
    <header className="qh-chat-head">
      <div className="qh-chat-head__row">
        <span className="qh-avatar" aria-hidden="true">
          {name ? name.trim().charAt(0).toUpperCase() : <ChatIcon size={20} />}
        </span>
        <div className="qh-chat-head__who">
          <h2 id="qh-title" className="qh-chat-head__name">
            {name ? `${name} · Dispatch team` : 'Dispatch team'}
          </h2>
          <p className="qh-chat-head__status">
            <span className="qh-online" aria-hidden="true" />
            Online · replies in seconds
          </p>
        </div>
        <button type="button" className="qh-icon-btn" onClick={onClose} aria-label="Close chat">
          <CloseIcon />
        </button>
      </div>
      <div
        className="qh-progress"
        role="progressbar"
        aria-label="Progress"
        aria-valuemin={1}
        aria-valuemax={4}
        aria-valuenow={step}
        aria-valuetext={`Step ${step} of 4`}
      >
        {[1, 2, 3, 4].map((n) => (
          <span key={n} className={n <= step ? 'is-on' : undefined} />
        ))}
      </div>
      <div className="qh-chat-head__meta">
        <span>
          Step {step} of 4 · about {secondsLeft} seconds left
        </span>
        <a href={`tel:${site.phone.e164}`} className="qh-text-link">
          <PhoneIcon size={16} /> Call now
          <span className="qh-sr"> on {site.phone.display}</span>
        </a>
      </div>
    </header>
  );
}
