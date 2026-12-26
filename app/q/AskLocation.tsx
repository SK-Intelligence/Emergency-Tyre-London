// Shared by the dispatcher's called page and /q/review. No number in the link: the dispatcher picks
// the contact in WhatsApp, so nothing about the customer is stored or passed on.
import { ActionLink, AskIcon } from '@/app/q/ActionLink';
import { site } from '@/lib/config';

const MESSAGE = 'Hi, this is 247 Emergency Tyres. Please share your location so our fitter can find you: https://emergencytyrelondon.co.uk/send-location';

export function AskLocation() {
  return (
    <ActionLink
      href={`https://wa.me/?text=${encodeURIComponent(MESSAGE)}`}
      rel="noopener noreferrer"
      icon={<AskIcon />}
      label="Ask for their location"
      hint={`Opens WhatsApp. Pick the customer. Use the ${site.phone.display} phone.`}
    />
  );
}
