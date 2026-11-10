# Security

## Reporting a problem

Use GitHub's **Report a vulnerability** button (Security tab, private vulnerability reporting), or
email **info@sk-intelligence.co** with "Security: Emergency Tyre London" in the subject. Say what
you found and how to reproduce it. Please do not open a public issue for a security problem,
and do not test against the live site in a way that pages the dispatcher (no repeated callback
requests). We reply within 2 working days.

Areas we care most about: the callback endpoint (`/api/callback`), the signed dispatcher links
(`/api/queue/{id}/{action}`), rate limiting, and anything that could expose a caller's phone
number or location.

## Secrets

- Real secrets live only in **Vercel environment variables** (Production scope) and **GitHub
  Actions repository secrets**. Never in the repository, `.env.example`, tests, screenshots or
  pull request text. `.env.local` is git-ignored.
- WhatsApp, Resend and Upstash credentials are scoped to Production only, so a preview deployment
  can never page the real dispatcher (README "Environment scoping").
- GitHub Actions secrets: `VERCEL_TOKEN`, `VERCEL_ORG_ID`, `VERCEL_PROJECT_ID`, used only by
  `.github/workflows/deploy.yml`, and the token only in its `vercel pull` and `vercel deploy` steps
  (never during `npm ci` or the build). Pull request workflows never see it. Use a Vercel token
  scoped to the SK team, with an expiry, and rotate it when someone with access leaves.
- On the Free plan these are repository secrets (no environment-scoped secrets), so anyone with
  write access could read them through a workflow they push. Keep write access to the people who
  deploy.
- Every pull request and push runs gitleaks over the whole history (`.gitleaks.toml`). A leaked
  secret is **rotated first**, then removed; deleting the commit is not enough.
- Logs never contain IP addresses, full phone numbers, coordinates, location text or signatures
  (`lib/log.ts`). `/api/health` returns only `ok`, the commit and the Redis state.

## Dependencies

`npm audit` (high and critical) runs on every Quality gate. Allowed advisories are listed with a
reason in `.github/workflows/ci.yml` and removed as soon as a fix ships. Dependabot opens security
update pull requests (`.github/dependabot.yml`).
