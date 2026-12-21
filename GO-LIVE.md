# Go-live checklist

This is the list to work through before the site goes live and starts taking real calls. Work top to bottom. Each step says what to do, who does it, and how to check it worked.

- **Owner** means the business owner (or someone they name).
- **Developer** means whoever maintains the site code and Vercel account.

Tick each box when the check passes. Do not skip ahead. Items in **P0** block go-live. **P1** is the first week after launch. **P2** is later.

**Status (2026-11-12): the site is LIVE and indexable**, switched on early at the owner's explicit request (P0-16, under `goLiveOverride` in `lib/config.ts`). The P0 items below are therefore NOT all done. They are now the list of what is outstanding, and the real phone number is the most urgent: until it is replaced, the call buttons dial a fictional number.

### Still outstanding under the override

- **Real phone number** (P0-9, P0-13): `site.phone` is still the Ofcom fictional placeholder. Customers who tap Call now reach nothing.
- **Domain** (P0-8, P1-1): done 2026-11-16. `site.domain` is `https://emergencytyrelondon.co.uk`; canonicals, sitemap and JSON-LD point there. `www` redirects (308) to the bare domain. DNS is in Cloudflare (two A records and a `www` CNAME, all DNS-only). `site.templateBaseUrl` stays on the vercel.app alias.
- **WhatsApp, Resend, Upstash** (P0-3 to P0-7, P0-10, P0-11): production dispatch settings and the queue. Without them a "Message our 24/7 team" request shows "We couldn't send it, call us now".
- **Secrets** (P0-5): `QUEUE_SIGNING_SECRET` etc. in Vercel Production only.
- **Uptime monitor** (P0-11a).
- **Search Console and Bing, sitemap submission** (P1-2): submit `https://emergencytyrelondon.co.uk/sitemap.xml` (verify the domain property in Search Console first).
- **Google Business Profile** (P1-4). Search/Ads setup and paused draft assets are in `marketing/SEARCH-ADS-READINESS.md`; account tracking and launch gates are still required before paid traffic.
- **Local fact checks** (P0-12): all 20 London-area and six M25 pages now carry source sign-offs. New or changed claims still require individual verification.
- **Prices, motorway policy, real-device test** (P0-9, P0-13, P0-14, P0-15).

`GO_LIVE=1 npm run check:go-live` prints each of these as a warning and exits 0 while `goLiveOverride` is set. Set `goLiveOverride` to `null` once they are done, and the check fails on any that remain.

---

## P0: Must be done before go-live

### P0-1. Production address is live (done)

- **What:** The site is deployed to production. It was hidden from search engines until P0-16; it is now indexable. Its public address is `https://emergencytyrelondon.co.uk` (since 2026-11-16). The stable Vercel alias `https://emergency-tyre-london.vercel.app` still serves it and is written into the WhatsApp buttons, so the alias must never change.
- **Who:** Developer.
- **How to verify:** Ask the developer to run these two checks:
  - `curl -sI https://emergencytyrelondon.co.uk/` shows no `x-robots-tag` header (the site is live). `/call-me-back` and `/q/...` still show `x-robots-tag: noindex`.
  - `curl -sI https://emergency-tyre-london.vercel.app/` returns 308 to `https://emergencytyrelondon.co.uk/`; `/api/health` on the alias returns 200 with no `x-robots-tag`.
  - `curl -sI https://emergency-tyre-london.vercel.app/q/test` returns a normal page or 404, **not** 401. A 401 means Vercel's password protection is on for this address, and the dispatcher's "Mark as called" links would fail. If you see a 401, turn off Deployment Protection for the production address in the Vercel dashboard.

### P0-2. Preview links cannot reach the dispatcher

- **What:** Preview versions of the site (test links that Vercel creates for each change) must not hold the real WhatsApp or email settings. Otherwise a test link could page your dispatcher. Use one of these two fixes:
  - Set all WhatsApp, Resend and Upstash settings to **Production only** in Vercel, **or**
  - Turn on **Deployment Protection** for previews, so only people with a Vercel login can open them.
- **Who:** Developer.
- **How to verify:** In the Vercel dashboard, open each `WHATSAPP_*`, `RESEND_*` and `UPSTASH_*` setting. Each one shows only **Production**. Then open a preview link and submit the callback form. It should show the "We couldn't send it, call us now" message and send nothing.

### P0-3. WhatsApp message templates are submitted and approved

- **What:** Submit two message templates in WhatsApp Business Manager, using the text below. The dispatcher's WhatsApp messages use these templates.
  1. **`callback_request`** (category: Utility, language: English UK). Body:
     ```
     🚨 Callback request — {{1}}
     Safe location: {{2}}
     Call: {{3}}
     Location: {{4}}
     Received: {{5}}
     Page: {{6}}
     Queue position: {{7}}
     Please call the customer now and tap Mark as called.
     ```
     Two URL buttons, both with base `https://emergency-tyre-london.vercel.app/api/queue/{{1}}`:
     - **Mark as called**
     - **No answer / cancel**
  2. **`channel_alert`** (category: Utility, language: English UK). Body:
     ```
     ⚠️ Emergency Tyre London alert: {{1}} failed its daily self-test at {{2}}.
     Leads still arrive on the working channel. Please check the setup today.
     ```
     This warns the dispatcher when one message channel is broken.
- **Who:** Owner submits in WhatsApp Business Manager. Developer checks the text matches.
- **How to verify:** Both templates show **Approved** in WhatsApp Business Manager. The template names match the settings in P0-4.

### P0-4. Production message settings are entered

- **What:** Enter these in Vercel, in the **Production** environment only:
  - `WHATSAPP_TOKEN` (a permanent System User token)
  - `WHATSAPP_PHONE_NUMBER_ID` (the dedicated business WhatsApp number, not a personal one)
  - `WHATSAPP_DISPATCH_TO` (dispatcher phone numbers in international format, separated by commas)
  - `WHATSAPP_TEMPLATE_NAME` = `callback_request`
  - `WHATSAPP_TEMPLATE_LANG` = `en_GB`
  - `WHATSAPP_ALERT_TEMPLATE_NAME` = `channel_alert`
  - `WHATSAPP_REVIEW_TEMPLATE_NAME` = `review_request` (optional: Job done sends the customer one review request)
    - Set it in Production only; keep it unset in Preview and Development.
    - Risk to know: anyone can enter someone else's number in a callback request. If dispatch then taps Job done without having spoken to the customer, that number gets one review message. Only tap Job done after a real job.
  - `RESEND_API_KEY`, `DISPATCH_EMAIL_TO`, `DISPATCH_EMAIL_FROM` (email)
- **Who:** Owner gives the values. Developer enters them.
- **How to verify:** Developer confirms the names are set in Production (values are not shared in chat or email).

### P0-5. Secrets are set

- **What:** Set these in Vercel, in Production, with random values:
  - `QUEUE_SIGNING_SECRET`: at least 32 random characters. It signs the dispatcher's links.
  - `IP_HASH_SALT`: random text.
  - `CRON_SECRET`: random text. It protects the monthly dispatch self-test.
- **Who:** Developer.
- **How to verify:** Developer runs `GO_LIVE=1 npm run check:go-live` with the production secret loaded. It must end with "config checks passed". If `QUEUE_SIGNING_SECRET` is missing or too short, it fails and says so.

### P0-6. Email domain verified

- **What:** Verify the sending domain in Resend, with SPF, DKIM and DMARC records added to the domain.
- **Who:** Owner adds the DNS records at the domain registrar (or the developer does, with access). Developer checks Resend.
- **How to verify:** Resend shows the domain as **verified**. A test email arrives in the dispatcher's inbox, not in spam.

### P0-7. Queue is turned on

- **What:** Add Upstash Redis through the Vercel Marketplace, in a London or EU region, for **Production** only. This gives the customer a live queue position. Without it, the site still sends callbacks but does not show a position.
- **Who:** Developer.
- **How to verify:** Send two test requests. The second shows "You're 2nd in the callback queue". Tap **Mark as called** on the first. The second moves to first.

### P0-8. Domain bought and added in Vercel

- **What:** Buy the `.co.uk` domain (for example `example-tyres.co.uk`), then add it to the `emergency-tyre-london` project in Vercel (Settings, Domains). Do not point other domains at the site yet; that happens in P1-1.
- **Who:** Owner buys the domain in their name. Developer adds it in Vercel and enters it in P0-9.
- **How to verify:** The domain shows in the Vercel project's Domains list. The registrar account is in the owner's name, and the owner has the login.

### P0-9. Business details are entered

- **What:** These placeholder values in `lib/config.ts` must be replaced with real ones:
  - **Business name** (the trading name, exactly as it appears on Google)
  - **Phone number** (the 020 number customers will call. The current number is a fictional placeholder.)
  - **Domain name** (the one bought in P0-8)
- **Confirmed 2026-11-16:** The owner supplied legal operator **247 EMERGENCY TYRES LONDON LTD**, company number **17575427**. These appear in the footer, structured data and the About page. The About page, footer link and sitemap entry are enabled only when the legal name, company number, registered office, registration jurisdiction and About introduction/body are supplied. The registered office is labelled as a legal address, not a customer-facing garage. The phone remains fictional.
- **Who:** Owner provides the values. Developer enters them.
- **How to verify:** `GO_LIVE=1 npm run check:go-live` passes with no "placeholder" message.

### P0-10. Test message reaches the dispatcher

- **What:** Send one test callback through the real channels.
- **Who:** Developer runs it. Owner's dispatcher phone receives it.
- **How to verify:**
  1. The dispatcher's WhatsApp shows the test message, and the dispatcher's email inbox gets the email.
  2. The command prints `"mode": "paged"` and exits without error.
  3. The dispatcher taps **Mark as called**. The page opens and says the request has **expired**. That is correct for a test, because the test is not in the queue. It proves the link, signature and confirm page work.

### P0-11. Monthly dispatch self-test works

- **What:** On the **1st of every month at 09:00 UTC**, the site sends **one real test WhatsApp message and one test email to the dispatcher**. The WhatsApp message uses the `callback_request` template, so the dispatcher sees it as a callback request. If the email fails, the dispatcher gets a `channel_alert` WhatsApp message. If WhatsApp fails, the dispatcher gets an email.
- **Timing:** Vercel cron schedules run in UTC. `vercel.json` is set to `0 9 1 * *`: **09:00 in winter, 10:00 in summer** (UK time). No change is needed when the clocks go forward or back.
- **Who:** Developer runs it once by hand, to confirm it works (the endpoint accepts a bearer token matching `CRON_SECRET`; agree a time with the dispatcher first). Owner tells the dispatcher to expect the test message on the 1st of each month.
- **How to verify:** The request returns a result with `"ok": true`, and `whatsapp` and `email` both show a success value. A request with the wrong secret returns "unauthorised".
- **Site heartbeat:** The rest of the site is checked the same day by `.github/workflows/monthly-heartbeat.yml` (07:00 UTC on the 1st): pages, sitemap, structured data, the Call button, the chat steps (never submitted), location lookup, the tyre-size finder and the consent banner. It never sends a callback. A failure opens a GitHub issue titled "Monthly heartbeat failed", which emails the repository's watchers.

### P0-11a. Uptime monitor watches the site

- **What:** An external uptime monitor (for example UptimeRobot or Better Stack, both have a free plan) checks the site **every minute** and alerts the dispatcher when it fails. Two checks: `https://<domain>/api/health` must return 200 and contain `"ok":true`, and the homepage `https://<domain>/` must return 200. Send alerts to the dispatcher's phone (SMS or the monitor's app) and to the developer's email.
- **Why:** An outage can prevent customers from finding the phone number or messaging the team. Continuous uptime checks alert the dispatcher quickly.
- **Who:** Developer sets it up. Owner confirms the dispatcher gets the alert.
- **How to verify:** Pause the monitor's check URL (or point a test check at a page that does not exist) and confirm the alert arrives within a few minutes. `/api/health` also reports `"redis":"down"` when the queue store is unreachable; the monitor can alert on that keyword too, as a warning rather than an outage (callbacks still go out without the queue).
- GitHub Actions also runs `ops/smoke-test.sh` after every deploy and every morning (`.github/workflows/post-deploy.yml`), in alias mode (the vercel.app alias) and site mode (the custom domain). A failure emails the repository's watchers; it is not a substitute for the one-minute monitor.

### P0-12. Fact check of every local claim

- **What:** Every area page and M25 page contains claims about roads, landmarks and junctions. Each page has a `factChecked` setting. The inventory now includes **20 area pages** and **6 M25 pages**. A non-null sign-off requires a fully checked worksheet; remaining uncertain claims still block the affected pages. A checker must confirm each claim against a public source (OpenStreetMap or National Highways) and record who checked it and when.
  - Claims to check are listed in `content/factcheck.ts`, with the source for each. Items marked **uncertain** must be checked or removed.
  - **Note:** `npm run check:go-live` fails until every page has a `factChecked` entry.
- **Who:** Owner or a verifier. Developer records the result in `factChecked`.
- **How to verify:** Every area and M25 page has a `factChecked` entry with a name, a date and a source. A search for `factChecked: null` in `content/areas.ts` and `content/m25.ts` returns nothing.

### P0-13. Business facts and prices are confirmed

- **What:** The owner confirms these facts. They appear on the site as written, and they must be correct before publishing:
  - **Confirmed by owner, 2026-11-16:** dispatch within **10 minutes** of the call (`site.fitterEtaMin`).
  - **Confirmed by owner, 2026-11-16:** extensive London-wide fitter coverage with a **15–20-minute maximum wait**, gated independently by `site.claims.londonArrivalConfirmed`.
  - **Unconfirmed:** M25 arrival ranges remain hedged with `site.claims.etaRangesConfirmed: false`; London confirmation does not enable them.
  - What the price includes (valve, balancing, old tyre disposal)
  - Night and out-of-hours surcharge, VAT, and payment methods (not stated anywhere yet)
  - Proof of ownership needed to remove locking wheel nuts, and whether a standard replacement nut is fitted
  - Open every day including Christmas Day and bank holidays, with a person answering 24/7
  - Fitters carry common tyre sizes; run-flat stock is confirmed before dispatch
  - Fitters ring ahead before arriving
  - Small vans are covered (Enfield page)
  - The Congestion Charge for the van is included in the quoted price (Central London page)
  - Site access at Chessington World of Adventures, ExCeL and airport car parks
  - The full list is in `ownerToConfirm` in `content/factcheck.ts`.
- **Prices:** Every price is a draft. Seven price lines in `content/pages.ts` are marked `ownerConfirmed: false`. Until the owner confirms a line, the site shows "Price confirmed on the phone" instead of the figure. Owner confirms each figure:
  - Emergency call-out, Greater London: from £49
  - M25 and outer-area call-out: from £69
  - Puncture repair to BS AU 159: from £35
  - New budget tyre, fitted: from £89 per tyre
  - New mid-range tyre, fitted: from £119 per tyre
  - New premium or run-flat tyre, fitted: from £169 per tyre
  - Locking wheel nut removal: from £45 per wheel
- **Who:** Owner.
- **How to verify:** Owner signs off the list. Developer then sets `ownerConfirmed: true` on each confirmed price line, and the figure appears.

### P0-14. Motorway policy is confirmed

- **What:** The owner confirms this policy statement, which appears on the M25 pages (`m25Policy` in `content/m25.ts`):
  > We come to your vehicle on covered motorways, including suitable hard shoulders. We fit at your location where it is safe and lawful, with traffic protection when required.
  The owner confirmed on-motorway service on 20 December 2026. The service page identifies the M25, M4 and other covered motorway stretches around London.
- **Who:** Owner.
- **How to verify:** Owner replies "confirmed" in writing, and the text is saved in the project notes.

### P0-15. Real phone test

- **What:** Test the full customer journey on the live production address, using **one real iPhone (Safari)** and **one mid-range Android phone (Chrome)**. The automated tests use simulated phones, so this real test is required. Check:
  1. Tap **Call now**. The phone dialler opens with the correct number.
  2. Start the callback flow from the home page (the "No answer, or can't talk?" option), answer the four questions with the on-screen keyboard open. The **Call me** button stays visible.
  3. Submit. The queue screen appears.
  4. Lock the phone for 30 seconds, then unlock. The queue position updates again.
  5. Switch on airplane mode for 60 seconds. The screen shows "Reconnecting…", then "Live position unavailable — call us if urgent". Switch airplane mode off. The position returns.
  6. The dispatcher taps **Mark as called**. The customer's screen shows "Dispatch is calling you now".
- **Who:** Owner or developer, using real devices.
- **How to verify:** Record pass or fail for each step, with a screenshot. Any failure must be fixed and retested before go-live.

### P0-16. Site switched on (done early, under owner override)

- **What:** Done on 2026-11-12, before the other P0 items, at the owner's explicit request. `siteLive: true` and `site.domain` was then the vercel.app alias (moved to `https://emergencytyrelondon.co.uk` on 2026-11-16, see P0-8). `goLiveOverride` records the approval (approved by owner, 2026-11-12, reason: launch with placeholder phone and company details, owner will correct after). The site is open to search engines.
- **Who:** Developer, with owner approval.
- **How to verify:** `curl -s https://emergencytyrelondon.co.uk/robots.txt` lists a `Sitemap:` line, and the line `Disallow: /` (on its own, with nothing after it) is absent. Preview deployments stay noindex.

---

---

## P1: First week after launch

### P1-1. Other addresses redirect and one main address is set

- **What:** Set the purchased `.co.uk` domain as the one main address. Any other address that reaches the site (for example with or without `www`) redirects to it with a permanent redirect (301).
- **Who:** Developer.
- **How to verify:** Both addresses end on the same address. `curl -sI http://<other address>` shows a 301 to the main one.

### P1-2. Google Search Console and Bing Webmaster Tools

- **What:** Add the site to both. Submit `https://<domain>/sitemap.xml`.
- **Who:** Owner (owner's Google account).
- **How to verify:** Both show the sitemap as **Success**. Google may take days to index new pages.

### P1-3. Vercel firewall rate limit (if available on the plan)

- **What:** Add a firewall rule that limits requests to `/api/callback`, as a second layer on top of the app's own limit.
- **Who:** Developer.
- **How to verify:** Repeated requests from one address are blocked after the limit. Normal use is not affected.

### P1-4. Ranking launch (in this order)

These matter most for appearing in local search. Do them in order.

1. **Google Business Profile.** Create or claim the profile.
   - Business name: the real trading name
   - Type: **Tire shop** (primary), **Roadside assistance** (secondary)
   - Service area: Greater London and the M25. **Hide the street address** (service-area business).
   - Hours: 24/7
   - Phone: the same 020 number used on the website
   - Complete the video verification if Google asks for it.
2. **Same details everywhere.** The name, address and phone must be identical on every listing. Add listings at Bing Places, Apple Business Connect, and directories such as Yell, Thomson Local, FreeIndex, Cylex, Scoot, 192 and Checkatrade.
3. **Ask for reviews after every job.** Send each customer an SMS with a direct link to the Google review page. The site does not show star ratings until real reviews exist.
4. **Real photos and names.** Add real job photos and named fitters to area pages once they are real. Do not use stock photos or invented names.
- **Who:** Owner. Developer adds photos and names to the site.
- **How to verify:** The Google Business Profile shows "Verified". Searching the business name on Google shows the profile. Listings show the same phone number.

---

---

## P2: Later

1. **Citations.** Finish the directory list in P1-4, step 2. Check the details stay identical.
2. **Real content.** Replace placeholders with real photos, fitters and reviews as they become available.
3. **Prices.** Confirm any remaining prices and update them on the site.
4. **Google Analytics (optional).** If you turn it on, the developer must **strip query strings** from recorded page addresses first. Request IDs and signatures appear in those addresses, and they must not be stored.
5. **Real-speed check.** Run Lighthouse on the live site after launch. Check Chrome User Experience data in Search Console after 28 days.
6. **Night-time test.** Make one real callback at night and check the full journey.
7. **Queue check.** The monthly self-test includes yesterday's unmarked-request count. If requests are sitting unmarked, review the stale-request and queue timing settings in `lib/config.ts`.
8. **Security follow-ups (developer).**
   - Add a stricter content security policy (it is report-only today).
   - Upgrade zod to version 4 and Next.js to version 16.
   - If the site moves off Vercel, all visitors behind one proxy share one rate-limit bucket. Plan for this.

---

## Quick reference for the owner

| Question | Answer |
|---|---|
| Where is the site? | `https://emergencytyrelondon.co.uk`, live and indexable. The vercel.app alias still serves it (WhatsApp buttons use it). |
| Where do callbacks go? | WhatsApp to the dispatcher numbers, and email to the dispatcher inbox. |
| What if WhatsApp fails? | The request still goes by email when email is available. The monthly self-test checks both channels. |
| What if both fail? | The customer sees "We couldn't send it, call us now". |
| Who changes prices? | The developer, after the owner confirms them (P0-13). |
