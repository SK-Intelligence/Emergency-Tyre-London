import type { PostalAddress } from './config';

/**
 * The registered-office form shown on /about, matching the Companies House record:
 * "137 Wills Crescent, Whitton, Hounslow, England, TW3 2JF". Every legal mention uses this.
 */
export const formatLegal = (a: PostalAddress): string =>
  [a.streetAddress, a.sublocality, a.addressLocality, a.country, a.postalCode].filter(Boolean).join(', ');
