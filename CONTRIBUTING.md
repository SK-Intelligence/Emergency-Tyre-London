# Contributing to Emergency Tyre London

Everything reaches customers the same way. Nothing is pushed straight to `main`.

1. **Branch** from `main`: `git switch -c short-description main`.
2. **Check locally**: `npm run ci:fast` (lint, types, forbidden text, unit tests). For page, layout or callback-flow changes also `npm run e2e` (needs `redis-server` on `PATH`), and `npm run lighthouse` for anything that changes what loads on `/` or an area page.
3. **Open a pull request** into `main` and fill in the checklist. The **Quality gate** workflow runs every check. Both jobs must be green; a red job means the change is not ready. If the `VERCEL_TOKEN` secret is set, the PR also gets a preview link in a comment (Vercel login required, noindex, no dispatch channels).
4. **Merge** the pull request into `main` (squash). The Quality gate runs again on `main`, and when it passes `deploy.yml` deploys exactly that commit to production and runs the smoke check.

## Why these locks

The GitHub organisation is on the Free plan, so the private repository cannot have branch protection or required checks. Instead:

- **Production deploys only from CI.** `.github/workflows/deploy.yml` runs when the Quality gate completes, and deploys only if it passed on a push to `main`, deploying the exact commit the gate checked. A red gate never reaches customers. The Vercel project has no Git integration, so pushing does not deploy by itself.
- **A committed pre-push hook** blocks pushing `main` when `npm run ci:fast` fails. Enable it once per clone: `npm run setup:hooks`.
- **This file is the rule:** pull requests only. A direct push to `main` still runs the full gate before anything deploys, but it skips review.
- `CODEOWNERS` requests a review from @SameerG-sk on every pull request.

## Workflows and job graph

```
pull_request ─► Quality gate (ci.yml)
                ├─ checks  (lint, types, forbidden text, unit + coverage, go-live config,
                │           ShellCheck, npm audit, gitleaks, Semgrep)
                │    └─ preview  (same-repo PRs, only if VERCEL_TOKEN is set)
                └─ e2e     (build, JS budget, built-page text check, Playwright desktop +
                            pixel-7 + degradation, Lighthouse default profile without SEO)

push main ────► Quality gate (ci.yml): checks ∥ e2e (+ indexable build, live SEO spec, full
                Lighthouse), then sonarqube (needs checks)
                   │ completed + success
                   ▼
                Deploy (deploy.yml): vercel pull → vercel build --prod → vercel deploy --prebuilt --prod
                   └─ smoke (post-deploy.yml): ops/smoke-test.sh, expects the new commit in /api/health

daily 06:15 UTC ─► Live site smoke check (post-deploy.yml) against the production alias
Mondays 04:00 UTC ► E2E full device matrix (e2e-full.yml): all five Playwright projects
```

## Actions minutes budget

The organisation has **2,000 free private-repository minutes a month, shared with Maseed Rice** (about 37 minutes per Maseed run). GitHub bills each job separately and rounds each one up to the whole minute, so the cost of a run is the **sum of its job durations**, not the wall-clock time.

Estimates (ubuntu-24.04, warm npm and Playwright caches):

| Run | Jobs | Billable minutes |
|---|---|---|
| Pull request | checks ~5, e2e ~10, preview ~1 (when the token exists) | **~15** |
| Push to `main` (merge) | checks ~5, e2e ~13, sonarqube ~5 | ~23 |
| Deploy + smoke | deploy ~4, smoke ~1 | ~5 |
| Daily smoke | smoke ~1 | ~30 a month |
| Weekly full device matrix | e2e ~10 | ~45 a month |
| Docs-only change (`*.md`, `.omc/`) | none (path filter) | 0 |

So one merged pull request costs about 45 minutes end to end (PR run + `main` run + deploy), plus a fixed ~75 a month for the scheduled checks. Re-pushing to an open pull request cancels the run in progress, but every push still starts a new one: batch fixes before pushing. The first run after a lockfile change is about 2 minutes slower (cold caches).

What is deliberately **not** on every pull request, to stay inside the budget:

- **WebKit / real Safari**: never in CI (browser download and system libraries cost minutes; WebKit cannot launch on the build host either). The iPhone projects run on Chromium with the iPhone descriptor. Real-device checks are a GO-LIVE.md item.
- **iPhone 13 / iPhone 15 projects**: weekly in `e2e-full.yml`, or run it by hand (Actions → E2E full device matrix → Run workflow) before merging a phone-layout change.
- **SonarQube**: push to `main` and manual runs only. Its container takes ~5 minutes to start.
- **The indexable build** (second `next build`), the live SEO spec, Lighthouse's SEO category and its Moto G profile: push to `main` and manual runs only. Pull requests run Lighthouse's default mobile profile on the normal build, which has the same pages and scripts.

Where the e2e minutes go: most of the Playwright time is the queue specs waiting on real countdown and poll timers (desktop ~4 minutes), not CPU, so a faster runner would not shorten it.

## Dependency updates (Dependabot)

Dependabot opens a pull request when a security advisory affects a dependency (Dependabot security updates, on in the repository's Code security settings). Routine version updates are off (`open-pull-requests-limit: 0` in `.github/dependabot.yml`) because each pull request costs a Quality gate run. Security pull requests run the full Quality gate like any other. **Merge when green**; a red one needs a look (for a major version, read its changelog first).

`npm audit` fails the gate on any high or critical advisory not listed in `AUDIT_ALLOW` in `ci.yml`. Each allowed advisory has a comment saying why it cannot be exploited here; remove it as soon as a fix ships.

## Rules that fail the build

- `scripts/check-forbidden-text.mjs` (`npm run check:text`, and `--built` on the build output): no TODO/FIXME in `app`, `components`, `lib`, `content`; no rating schema in `lib` or `content`; the fictional placeholder number only in `lib/config.ts` (tests may assert on it); no AI attribution lines anywhere.
- Coverage thresholds in `vitest.config.ts`. Raise them as coverage grows; never lower them without saying why in the PR.
- The JS budget (`scripts/check-js-budget.ts`) and Lighthouse thresholds (`scripts/lighthouse.mjs`).
- The indexing gate: `isIndexable()` in `lib/config.ts` is the only switch. `GO_LIVE=1 npm run check:go-live` must pass before `site.siteLive` is set to `true` (GO-LIVE.md).

## Commits

Plain, descriptive messages. No AI or tool attribution trailers.
