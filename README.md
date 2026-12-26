# Emergency Tyre London

A mobile tyre-fitting emergency site for London and the M25. It is built to rank in search for local terms (for example "mobile tyre fitting Barnet") and to take urgent callback requests.

For the go-live checklist for the business owner, see [GO-LIVE.md](GO-LIVE.md).

## What it does

- **Marketing pages.** Home, services, prices, safety, FAQ and contact, plus about 27 static or generated pages (area pages under `/mobile-tyre-fitting/{borough}`, M25 pages under `/emergency-tyre/m25/{range}`, service pages under `/services/{service}`).
- **Quick help and "Message our 24/7 team".** A chat-style flow (the route stays `/call-me-back`; the code and the WhatsApp template keep the `callback` name). A customer answers a few questions, and the app sends a callback request to the dispatcher by WhatsApp (WhatsApp Cloud API) and email (Resend).
- **Queue.** Optional. With Upstash Redis configured, requests get a shared FIFO position, and the customer sees a live countdown. Without Redis, the callback still goes out, but no position is shown.
- **Signed dispatcher links.** The WhatsApp message contains "Mark as called" and "No answer / cancel" links. They are signed with `QUEUE_SIGNING_SECRET`.
- **Monthly dispatch self-test.** `/api/dispatch-selftest` runs on the 1st of every month at 09:00 UTC through Vercel Cron (it can also be run by hand with the `CRON_SECRET` bearer token). It sends one test WhatsApp message and one test email to the dispatcher and reports failures.
- **Monthly site heartbeat.** `.github/workflows/monthly-heartbeat.yml` runs a read-only Playwright check of the live site (`e2e/heartbeat/`) plus `ops/smoke-test.sh` on the 1st of every month. It never submits a form, so it never pages the dispatcher. A failure opens (or comments on) a GitHub issue titled "Monthly heartbeat failed".

## Stack

| Part | Version or tool |
|---|---|
| Framework | Next.js 15.5.29 (App Router), Turbopack for dev and build |
| UI | React 19.1, Tailwind CSS 4 |
| Language | TypeScript 5.9 |
| Validation | zod 3 |
| Queue and rate limits | `@upstash/redis` (REST), optional |
| Hosting | Vercel, region `lhr1` (London) |
| Tests | Vitest (unit), Playwright (end-to-end), Lighthouse (performance and SEO) |

Node 24 (`.nvmrc`, `engines` in `package.json`; Vercel uses the same version).

## Local development

```bash
npm install
cp .env.example .env.local     # fill in only what you need; never commit .env.local
npm run dev                    # http://localhost:3000
```

- Without channel credentials, the callback runs in dev mode. It simulates a page and sends nothing.
- Pages are never indexable on `next dev`. `isIndexable()` is false unless you set `NEXT_PUBLIC_SITE_LIVE=1` (see "How indexing is gated").
- If `npm run typecheck` reports an error under `.next/types/`, delete the stale build output with `rm -rf .next` and run it again.

## Scripts

All scripts are defined in `package.json`.

| Command | What it does |
|---|---|
| `npm run dev` | Dev server with Turbopack |
| `npm run build` | Production build (webpack) |
| `npm run build:turbo` | Experimental Turbopack build (not used for production: its Google-font step fails intermittently in Next 15.5) |
| `npm run start` | Serves the last build |
| `npm run typecheck` | `tsc --noEmit` |
| `npm run lint` | ESLint, zero warnings |
| `npm test` | Unit tests (Vitest, `tests/**/*.test.ts`) |
| `npm run e2e` | Clean build, JS budget check, then all Playwright projects (`E2E_DEVICES=pr` runs only desktop, pixel-7 and degradation, as CI does on pull requests) |
| `npm run e2e:run` | Playwright only. Needs a build first. |
| `npm run check:js-budget` | JS budget check. Needs a build first. |
| `npm run lighthouse` | Clean build with `NEXT_PUBLIC_SITE_URL=http://localhost:3000`, then Lighthouse on `/` and `/mobile-tyre-fitting/croydon` (`LH_PROFILES=default` and `LH_SKIP_SEO=1` give the cheaper CI pull-request run) |
| `npm run check:go-live` | Go-live config gate (see below) |

Other commands (not in `package.json`):

```bash
# Send one test callback through the configured channels
npx tsx --env-file=.env.local scripts/send-test-dispatch.ts --base https://emergency-tyre-london.vercel.app
```

The test uses a request ID that is not in the queue. Its "Mark as called" link therefore shows "We no longer hold this job". That still proves the link, signature and confirm page work.

### Unit tests

- `npm test` runs Vitest. The tests use a local `redis-server` (if it is on `PATH`) behind an Upstash-REST shim, so the Lua queue scripts run against real Redis.
- If `redis-server` is missing and `UPSTASH_TEST_URL` is not set, the Redis-backed suites are skipped (`describe.skipIf`). The rest still run.
- Docker is not required. `docker-compose.test.yml` is an optional alternative.

### End-to-end tests

- `npm run e2e` builds the app, then Playwright starts four servers itself (see `playwright.config.ts`):
  - Redis shim on `:8079` with a control API on `:8078`
  - Stub WhatsApp and Resend server on `:4010` (`scripts/stub-channels.ts`)
  - App on `:3000` with dev mode and the stubs
  - App on `:3001` with no dev mode, no channels and no Redis (the "failed" path)
- Requires `redis-server` on `PATH`.
- Projects: `desktop` (1440x900), `iphone-13`, `iphone-15`, `pixel-7`, and `degradation`. Specs are in `e2e/specs/`.
- The iPhone projects run on Chromium with the iPhone device profile. WebKit cannot launch on the build host. `playwright.config.ts` switches to WebKit automatically when WebKit launches. Real-device checks are a go-live gate (see GO-LIVE.md).
- Workers are set to 1. All specs share one queue and one stub server.

### Lighthouse and JS budget

- `npm run lighthouse` runs 3 mobile runs and takes the median. It fails if performance is below 95, SEO below 100, accessibility below 95, or best practices below 95. It also fails if CLS is above 0.1 (`scripts/lighthouse.mjs`).
- `npm run check:js-budget` reads the build output. First-load JS for `/` must be at most 128 kB gzip. The quick-help island chunk must be at most 25 kB gzip (`scripts/check-js-budget.ts`).

## Environment variables

Copy `.env.example` to `.env.local` for local work. Set production values in the Vercel dashboard. Never put real values in the repo.

| Variable | Required | Purpose |
|---|---|---|
| `WHATSAPP_TOKEN` | For WhatsApp | System User permanent token |
| `WHATSAPP_PHONE_NUMBER_ID` | For WhatsApp | Dedicated Cloud API number ID |
| `WHATSAPP_DISPATCH_TO` | For WhatsApp | Dispatcher numbers, E.164, comma-separated |
| `WHATSAPP_TEMPLATE_NAME` | For WhatsApp | Callback template name (`callback_request`) |
| `WHATSAPP_TEMPLATE_LANG` | For WhatsApp | Template language (`en_GB`) |
| `WHATSAPP_ALERT_TEMPLATE_NAME` | For WhatsApp | Alert template name (`channel_alert`) |
| `RESEND_API_KEY` | For email | Resend API key |
| `DISPATCH_EMAIL_TO` | For email | Dispatcher email address |
| `DISPATCH_EMAIL_FROM` | For email | Sender address |
| `UPSTASH_REDIS_REST_URL` | Optional | Queue and shared rate limit. `KV_REST_API_URL` also works. |
| `UPSTASH_REDIS_REST_TOKEN` | Optional | Matches the URL above. `KV_REST_API_TOKEN` also works. |
| `QUEUE_SIGNING_SECRET` | Yes in production | At least 32 random bytes. Signs dispatcher links. |
| `IP_HASH_SALT` | Yes in production | Salt for hashing IP addresses in rate limits and logs |
| `CRON_SECRET` | Yes in production | Bearer token for `/api/dispatch-selftest` |
| `GOOGLE_PLACES_API_KEY` | Optional | Live Google reviews (`lib/google-reviews.ts`, refreshed daily). Also needs `site.google.placeId` in `lib/config.ts`. Unset, or any failure: the static snapshot in `lib/config.ts` shows. Restrict the key to the **Places API (New)** API only. It is used server-side, so it cannot use an HTTP-referrer restriction. |
| `ALLOWED_ORIGINS` | Optional | Extra allowed origins, comma-separated (local e2e only) |
| `CALLBACK_DEV_MODE` | No (default `0`) | `1` enables simulated callbacks for local `next start`. Refused on Vercel production. |
| `NEXT_PUBLIC_SITE_LIVE` | No (default `0`) | Build-time indexing override. Honoured only when `VERCEL_ENV` is unset (local builds). |
| `NEXT_PUBLIC_SITE_URL` | No | Local Lighthouse build only. Ignored when `VERCEL_ENV` is set. |
| `WHATSAPP_API_BASE` | No | Test seam for `scripts/stub-channels.ts`. Ignored on Vercel. |
| `RESEND_API_BASE` | No | Test seam for `scripts/stub-channels.ts`. Ignored on Vercel. |

Vercel also sets `VERCEL_ENV` and `VERCEL_URL`. The app reads them. You do not set them.

### Environment scoping

WhatsApp, Resend and Upstash variables must exist only in the **Production** environment in Vercel. Preview deployments are reachable by anyone with the URL. If a preview holds the production dispatch credentials, it can page the real dispatcher. Either scope these variables to Production only, or turn on Vercel Deployment Protection for previews. The security review (`.omc/artifacts/security/review-r1.md`, finding 4) requires one of the two.

## CI/CD

GitHub Actions, free tier only. Full rules, job graph and minute budget: [CONTRIBUTING.md](CONTRIBUTING.md).

| Workflow | When | What |
|---|---|---|
| `ci.yml` (**Quality gate**) | Every pull request and push to `main`; by hand | Pull requests: `checks` (lint, types, forbidden text, unit tests + coverage, go-live config, ShellCheck, npm audit, gitleaks, Semgrep) and `e2e` (production build, host routing via `ops/host-check.sh`, JS budget, Playwright desktop/pixel-7/degradation, Lighthouse). `main` and manual runs: one lean `main` job (lint, types, text, unit, npm audit, gitleaks, Semgrep, build, E2E smoke, SonarQube, indexable build, live SEO spec, full Lighthouse). |
| `deploy.yml` | The Quality gate passed on a push to `main`; by hand on `main` | Vercel CLI prebuilt deploy of exactly that commit (only while it is the tip of `main`), then the smoke check. By hand: redeploys the tip of `main` if it has a green gate run |
| `post-deploy.yml` | After each deploy, daily 06:15 UTC, by hand | `ops/smoke-test.sh` in both modes (curl only): `SMOKE_MODE=alias` on the production alias, `SMOKE_MODE=site` on the custom domain |
| `e2e-full.yml` | Mondays 04:00 UTC, by hand | Every Playwright device project |

- Production changes **only** through `deploy.yml`, the only workflow that holds `VERCEL_TOKEN`. The Free plan has no branch protection on a private repository, so the deploy workflow is the lock against mistakes: it deploys only commits whose Quality gate passed on `main`.
- CI makes no preview deployments. For a preview, run `vercel deploy` locally from your branch.
- Enable the pre-push hook once per clone: `npm run setup:hooks`. Pushing `main` then runs `npm run ci:fast` first.
- Health check for uptime monitors: `GET /api/health` returns `{"ok":true,"version":"<commit>","redis":"up|down|unconfigured"}`, never cached. `version` is `APP_COMMIT_SHA`, inlined at build time (`next.config.ts`), else `local`. The Redis state is cached for 30 seconds per instance.

| Command | What it does |
|---|---|
| `npm run lint` | ESLint 9 (Next core-web-vitals + TypeScript), zero warnings |
| `npm run check:text` | Forbidden-text guard (`scripts/check-forbidden-text.mjs`): TODO/FIXME in shipped code, rating schema, the placeholder number outside `lib/config.ts`, AI attribution lines |
| `npm run test:coverage` | Unit tests with coverage thresholds (`vitest.config.ts`) |
| `npm run ci:fast` | lint + typecheck + check:text + unit tests (the pre-push hook) |
| `[SMOKE_MODE=alias] sh ops/smoke-test.sh [url]` | Read-only smoke check of a deployed site: `site` (default, the custom domain) or `alias` (the vercel.app alias) |
| `sh ops/host-check.sh [url]` | Host routing against a local `next start` (default `http://localhost:3100`): alias 308, noindex on other vercel.app hosts |

## Deploy

Production deploys automatically from `main` after the Quality gate passes (above). From the app root:

```bash
vercel          # preview deployment (the way to get a preview; CI makes none)
```

Production by hand only when Actions cannot run (for example the free minutes ran out): follow "If the free minutes run out" in CONTRIBUTING.md (clean `main`, `npm run e2e`, then the prebuilt deploy with `APP_COMMIT_SHA`), and say so in the team chat.

- The Vercel project has no Git integration (`"git": {"deploymentEnabled": false}` in `vercel.json`, which also sets `"installCommand": "npm ci"`). GitHub Actions deploys with the CLI (`vercel pull`, `vercel build --prod`, `vercel deploy --prebuilt --prod`).
- Vercel project: `emergency-tyre-london`, team "SK's projects".
- Preview deployments have no WhatsApp or Resend credentials by default. The callback then returns 502 and the page shows the "We couldn't send it, call us now" state. That is the expected preview behaviour.
- Domain changes and DNS are done by a person at go-live. Agents do not deploy or promote to production by hand.
- `vercel.json` sets region `lhr1` and two cron jobs: `/api/dispatch-selftest` at `0 9 1 * *` (09:00 UTC on the 1st of each month) and `/api/contact-report` at `0 8 * * 1` (Mondays 08:00 UTC: emails the week's website contacts by type and visit source, plus job alert steps from `evj:{yyyymmdd}:{called|cancelled|tracking|done}`). Vercel sends `Authorization: Bearer $CRON_SECRET` itself.

### Production alias

The site's public address (`site.domain`) is `https://emergencytyrelondon.co.uk` (DNS in Cloudflare, records DNS-only; `www` redirects to the bare domain). `https://emergency-tyre-london.vercel.app` is the stable production alias and still serves the site. The WhatsApp "Mark as called" button URLs point at this alias, not at the custom domain (`site.templateBaseUrl` in `lib/config.ts`). Deployment Protection must be off for that alias, or the dispatcher's links return 401. GO-LIVE.md has the check.

On the alias, every page 308s to the custom domain (`next.config.ts`, host derived from `site.templateBaseUrl`); `/q/*`, `/api/*`, `/_next/*` and `/_vercel/*` are served in place so the WhatsApp links and assets keep working. Every other `*.vercel.app` host (per-deployment and branch URLs) sends `X-Robots-Tag: noindex`.

## How indexing is gated

Search engines see the site only when `isIndexable()` returns true. It is defined in `lib/config.ts`.

- On Vercel, it is true only for `VERCEL_ENV=production` **and** `site.siteLive: true`. Previews are always noindex.
- Off Vercel (local builds), it is true if `site.siteLive` is true or `NEXT_PUBLIC_SITE_LIVE=1`.
- `app/robots.ts` disallows all crawling when it is false. The same flag controls the `X-Robots-Tag` header and the robots meta tag.
- `site.siteLive` is `true`: the site is live and indexable in production (switched on 2026-11-12 at the owner's request). Pages that must never be indexed (`/call-me-back`, `/q/*`) always send `noindex`.
- `GO_LIVE=1 npm run check:go-live` reports a placeholder business name, phone or domain (the vercel.app address counts as not the custom domain), a `QUEUE_SIGNING_SECRET` shorter than 32 bytes and unchecked area pages. It fails on them unless `goLiveOverride` in `lib/config.ts` is set (it is, today): then each is printed as a warning and the check exits 0. Set `goLiveOverride` to `null` to restore the strict gate.

**Fact-check gate:** without the override, `check:go-live` fails while any area or M25 page still has `factChecked: null`, so a page with unverified roads or landmarks cannot go live.

## Project layout

```
app/                  Next.js routes (pages, API routes, robots, sitemap, metadata images)
  api/callback/       POST callback request (validation, rate limit, channels)
  api/queue/          Queue poll, customer self-removal, and signed action links
  api/dispatch-selftest/  Monthly channel self-test (Vercel Cron; also runnable by hand)
  api/health/         Uptime probe
  q/[id]/[action]/    Confirm pages the dispatcher's signed links redirect to
  call-me-back/      Callback form (also works without JavaScript)
components/           UI: home, layout, quick-help (chat), callback, cta, seo, content
content/              All page copy and local facts (see below)
lib/                  Config, queue, rate limit, signing, origin checks, delivery channels
  delivery/           WhatsApp, email, alerts, circuit breaker
scripts/              check-go-live, send-test-dispatch, stub-channels, lighthouse, JS budget, forbidden text, audit
ops/                  smoke-test.sh (post-deploy and daily check), host-check.sh (CI host routing)
.github/              Workflows, Dependabot, PR template, CODEOWNERS
.githooks/            pre-push hook (npm run setup:hooks)
tests/                Vitest unit tests
e2e/                  Playwright specs, fixtures and helpers, Redis and stub servers
.omc/                 Planning and review artifacts (not shipped)
```

## Where the content lives

| File | Contains |
|---|---|
| `lib/config.ts` | Business facts (name, phone, domain), queue tuning, `siteLive`, `GO_LIVE_REQUIRED` |
| `content/areas.ts` | Area pages (boroughs and hubs), with ETA text and `factChecked` |
| `content/m25.ts` | M25 range pages, `m25Policy` (the motorway policy text), `factChecked` |
| `content/services.ts` | Service pages (puncture, run-flat, locking wheel nut, TPMS, and so on) |
| `content/pages.ts` | Home, prices, safety, FAQ and contact copy. Prices live here (`ownerConfirmed` flag). |
| `content/factcheck.ts` | Fact-check worksheet: every local road, landmark and claim, with source and status. Also `ownerToConfirm`, the list of business facts the owner must confirm. |
| `content/types.ts` | Types for all of the above |

Area and M25 pages have `factChecked: null` until someone confirms them. Prices with `ownerConfirmed: false` show "Price confirmed on the phone" instead of the figure.

## Callback flow (short version)

1. The customer submits `POST /api/callback`. The request is validated (zod), checked for honeypot, origin and rate limits, and hashed for logs.
2. With Redis configured, the request is added to the queue first. Its position is calculated.
3. The request is sent to WhatsApp (`callback_request` template) and email, in parallel. The WhatsApp message includes the queue position.
4. The response includes `mode` (`paged`, `email_only`, `dev`, or `failed`), a `deadline` and `serverNow`.
5. The dispatcher taps "Mark as called" or "No answer / cancel" in WhatsApp. The link goes to `/api/queue/{id}/{action}?sig=...`, which checks the signature and redirects to the confirm page `/q/{id}/{action}`. Only a valid signature updates the queue.

If the WhatsApp channel fails, the request still goes by email. If both fail, the response is 502 and the customer sees the call-us state.

A paging circuit breaker limits WhatsApp pages to 60 per 10 minutes across all customers. Above that, requests go by email only, and one `channel_alert` goes to the dispatcher per window.

## Known gaps

- The optional third WhatsApp template, `paging_paused`, is not wired up. The circuit-open alert uses `channel_alert` with the message in its `{{1}}` parameter (`lib/delivery/circuit.ts`).
- Content Security Policy is report-only. Enforcing it is a follow-up.
- Upgrades planned after launch: zod 4, and Next 16.
- Without Redis, rate limits are kept in memory per instance (best effort). Self-hosting behind one proxy means all visitors share one IP rate-limit bucket.
- Conversion measurement: the team is on Vercel Hobby (no Web Analytics custom events), so a successful callback logs `callback_submit` (Vercel runtime logs) with the source page path and `utm_source`/`utm_medium`/`utm_campaign` from a same-origin `Referer`. No phone, name or location; no client JS.
  - Click counts (indicative): an inline ~0.4 kB listener plus the callback island send `navigator.sendBeacon` to `POST /api/event` on `tel:` (never 999), WhatsApp, email and "Message the team" taps and successful callback submits (JS-submitted only), with one word for the visit source (`from`: ad, search, ai, social, referral, site, direct; counted in `evs:{yyyymmdd}:{type}:{from}`). The route keeps Upstash counters `ev:{yyyymmdd}:{type}:{path}` (UTC day, TTL 90 days, unknown paths -> `/other`) under a global cap of 5,000 events/day, with per-IP limits of 20 per 10 min and 200 per UTC day (plus a per-instance memory pre-limit and a per-instance "cap reached today" memo so an exhausted day costs no Redis calls). No raw IP; hashed rate-limit key TTL 600s; no user agent, no cookies, and the site phone number is never swapped for a tracking number. Read them with `npx tsx scripts/report-events.ts [days]` (needs the Upstash URL; uses `UPSTASH_REDIS_REST_READONLY_TOKEN` / `KV_REST_API_READ_ONLY_TOKEN` when set, else the normal token). Bots and blocked beacons are not filtered, so treat counts as directional. Phone calls are also counted by Google Business Profile call metrics.
  - Google Ads call/WhatsApp events: once a visitor has accepted measurement and gtag has loaded, GA4 receives `call_click` (tap on the business `tel:` number outside forms/dialogs; optional coarse `link_location` from header/nav/main/footer) and `whatsapp_click` (wa.me / api.whatsapp.com tap; may also carry `link_location: dialog`) via `lib/ga-events.ts`, so they can be marked as GA4 key events and imported into Google Ads. `call_click` is the single call conversion (`tel_click` is retired). Before the cookie notice is answered, contact taps alone load gtag with every consent flag denied and send a cookie-free signal (chat contacts wait in page memory until the chat closes); everything else is consent-gated (nothing is sent after rejection, while private callback fields are mounted, or on `/q/`, `/drive/`, `/track/`), carry no phone number, form field or query string, and leave the `/api/event` beacon unchanged. Callback submits are counted only by that beacon: Google never runs beside the private callback fields.
  - Consent Mode v2: Accept grants `ad_storage`, `analytics_storage` and `ad_user_data` (so Ads can use GA4 conversions) and keeps `ad_personalization` denied with `allow_ad_personalization_signals: false` (no remarketing). Ad attribution: on the landing page only `gclid`, `gbraid`, `wbraid` and `utm_source/medium/campaign` are kept in the URL Google sees (the adapter `replaceState`s the rest away before loading gtag; `landingSearch` in `lib/google-measurement.ts`). The first `page_view` is the stream's Enhanced Measurement hit, which ignores `send_page_view:false` and reads the document URL, so we send no explicit first hit (that duplicated every page view and leaked query strings). Required GA4 stream setting: Enhanced Measurement "Page views" ON with its sub-option "Page changes based on browser history events" OFF (GA4 cannot turn Page views off on its own, so Enhanced Measurement owns the landing page_view and our explicit page_view on client navigation stays; switching history events on would double-count client navigations). Form interactions and Site search should stay OFF. gtag is not loaded on a document whose same-origin referrer is a private path or carries a query string (`referrerBlocksLoad`), and `/track/*` sends `Referrer-Policy: no-referrer`; the Leaflet tile layer sets `referrerPolicy: 'origin'` so OpenStreetMap tiles still load.
  - UTM tags only survive a submit from the page the visitor landed on: they are read from that page's URL, so navigating to another page first (or the no-JS `/call-me-back` form) loses them; the source page path is still logged.
- Google Analytics (`site.analytics.ga4Id`, GA4 `G-X63WKKNPKR`) is on. `site.analytics.askConsent` decides how it starts: `true` shows the Accept/Reject notice and gtag loads only after Accept; `false` (since 2026-12-26, owner decision) shows no notice and gtag loads with cookies from the first page unless the visitor chose Reject, now or earlier, under Cookie preferences in the footer. Either way it runs on public pages only, with query strings stripped (request IDs and signatures appear in them). The quick-help sheet opens for every visitor whatever the cookie choice; if gtag is already running in the document, the launcher reloads the page on `#help` so the sheet opens without it. Google is never begun while the sheet's private fields are mounted (same-tab or cross-tab accept is held until the sheet closes; `lib/measurement-gate.ts`). While measurement is enabled the sheet is unmounted when it closes, so an unsubmitted draft and the live queue polling are dropped on close (a stored submitted session is restored on reopen); that is the privacy trade-off. `e2e/specs/measurement-enabled.spec.ts` covers this.
