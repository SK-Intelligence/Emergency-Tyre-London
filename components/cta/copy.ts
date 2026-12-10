import { teamMessageText } from '@/lib/claims';

/**
 * The note under the team-message button: gated wording that also says the team rings back, so the
 * ring-back is disclosed next to every entry CTA before the first tap. One source so a wording change lands
 * everywhere (home hero, inner-page heroes, ContactHero, PageCta).
 */
export const CALLBACK_NOTE = teamMessageText('supportLine');
