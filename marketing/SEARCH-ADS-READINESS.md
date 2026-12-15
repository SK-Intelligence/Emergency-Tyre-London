# London emergency tyre search and advertising readiness

Prepared 16 November 2026. Public trading name confirmed by the owner: 247 Emergency Tyres London; Google account: help@emergencytyrelondon.co.uk. Campaign assets are drafts only: nothing in this pack activates ads, sets a budget or spends money. CSVs are review worksheets, not a promise of compatibility with every version of Google Ads Editor.

## Organic search foundation

The homepage targets emergency tyre fitting in London. The service and coverage hubs link to substantive service, London-area and M25 guides. Borough pages carry individually sourced local information, not place-name substitutions. Existing titles, one-H1 checks, canonical URLs, crawl rules, sitemap, breadcrumb/FAQ consistency, noindex private routes, mobile layout and JS budgets are tested in the repository. Real company identity is disclosed; the registered office is legal correspondence, not a customer-facing garage, and is not inserted as a storefront in LocalBusiness markup. No review stars, fictional reviews or unsupported prices are added.

Submit https://emergencytyrelondon.co.uk/sitemap.xml after verifying the domain in Search Console. Inspect homepage, one service, each new borough and one M25 range. Check indexing exclusions and actual query/page impressions, clicks, CTR and average position. Lab Lighthouse scores do not prove field Core Web Vitals or a ranking position. Monitor real LCP, INP and CLS when sufficient field data exists. Use meaningful dates only when content changes.

Create or claim one genuine service-area Google Business Profile using the real public trading identity, verified working phone and accurate hours/service areas. Hide the address if customers cannot visit. Add genuine fitter/van/work photos with permission; request honest reviews from real customers. Never create a profile at each borough or use the registered office to imply a garage. Link genuine profiles into sameAs only after verification. Local ranking depends on relevance, distance and prominence; no ranking position is guaranteed.

## Paused campaign structure

The owner prioritised motorway and similar emergency locations on 16 November 2026. Prepare motorway-led keyword and landing-page tests first, subject to the launch gates below; no campaign is activated by this priority.

`search-keywords-draft.csv` maps 27 ad groups and 114 exact/phrase keyword rows to existing canonical pages. Start with the highest-priority groups within the owner-approved budget rather than fragmenting a small budget across all groups. Review real Keyword Planner/account data before deciding allocation; this pack invents no CPC, search-volume or lead forecast.

- London emergency call-out intent → homepage.
- Mobile fitting London intent → coverage hub.
- Borough-specific emergency/mobile fitting → the matching borough or area page.
- Puncture repair and locking wheel nut intent → the matching service page.
- **Owner priority: motorway and motorway-approach intent.** A separate paused campaign and three ad groups lead the draft keyword sheet; their landing pages explain safety and suitable meeting places. M25 campaigns remain held until motorway business policy and safe meeting arrangements are confirmed. No live-lane tyre work is advertised.

Use responsive Search ads plus a verified working call asset. New call-only ad creation ended in February 2026. Use the final canonical .co.uk URL to avoid unnecessary redirects. Initially use presence targeting for people in or regularly in London, with explicit review of boundary/commuter coverage. Start with Google Search; review Search Partners separately. Keep Display expansion and audience expansion out of the initial controlled search test. Ad schedule and call asset hours must match actual dispatcher availability.

`responsive-search-assets-draft.csv` contains length-checked headlines (<=30 characters) and descriptions (<=90). Adapt text to each group and landing page; do not advertise repair in a replacement-only group. No price, cheapest/best guarantee, fabricated rating or numerical arrival promise appears in these drafts. Owner-confirmed London timing remains separate from M25 timing on the site. Review ad combinations for sense and relevance before upload.

`negative-keywords-draft.csv` is a starter review list. Do not apply all negatives blindly: vehicle types are excluded only while their service is unconfirmed. Google negative matching does not automatically cover all close variants, so review singular/plural and actual search terms. Avoid broad negatives such as tyre, repair, cheap, free or near me that can remove genuine emergency demand. Review search terms daily during the initial launch and then on an evidence-based schedule.

## Conversion and consent contract

A telephone tap is secondary intent, not a connected call or completed job. Configure Google call reporting/call conversions using a verified number and a business-chosen minimum duration. Confirm tracking-number routing and a real handset test before using call conversions as a primary bidding goal. Do not substitute the site's fictional placeholder into a call asset.

A callback conversion is counted once only after the backend confirms acceptance through an available delivery channel. Failed forms, button taps, duplicate success views and retries are not conversions. Do not send queue tokens or dispatcher links as transaction IDs. The server currently logs accepted callback submissions without customer details; production channels are not configured, so callback conversion activation remains blocked. The optional frontend Google integration must not manufacture callback success events.

Google measurement stays disabled without real account IDs and an explicit account-review switch. Before enabling, keep GA4 Enhanced Measurement "Page views" ON with "Page changes based on browser history events" OFF (the site relies on the stream for the landing page_view and sends its own page_view on client navigation; history events ON would double-count), keep Form interactions and Site search OFF, disable the other automatic events where possible and automatic form/user-provided-data collection, and disable automatic enhanced-conversion capture in Ads. Use basic Consent Mode: no Google requests before a positive visitor choice, with ad_storage, analytics_storage, ad_user_data and ad_personalization denied by default. The measurement choice enables analytics storage, advertising measurement storage and ad_user_data (needed for Ads conversion measurement); personalisation stays denied. Provide equally accessible accept/reject and a way to withdraw. Consent choice storage (including a choice-only opt-out cookie and a withdrawal URL marker when persistence fails) is essential preference storage; campaign attribution storage must not precede the relevant consent.

Only allowlisted public routes may trigger measurement. Manual page/event payloads use canonical public paths with no query, hash or customer referrer. Never send phone, registration, precise location, address, free text, queue/confirmation URLs or operational credentials to Google. Scrubbed manual payloads do not guarantee that automatic account-side features cannot collect data: account review plus Tag Assistant and browser network inspection are mandatory before activation. Verify no tag requests when denied and no private-page or callback-form customer data when granted. Do not enable session replay or automatic customer-data scraping.

For attribution QA, open the alias and www landing URLs with `?gclid=TesTER-123&utm_source=google&utm_medium=cpc&utm_campaign=london-emergency` and confirm case and value survive every redirect to the canonical page. Canonical tags must still omit tracking queries. Do not remove click IDs at ingress. Preserve attribution across the callback journey only through a reviewed consent-aware design; do not claim current server UTM logs provide complete Ads attribution. Validate attribution before bidding on primary conversions.

## Launch gates and account actions

1. Replace the owner-deferred phone with the real number; test every call button and the verified call asset.
2. Configure production Redis/queue and dispatcher channels in the correct business accounts; prove a callback reaches the dispatcher and the customer sees the true state. No real test messages are sent without explicit instruction.
3. Connect the correct Search Console, Business Profile, Google Ads and GA4 accounts. Confirm property ownership and submit/inspect the sitemap. Add actual Ads conversion IDs/labels and account-reviewed measurement settings only after verification.
4. Confirm privacy disclosure, consent behavior, no-PII network audit, qualified call counting and deduplication. Verify synthetic GCLID redirect behavior and end-to-end attribution.
5. Approve daily budget, bidding/primary goals, service hours, targeting, exclusions and final ad combinations. Keep campaign status Paused until these checks pass.
6. Launch only after explicit campaign-spend approval. Monitor delivery failures, missed calls, actual qualified leads, spend and cost per qualified lead; do not optimise merely to telephone taps.

## Primary evidence

- Google Search doorway policies: https://developers.google.com/search/docs/essentials/spam-policies#doorway-abuse
- Titles: https://developers.google.com/search/docs/appearance/title-link
- Sitemaps: https://developers.google.com/search/docs/crawling-indexing/sitemaps/build-sitemap
- Search Console: https://developers.google.com/search/docs/monitor-debug/search-console-start
- Core Web Vitals: https://developers.google.com/search/docs/appearance/core-web-vitals
- Business Profile guidelines/local ranking: https://support.google.com/business/answer/3038177 and https://support.google.com/business/answer/7091
- LocalBusiness requirements: https://developers.google.com/search/docs/appearance/structured-data/local-business
- Call asset transition: https://support.google.com/google-ads/answer/16619010
- Landing page experience: https://support.google.com/google-ads/answer/6167118
- Location targeting: https://support.google.com/google-ads/answer/9376662
- Calls and lead counting: https://support.google.com/google-ads/answer/6100664 and https://support.google.com/google-ads/answer/3438531
- Consent: https://developers.google.com/tag-platform/security/guides/consent and https://www.google.com/about/company/user-consent-policy/
- PII: https://support.google.com/analytics/answer/6366371
- GCLID testing: https://support.google.com/analytics/answer/13367418
