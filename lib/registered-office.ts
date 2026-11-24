// Server-only: the registered office is a legal disclosure for /about. lib/config.ts is imported by client
// components (quick-help), so anything kept there ships in the public JS bundle; this module never does.
// Never in JSON-LD, the footer or /contact: customers do not visit and the GBP hides the address.
import 'server-only';
import { type PostalAddress, site } from './config';

export const registeredOffice: PostalAddress | null = {
  streetAddress: '137 Wills Crescent',
  sublocality: 'Whitton',
  addressLocality: 'Hounslow',
  country: 'England',
  postalCode: 'TW3 2JF',
  addressCountry: 'GB',
};

type AboutFacts = Pick<typeof site, 'companyNo' | 'legalName' | 'registrationJurisdiction' | 'about'> & {
  registeredOffice: PostalAddress | null;
};

/** The company page exists only when the operator, a complete registered office and an introduction are supplied. */
export const aboutEnabled = (facts: AboutFacts = { ...site, registeredOffice }): boolean => {
  const a = facts.registeredOffice;
  return Boolean(
    facts.companyNo?.trim() && facts.legalName?.trim() && facts.registrationJurisdiction?.trim() &&
      a?.streetAddress.trim() && a.addressLocality.trim() && a.postalCode.trim() &&
      facts.about?.intro.trim() && facts.about.body.trim(),
  );
};
