import type { Metadata } from 'next';
import { ContentPage } from '@/components/content/ContentPage';
import { ProseSection } from '@/components/content/ProseSection';
import { PrivacyHero } from '@/components/content/heroes/CompanyHeroes';
import { site } from '@/lib/config';
import { CONSENT_KEY } from '@/lib/google-measurement';
import { OPTOUT_COOKIE } from '@/lib/measurement-gate';
import { privacyMeta } from '@/lib/routes';
import { buildMetadata } from '@/lib/seo';

export const metadata: Metadata = buildMetadata(privacyMeta);

/** Data requests go to the business account email (owner-confirmed); everything else on this page comes from lib/config.ts and the code. */
const PRIVACY_EMAIL = 'help@emergencytyrelondon.co.uk';
const companiesHouse = `https://find-and-update.company-information.service.gov.uk/company/${site.companyNo}`;
const SECTIONS = ['Who we are', 'What we collect', 'Who we share it with', 'Transfers abroad', 'How long we keep it', 'Your rights', 'Cookies', 'Complaints', 'Changes'] as const;

/** False: no cookie notice, so measurement is on until the visitor turns it off (lib/config.ts). */
const ask = site.analytics.askConsent;

const p = 'm-0 mb-3 max-w-[65ch] text-[1.0625rem] leading-relaxed';
const code = '[overflow-wrap:anywhere]';
const link = 'underline underline-offset-4';

/** One data flow: what, why (with the lawful basis), where it goes, how long. Stacked, so it reads on a phone. */
function Flow({ title, what, why, where, how }: { title: string; what: React.ReactNode; why: React.ReactNode; where: React.ReactNode; how: React.ReactNode }) {
  const rows: Array<[string, React.ReactNode]> = [['What', what], ['Why and lawful basis', why], ['Where it goes', where], ['How long', how]];
  return (
    <div className="mb-4 rounded-xl bg-surface px-4 py-4 md:max-w-[70ch] md:p-6">
      <h3 className="m-0 mb-2 text-[1.25rem]">{title}</h3>
      <dl className="m-0">
        {rows.map(([k, v]) => (
          <div key={k} className="mb-2 last:mb-0">
            <dt className="text-[0.8125rem] font-extrabold uppercase tracking-[0.08em] text-muted">{k}</dt>
            <dd className="m-0 max-w-[65ch] text-[1.0625rem] leading-relaxed">{v}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

export default function PrivacyPage() {
  return (
    <ContentPage
      path={privacyMeta.path}
      crumbs={[{ name: 'Privacy notice', path: privacyMeta.path }]}
      h1={privacyMeta.h1}
      intro="This notice explains what personal data we collect when you ask for help or use this website, why, who sees it and how long we keep it."
      hero={(base) => (
        <PrivacyHero
          base={base}
          email={PRIVACY_EMAIL}
          sections={SECTIONS}
          summary={[
            'We use your number and location to arrange your job.',
            ask ? 'Google Analytics and Google Ads cookies stay off until you press Accept.' : 'We use Google Analytics and Google Ads cookies to measure visits and enquiries.',
            ask ? 'You can change your choice at any time with Cookie preferences in the footer.' : 'You can turn them off at any time with Cookie preferences in the footer.',
          ]}
        />
      )}
    >
      <ProseSection heading="Who we are" id="who-we-are">
        <p className={p}>
          {site.name} is operated by {site.legalName} (company number {site.companyNo}, registered in {site.registrationJurisdiction}). We are the controller of the personal data described here. The registered office is on the{' '}
          <a href={companiesHouse} className={link}>Companies House record</a>.
        </p>
        <p className={p}>
          For anything about your data, email <a href={`mailto:${PRIVACY_EMAIL}`} className={link}>{PRIVACY_EMAIL}</a> or call <a href={`tel:${site.phone.e164}`} className={link}>{site.phone.display}</a>.
        </p>
      </ProseSection>

      <ProseSection heading="What we collect" id="what-we-collect">
        <p className={p}>One block for each way you can deal with us. {ask ? 'If you only browse and press Reject (or ignore the banner and do not tap to contact us), only the click counter and hosting logs apply.' : 'If you only browse, the click counter, Google measurement and hosting logs apply. Google measurement stops if you turn it off.'}</p>
        <Flow
          title="Asking for a call back"
          what="Your mobile number, where you are (typed, or your device position if you choose to share it), whether you are somewhere safe, the kind of tyre problem, the page you came from and any campaign tags on that page (utm source, medium and campaign). To limit abuse, our server keeps a salted hash of your IP address and number, for up to 10 minutes."
          why="To ring you, find you and send a fitter. Lawful basis: taking steps at your request before a contract, and the contract itself once we agree the job."
          where="Our dispatcher by WhatsApp and email, and a queue record on our database host (your number is kept there as part of the job record, and used to send a single review request after the job). The fitter who attends gets the details they need to reach you."
          how={<>
            <ul className="m-0 list-disc pl-5">
              <li>The queue record (your number, times and status) is deleted after 12 months, including when the job is done or cancelled. You can ask us to delete it sooner.</li>
              <li>A short copy of the result is held for 10 minutes so a double tap cannot send two requests.</li>
              <li>Our logs hold only a masked number (last three digits) and a coarse area.</li>
              <li>The email and WhatsApp messages we receive are kept for up to 12 months for job records and disputes, then deleted.</li>
            </ul>
          </>}
        />
        <Flow
          title="Your location when you share it"
          what="Your phone's position (GPS) when you tap Find me automatically in the chat, on the call-back form or on the Send location page. You can move the map pin or type a road or postcode instead. The map shows the nearest postcode and, for a GPS pin, the reported accuracy when available."
          why="To send the fitter to you and to check with you that the pin is right. Lawful basis: taking steps at your request before a contract."
          where={<>
            <ul className="m-0 list-disc pl-5">
              <li>Our server, which looks up the nearest postcode with postcodes.io. postcodes.io receives the coordinates, not your IP address.</li>
              <li>The map preview loads tiles from OpenStreetMap, which sees your IP address and the map area around the pin.</li>
              <li>Our dispatcher, as a Google Maps link with the GPS accuracy or a note that you moved the pin, plus the nearest postcode when available. The job alert goes by WhatsApp or email.</li>
              <li>WhatsApp (Meta), only if you choose to send the pin to us that way from your own phone.</li>
            </ul>
          </>}
          how="The same as call-back records above. The nearest-postcode result for a map point (not linked to you or your number) is cached for up to 7 days so repeat lookups are fast. Our logs never hold your coordinates."
        />
        <Flow
          title="After the job: a review request"
          what="The number you gave us on this site or by phone, used for one message after the job."
          why="To send you one WhatsApp message asking for a Google review, after the job. We send it from our own WhatsApp. Lawful basis: legitimate interests (hearing from customers). To opt out, reply STOP or tell us on the call and we will not message you again."
          where="WhatsApp (Meta). The review itself is written on Google, under Google's own terms."
          how="If you asked for a call back on this site, we use the number in the queue record above. If you rang us instead, our dispatcher types your number in to open the message and this site does not store it. It keeps only a scrambled (keyed hash) version for up to 30 days, so the same request is not sent to you again by mistake."
        />
        <Flow
          title="Live tracking of the fitter"
          what="The fitter's phone position, only while they share it for your job. This is the fitter's location, not yours. Your own location, if you choose to show it on the map, stays on your phone."
          why="So you can see the technician arriving. Lawful basis: contract (providing the service you asked for)."
          where="Our database host and the tracking page you open. Our dispatcher sends you the link by WhatsApp (or you copy and paste it), so Meta sees your number for that too. Map tiles load from OpenStreetMap, which sees your IP address and the map area you are viewing."
          how="Only the latest point is kept, never a history. It is deleted when the session ends, after at most 3 hours, and in any case 4 hours after the last update. A marker that the session ended stays until 1 hour after the links expire, with no position."
        />
        <Flow
          title="Phone calls and WhatsApp messages"
          what="Your number and what you tell us, if you call or message us directly, including from the buttons on this site."
          why="To answer you and arrange the work. Lawful basis: taking steps at your request before a contract."
          where="WhatsApp (Meta) for messages, and our phone provider for calls. Fitters get the job details they need."
          how="Up to 12 months, then deleted, for job records and disputes."
        />
        <Flow
          title="Payments to us"
          what="If you pay us by bank transfer or payment link: the name on the payment, the reference, the amount, the date and the time."
          why="To match your payment to your job and handle refunds. Lawful basis: contract. To keep our accounts. Lawful basis: legal obligation. To see how the business is doing. Lawful basis: legitimate interests (running and improving the business)."
          where="Revolut, which provides our business account. We may also use AI services from Anthropic (Claude), OpenAI (GPT) and Google (Gemini) to help us sort payments and understand our figures. They may receive the payment details listed above, but we do not send them your account number, sort code or card number. We do not use AI to make decisions about you."
          how="As long as tax and company law requires, normally 6 years. Any separate copy we use to understand our figures is kept for up to 25 months."
        />
        <Flow
          title="Anonymous click counter"
          what="When you tap Call, WhatsApp, email or Message the team, or send a call-back, the site adds one to a daily count for that page and for the kind of visit (for example a Google ad, a search or another website). Your browser works out the kind of visit and sends only that one word. The count stores no cookie, no readable IP address, no user agent, no referrer and no ad click identifier. For visits that arrive from an AI assistant, it counts only which assistant (for example ChatGPT or Claude), not the full referrer. To stop abuse, a salted hash of your IP address is kept for up to 2 days."
          why="To see which pages help drivers reach us, and to protect the service. Lawful basis: legitimate interests (running and securing the business)."
          where="Our database host."
          how="Daily counts are kept for 90 days. The abuse-limit hash is kept for up to 2 days."
        />
        <Flow
          title={ask ? 'Google Analytics and Google Ads (only if you accept)' : 'Google Analytics and Google Ads'}
          what={`${ask ? 'With your permission, Google sets' : 'When you open a public page, unless you have turned this off, Google sets'} cookies and receives online identifiers, your IP address, browser and screen details, the page address without private parts, the site you came from, and the ad click identifier if you came from a Google ad. It also records page views and other activity on public pages (such as scrolling), taps on our phone, WhatsApp, message-the-team, Google review and Google profile links, clicks on prices, coverage, tyre-size and location-sharing links, and openings of FAQs, and the fact that a call-back request was started or sent (never what you typed). We turn off personalised advertising (ad_personalization stays denied). We never send call-back details to Google, and Google is not loaded while the call-back form is on screen.`}
          why={`To measure public-page visits, button taps and which Google ads led to them. ${ask ? 'Lawful basis: your consent. You can say no and everything still works.' : 'Lawful basis: legitimate interests (measuring our website and advertising). To turn it off, press Cookie preferences in the footer and choose Reject. Everything still works.'}`}
          where="Google."
          how="Google Analytics keeps event-level and user-level data for up to 14 months."
        />
        {ask ? <Flow
          title="Google measurement if you contact us before you choose"
          what="If you have not yet pressed Accept or Reject and you tap to call, WhatsApp, email or message us, or send a call-back from the chat, we load Google's tag on that page. It sets no cookies. It sends Google the kind of tap, page views and other activity on that page, the page address (including the ad click identifier if you came from a Google ad), the site you came from, your browser and screen details and the time. Google also receives your IP address and may use cookies it has already set to check for spam and fraud. We never send your phone number or anything you typed."
          why="To understand how many enquiries our Google ads bring. Lawful basis: legitimate interests (measuring our advertising). Press Reject and we send Google nothing more."
          where="Google."
          how="Google Analytics keeps event-level and user-level data for up to 14 months."
        /> : null}
        <Flow
          title="Hosting and security logs"
          what="Like every website, our host receives your IP address and the request details when you load a page."
          why="To deliver the site and keep it secure. Lawful basis: legitimate interests."
          where="Vercel, our hosting provider."
          how="For a short period set by our hosting provider (Vercel), then deleted."
        />
        <p className={p}>The site&apos;s fonts are hosted on our own servers, so loading them does not send your details to a font provider.</p>
      </ProseSection>

      <ProseSection heading="Who we share it with" id="who-we-share-it-with">
        <ul className="m-0 mb-3 max-w-[65ch] list-disc pl-5 text-[1.0625rem] leading-relaxed">
          <li>{ask ? 'Google (Analytics and Ads), if you accept measurement, or without setting cookies if you contact us before choosing.' : 'Google (Analytics and Ads), unless you turn measurement off.'}</li>
          <li>Resend, which sends our job alert emails, and our email provider, which holds those emails in our mailbox.</li>
          <li>Our phone provider, for calls.</li>
          <li>Meta (WhatsApp), which delivers job alerts, your messages and the review request.</li>
          <li>Vercel, which hosts the site, and Upstash, which hosts the queue and counter database.</li>
          <li>OpenStreetMap, which provides the map on the tracking page and the location preview.</li>
          <li>postcodes.io, which tells our server the nearest postcode to a shared location.</li>
          <li>Revolut, which provides our business account, if you pay us.</li>
          <li>Anthropic (Claude), OpenAI (GPT) and Google (Gemini), whose AI services may help us sort payments and understand our figures.</li>
          <li>The fitter who attends your job.</li>
        </ul>
        <p className={p}>These providers act on our behalf, apart from Google (for Analytics and Ads), Meta, Revolut and the OpenStreetMap Foundation, which receive some data directly (for OpenStreetMap, your IP address and the map tile requests) and have their own responsibilities for it. We do not sell your data, and we do not share it for personalised advertising.</p>
      </ProseSection>

      <ProseSection heading="Transfers abroad" id="transfers-abroad">
        <p className={p}>Some of these providers are based in the United States or run systems outside the UK. Where that happens, the transfer relies on UK adequacy arrangements or the UK International Data Transfer Agreement or Addendum, plus the provider&apos;s own safeguards. Ask us at the email above for details.</p>
      </ProseSection>

      <ProseSection heading="How long we keep it" id="how-long-we-keep-it">
        <p className={p}>Each block above states its own period. In short: queue records, including your number, up to 12 months (live position data up to 4 hours), daily click counts 90 days, the scrambled number behind a review request 30 days, call-back, phone and WhatsApp job records up to 12 months, and payment records normally 6 years. We delete earlier whatever we no longer need.</p>
      </ProseSection>

      <ProseSection heading="Your rights" id="your-rights">
        <p className={p}>You can ask us for a copy of your data, to correct it, to delete it, to restrict or object to how we use it, and to receive it in a portable format. Where we rely on consent you can withdraw it at any time. We reply within one month.</p>
        <p className={p}>{ask ? 'To withdraw measurement consent, press' : 'To turn measurement off, press'} <strong>Cookie preferences</strong> in the footer and choose Reject. Google Analytics and Google Ads then stop and their cookies are cleared.</p>
        <p className={p}>To use any right, email <a href={`mailto:${PRIVACY_EMAIL}`} className={link}>{PRIVACY_EMAIL}</a> or call <a href={`tel:${site.phone.e164}`} className={link}>{site.phone.display}</a>. We may need to check it is you, for example by ringing the number you used.</p>
      </ProseSection>

      <ProseSection heading="Cookies" id="cookies">
        <p className={p}>
          <strong>Always on:</strong> {ask ? 'your choice' : 'if you use Cookie preferences, your choice'} is saved in your browser&apos;s local storage under <code className={code}>{CONSENT_KEY}</code>, and stays there until you clear it. If you reject, we also set a small cookie, <code className={code}>{OPTOUT_COOKIE}</code>, for 6 months from your last visit so your choice is remembered. Neither is used to track you.
        </p>
        <p className={p}>
          <strong>{ask ? 'Only after you press Accept:' : 'On unless you turn them off:'}</strong> Google Analytics cookies <code className={code}>_ga</code> and <code className={code}>_ga_*</code> (up to 2 years), and the Google Ads cookie <code className={code}>_gcl_au</code> (and <code className={code}>_gcl_aw</code> when you arrive from a Google ad), both 90 days. {ask ? 'Before you choose, Google\'s tag loads only after you tap to get in touch, and it sets no cookies then. ' : ''}If you reject, nothing from Google loads.
        </p>
      </ProseSection>

      <ProseSection heading="Complaints" id="complaints">
        <p className={p}>
          If you are unhappy with how we handle your data, please tell us first. You can also complain to the Information Commissioner&apos;s Office at <a href="https://ico.org.uk" className={link}>ico.org.uk</a> or on 0303 123 1113.
        </p>
      </ProseSection>

      <ProseSection heading="Changes" id="changes">
        <p className={p}>We will update this page if what we do with your data changes. Last updated 27 December 2026.</p>
      </ProseSection>
    </ContentPage>
  );
}
