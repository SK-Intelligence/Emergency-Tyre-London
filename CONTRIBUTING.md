# Contributing to Emergency Tyre London

Everything reaches customers the same way. Nothing is pushed straight to `main`.

1. **Branch** from `main`: `git switch -c short-description main`.
2. **Check locally**: `npm run ci:fast` (lint, types, forbidden text, unit tests). For page, layout or callback-flow changes also `npm run e2e` (needs `redis-server` on `PATH`), and `npm run lighthouse` for anything that changes what loads on `/` or an area page.
3. **Open a pull request** into `main` and fill in the checklist. The **Quality gate** workflow runs every check. Both jobs must be green; a red job means the change is not ready.
4. **Preview, if you need one**: from your branch, run `vercel deploy` locally (your own Vercel login, preview environment: Vercel login required to view, noindex, no dispatch channels) and paste the URL into the PR. CI does not make previews: that would hand the team-wide Vercel token to every pull request's workflow.
5. **Merge** the pull request into `main` using a merge commit from the linked release account described below. A lean Quality gate runs on `main`, and when it passes `deploy.yml` deploys exactly that commit to production and runs the smoke check.

## Why these locks

The GitHub organisation is on the Free plan, so the private repository cannot have branch protection or required checks. Instead:

- **Production deploys only from CI.** `.github/workflows/deploy.yml` runs when the Quality gate completes, and deploys only if it passed on a push to `main`, deploying the exact commit the gate checked, and only while that commit is still the tip of `main` (re-running an old green run cannot roll production back). The exception: if the only newer commits touch files the gate ignores (docs, `.omc/`), the tested commit still deploys, since it is the code that would ship anyway (`ops/only-ignored-changes.sh`). If newer commits change code, the deploy is skipped and the newer commit deploys after its own gate. The Vercel project has no Git integration (`"git": {"deploymentEnabled": false}` in `vercel.json`), so pushing does not deploy by itself.
- These locks guard against **mistakes**. They do not stop someone with write access, who can push to `main` or edit a workflow; keep write access to the people who deploy.
- **A committed pre-push hook** blocks pushing `main` when `npm run ci:fast` fails. Enable it once per clone: `npm run setup:hooks`.
- **This file is the rule:** pull requests only. A direct push to `main` still gets the `main` gate (all static and security checks, smoke-level E2E, Lighthouse, SonarQube) but not the full E2E suite or review.
- `CODEOWNERS` requests a review from @SameerG-sk on every pull request.

## Redeploying

- **Re-run a red gate on `main`** (Actions → the run → Re-run failed jobs). When it turns green, the deploy follows automatically.
- **Redeploy the tip of `main`** (for example after a docs-only push, which skips the gate, or to restore production after a manual deploy): Actions → Deploy → Run workflow on `main`. It deploys only if that commit has a successful Quality gate run; for a docs-only commit, first run Actions → Quality gate → Run workflow on `main`.
- **Use a merge commit for releases.** Sign in to GitHub as the Vercel owner's linked account before merging to `main`, so the merge commit is attributed to the release account. The deploy workflow checks this author before uploading. The default release account is `SameerG-sk`. Update the `VERCEL_RELEASE_GITHUB_LOGIN` repository variable if the project moves to a different owner account.
- **SonarQube before merging**: Actions → Quality gate → Run workflow on your branch runs the `main` profile (including SonarQube) on it. It never deploys.
## Workflows and job graph

```
pull_request ─► Quality gate (ci.yml)
                ├─ checks  (lint, types, forbidden text, unit + coverage, go-live config,
                │           ShellCheck, npm audit, gitleaks, Semgrep)
                └─ e2e     (build, host routing, JS budget, built-page text check, Playwright desktop +
                            pixel-7 + degradation, Lighthouse default profile without SEO)

push main ────► Quality gate (ci.yml), one job "main": lint, types, forbidden text, unit tests,
                npm audit, gitleaks, Semgrep, build,
  (or Run       JS budget, E2E smoke (home, seo, no-JS callback; desktop), SonarQube (container
   workflow)    boots during the build), indexable build, live SEO spec, Lighthouse (both
                profiles, median of 5)
                   │ completed + success, push, still the tip of main
                   ▼
                Deploy (deploy.yml): tip check → vercel pull (token) → vercel build --prod
                (no token, APP_COMMIT_SHA set) → vercel deploy --prebuilt --prod (token)
                   ├─ smoke (post-deploy.yml): ops/smoke-test.sh alias + site modes, /api/health must
                   │  report the new commit
                   └─ indexnow (after smoke, never fails the deploy): submits the URLs changed since
                      the previous production commit (read from /api/health before deploying)

Run workflow ──► Deploy (deploy.yml) on main: tip of main, only if it has a green Quality gate run

daily 06:15 UTC ─► Live site smoke check (post-deploy.yml), alias and site modes
Mondays 04:00 UTC ► E2E full device matrix (e2e-full.yml): all five Playwright projects
```

## Actions minutes budget

The organisation has **2,000 free private-repository minutes a month, shared with Maseed Rice** (about 37 minutes per Maseed run). GitHub bills each job separately and rounds each one up to the whole minute, so the cost of a run is the **sum of its job durations**, not the wall-clock time.

Estimates (ubuntu-24.04 private runner, 2 CPUs; warm npm and Playwright caches). These are estimates from local timings; check the real numbers under Settings → Billing after the first few runs and correct this table.

| Run | Jobs | Billable minutes |
|---|---|---|
| Pull request (each push to it) | checks ~5, e2e ~10 | **~15** |
| Push to `main` (merge) | main ~14 | **~14** |
| Deploy + smoke | deploy ~4, smoke ~1 | ~5 |
| Daily smoke | smoke ~1 | ~30 a month |
| Weekly full device matrix | e2e ~10 | ~45 a month |
| Docs-only change (`*.md`, `.omc/`) | none (path filter) | 0 |

So a pull request merged after one push costs about **29 minutes** (PR run + `main` run), about 34 with the deploy, plus a fixed ~75 a month for the scheduled checks. Every extra push to an open pull request costs another ~15 (a push cancels the run in progress, but the new run is paid in full): batch fixes before pushing. The first run after a lockfile change is about 2 minutes slower (cold caches).

Rough monthly picture: 10 merged pull requests with one fix-up push each ≈ 10 × (15 + 15 + 14 + 5) + 75 ≈ 565 minutes, on top of whatever Maseed Rice uses (~37 per Maseed run).

### If the free minutes run out

When the shared 2,000 minutes are used up, **GitHub stops running Actions for both repositories until the next billing cycle**: no Quality gate, no automatic deploys, no smoke checks, for Emergency Tyre London *and* Maseed Rice. To avoid it: watch Settings → Billing → Actions usage, batch pushes, and skip the weekly full matrix (disable `e2e-full.yml`) if the month is tight. To unblock, either set a small Actions spending limit for the organisation (Billing → Spending limits), or deploy by hand:

1. A clean checkout of `main` (`git fetch && git switch main && git reset --hard origin/main && git status` shows nothing to commit).
2. `npm ci && npm run ci:fast && npm run e2e` (and `npm run lighthouse` if pages changed). All must pass.
3. `vercel pull --yes --environment=production && APP_COMMIT_SHA=$(git rev-parse HEAD) vercel build --prod && vercel deploy --prebuilt --prod`.
4. `SMOKE_EXPECT_VERSION=$(git rev-parse HEAD) sh ops/smoke-test.sh` and the same with `SMOKE_MODE=alias`, and say in the team chat that production was deployed by hand, from which commit.

What is deliberately **not** on every pull request, to stay inside the budget:

- **WebKit / real Safari**: never in CI (browser download and system libraries cost minutes; WebKit cannot launch on the build host either). The iPhone projects run on Chromium with the iPhone descriptor. Real-device checks are a GO-LIVE.md item.
- **iPhone 13 / iPhone 15 projects**: weekly in `e2e-full.yml`, or run it by hand (Actions → E2E full device matrix → Run workflow) before merging a phone-layout change.
- **SonarQube**: push to `main` and manual runs only. Its container boots during the `main` build (~2 minutes) and is stopped before Lighthouse measures.
- **The indexable build** (second `next build`), the live SEO spec, Lighthouse's SEO category and its Moto G profile: push to `main` and manual runs only. On `main` the Moto G profile is advisory (owner-approved 2026-11-12, `LH_ADVISORY_PROFILES=motog`): it still runs and writes its scores to `summary.json`, but a miss only raises a GitHub warning; the default profile stays blocking there and on pull requests. It missed 95 on the 2-vCPU runner (94) while scoring 100 locally. Pull requests run Lighthouse's default mobile profile on the normal build, which has the same pages and scripts.
- **On `main`**: only the full E2E suite is not repeated (the pull request ran it). Lint, types, unit tests, npm audit, gitleaks and Semgrep do run again, about a minute, because without branch protection a direct push or a merged red pull request would otherwise deploy unscanned.

Where the e2e minutes go: most of the Playwright time is the queue specs waiting on real countdown and poll timers (desktop ~4 minutes), not CPU, so a faster runner would not shorten it.

## Dependency updates (Dependabot)

Dependabot opens a pull request when a security advisory affects a dependency (Dependabot security updates, on in the repository's Code security settings). Routine version updates are off (`open-pull-requests-limit: 0` in `.github/dependabot.yml`) because each pull request costs a Quality gate run. Security pull requests run the full Quality gate like any other. **Merge when green**; a red one needs a look (for a major version, read its changelog first).

`npm audit` fails the gate on any high or critical advisory not listed in `AUDIT_ALLOW` in `ci.yml`. Each allowed advisory has a comment saying why it cannot be exploited here; remove it as soon as a fix ships.

## SEO housekeeping

- Bump `updatedOn` on any substantive copy edit. It is the sitemap `lastmod` and what IndexNow uses to decide a page changed; `tests/seo.test.ts` rejects invalid or future dates. Never bump it for a cosmetic change. By design, a `content/*` body edit is only submitted to IndexNow when its `updatedOn` is bumped; a change to `components/`, `app/layout.tsx`, global CSS or shared rendering `lib/` files submits every URL.
- IndexNow: the `indexnow` job in `deploy.yml` pings `api.indexnow.org` with the URLs from `scripts/changed-urls.ts <prev> <new>` (new pages, changed `updatedOn`, changed `page.tsx`). The key is public by design and lives only in `public/<key>.txt` (the job reads it from there); rotate it by adding a new key file and deleting the old one. If production's previous commit is unknown it skips.
- Bing Webmaster: import the site from Search Console. If the import fails, set `site.verification = { bing: '<token>' }` in `lib/config.ts`; `app/layout.tsx` then emits `<meta name="msvalidate.01">`.

## Rules that fail the build

- `scripts/check-forbidden-text.mjs` (`npm run check:text`, and `--built` on the build output): no TODO/FIXME in `app`, `components`, `lib`, `content`; no rating schema in `lib` or `content`; the fictional placeholder number only in `lib/config.ts` (tests may assert on it); no AI attribution lines anywhere.
- Coverage thresholds in `vitest.config.ts`. Raise them as coverage grows; never lower them without saying why in the PR.
- The JS budget (`scripts/check-js-budget.ts`) and Lighthouse thresholds (`scripts/lighthouse.mjs`).
- The indexing gate: `isIndexable()` in `lib/config.ts` is the only switch. `GO_LIVE=1 npm run check:go-live` must pass before `site.siteLive` is set to `true` (GO-LIVE.md).

## Commits

Plain, descriptive messages. No AI or tool attribution trailers.
