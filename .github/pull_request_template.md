## What and why

<!-- One or two sentences. Link the request or issue. -->

## Checklist

- [ ] Branched from `main`; this PR targets `main`. Nothing is pushed straight to `main`.
- [ ] **Quality gate** is green (both jobs: lint/types/unit/security, and build/E2E/Lighthouse)
- [ ] `npm run ci:fast` passes locally; for page or flow changes also `npm run e2e`
- [ ] **Indexing gate untouched**, or changed on purpose and explained below: `isIndexable()` in `lib/config.ts` is still the only switch for robots.txt, the robots meta tag and `X-Robots-Tag`, and `site.siteLive` is unchanged unless this is the go-live PR
- [ ] **Phone first**: checked at 390px and 1440px (screenshots below); primary actions in thumb reach, tap targets at least 48px
- [ ] **Honest reassurance** (plan Principle 4): the UI promises nothing the back end did not do. No countdown unless the page was accepted, no queue position without the real queue, failure says so and puts Call now first
- [ ] **No placeholder leaks**: the fictional phone number lives only in `lib/config.ts`; unset optional facts are hidden, never shown as placeholders; no rating or review markup without real reviews
- [ ] **Go-live gate**: new area or M25 pages start with `factChecked: null`; `GO_LIVE=1 npm run check:go-live` prints warnings (exit 0) while `goLiveOverride` is set, and fails on them once it is `null`
- [ ] No secrets, tokens or real customer data in the code, tests or screenshots

## Screenshots / notes for release
