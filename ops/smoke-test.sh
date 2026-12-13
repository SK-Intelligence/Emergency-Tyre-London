#!/bin/sh
# Smoke check of a deployed site, curl only, read-only (GET requests; nothing is submitted, so no
# dispatcher is paged). Run by hand, or from .github/workflows/post-deploy.yml:
#
#   sh ops/smoke-test.sh                                    # site mode, https://emergencytyrelondon.co.uk
#   SMOKE_MODE=alias sh ops/smoke-test.sh                   # alias mode, https://emergency-tyre-london.vercel.app
#   SMOKE_HEALTH_WAIT=0 sh ops/smoke-test.sh http://localhost:3000
#
# Environment (all optional):
#   SMOKE_MODE            site (default): the public site — key pages 200, the "Message our 24/7 team" entry text,
#                         indexing gate. alias: the production alias, which 308s every page to the
#                         custom domain (next.config.ts) but still serves /q and /api itself (the
#                         WhatsApp template links): /api/health 200 without X-Robots-Tag; /,
#                         /services and an area page 308 to the custom domain; /q/x/confirm and
#                         an unknown queue action served in place. /api/health (and SMOKE_EXPECT_VERSION) in both.
#   SMOKE_HEALTH_WAIT     seconds to keep retrying /api/health while a deploy settles (default: 120)
#   SMOKE_EXPECT_VERSION  commit SHA /api/health must report (retried until SMOKE_HEALTH_WAIT runs
#                         out). Anything else fails: another SHA means the old deploy is still
#                         serving, "local" means the build was made without APP_COMMIT_SHA
#   SMOKE_EXPECT_REDIS    redis state /api/health must report: up, down or unconfigured (default: any)
#
# Indexing: while the site is not indexable, robots.txt disallows everything and every page sends
# X-Robots-Tag noindex. The mode is read from robots.txt, and the opposite is asserted once live.
#
# Prints PASS/FAIL per check and exits non-zero if any check fails.

set -eu

mode=${SMOKE_MODE:-site}
case "$mode" in
  site) default_base=https://emergencytyrelondon.co.uk ;;
  alias) default_base=https://emergency-tyre-london.vercel.app ;;
  *) echo "SMOKE_MODE must be site or alias, got: $mode" >&2; exit 2 ;;
esac
base=${1:-$default_base}
base=${base%/}
case "$base" in
  http://* | https://*) ;;
  *) echo "Not an http(s) URL: $base" >&2; exit 2 ;;
esac
case "$base" in
  *[!A-Za-z0-9:/._-]*) echo "Unexpected characters in the URL" >&2; exit 2 ;;
esac
health_wait=${SMOKE_HEALTH_WAIT:-120}
expect_version=${SMOKE_EXPECT_VERSION:-}
expect_redis=${SMOKE_EXPECT_REDIS:-}

tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT
failures=0
pass() { printf 'PASS  %s\n' "$1"; }
fail() {
  printf 'FAIL  %s: %s\n' "$1" "$2"
  failures=$((failures + 1))
}

# request PATH: GET without following redirects; sets $status, body in $tmp/body, headers in $tmp/headers.
request() {
  : >"$tmp/headers"
  : >"$tmp/body"
  status=$(curl -sS --max-time 20 -o "$tmp/body" -D "$tmp/headers" -w '%{http_code}' "$base$1" 2>"$tmp/error") || status=000
}
header() { # NAME -> value of the last such header, lower-cased
  sed -n "s/^$1:[[:space:]]*//Ip" "$tmp/headers" | tr -d '\r' | tail -n 1 | tr '[:upper:]' '[:lower:]'
}
json_field() { # NAME -> string value of a top-level JSON field in $tmp/body
  tr -d ' \r\n' <"$tmp/body" | sed -n "s/.*\"$1\":\"\([^\"]*\)\".*/\1/p"
}

echo "Smoke check of $base ($mode mode)"

# 1. Health: the new deploy may still be propagating, so retry.
deadline=$(($(date +%s) + health_wait))
while :; do
  request /api/health
  ok=$(tr -d ' \r\n' <"$tmp/body" | grep -c '"ok":true' || true)
  if [ "$status" = 200 ] && [ "$ok" = 1 ]; then
    if [ -z "$expect_version" ] || [ "$(json_field version)" = "$expect_version" ]; then
      break
    fi
  fi
  if [ "$(date +%s)" -ge "$deadline" ]; then break; fi
  sleep 10
done
version=$(json_field version)
redis=$(json_field redis)
if [ "$status" = 200 ] && [ "$ok" = 1 ]; then
  pass "GET /api/health = 200 (version $version, redis $redis)"
else
  fail "GET /api/health" "expected 200 with ok:true, got $status $(head -c 200 "$tmp/body")"
fi
case "$(header cache-control)" in
  *no-store*) pass "/api/health is not cached" ;;
  *) fail "/api/health cache-control" "expected no-store, got '$(header cache-control)'" ;;
esac
if [ -n "$expect_version" ]; then
  if [ "$version" = "$expect_version" ]; then
    pass "deployed version is $expect_version"
  else
    fail "deployed version" "expected $expect_version, got ${version:-(none)}"
  fi
fi
if [ -n "$expect_redis" ]; then
  if [ "$redis" = "$expect_redis" ]; then pass "redis is $expect_redis"; else fail "redis state" "expected $expect_redis, got ${redis:-(none)}"; fi
fi

finish() {
  if [ "$failures" -gt 0 ]; then
    echo "Smoke check FAILED: $failures check(s) failed."
    exit 1
  fi
  echo "Smoke check passed."
  exit 0
}

if [ "$mode" = alias ]; then
  domain=https://emergencytyrelondon.co.uk
  if [ -z "$(header x-robots-tag)" ]; then pass "/api/health has no X-Robots-Tag"; else fail "/api/health X-Robots-Tag" "expected none, got '$(header x-robots-tag)'"; fi
  for page in / /services /mobile-tyre-fitting/croydon; do
    request "$page"
    loc=$(header location)
    # Only / may also come back as the bare domain; every other page must keep its path exactly.
    if [ "$status" = 308 ] && { [ "$loc" = "$domain$page" ] || { [ "$page" = / ] && [ "$loc" = "$domain" ]; }; }; then
      pass "GET $page = 308 -> $loc"
    else
      fail "GET $page" "expected 308 to $domain$page, got $status '$loc'"
    fi
  done
  request /q/x/confirm
  loc=$(header location)
  case "$status $loc" in
    "200 $domain"* | "404 $domain"*) fail "GET /q/x/confirm" "Location points at the custom domain: '$loc'" ;;
    "200 "* | "404 "*) pass "GET /q/x/confirm served in place ($status)" ;;
    *) fail "GET /q/x/confirm" "expected 200 or 404 in place, got $status '$loc'" ;;
  esac
  request /api/queue/does-not-exist/called
  if [ "$status" = 404 ] && grep -q '"ok":false' "$tmp/body"; then
    pass "GET /api/queue/does-not-exist/called = 404 JSON"
  else
    fail "GET /api/queue/does-not-exist/called" "expected 404 JSON, got $status $(head -c 200 "$tmp/body")"
  fi
  finish
fi

# 2. Key pages answer 200 (no redirects followed: a 30x here is a misconfiguration).
for page in / /mobile-tyre-fitting/croydon /services /faq /call-me-back /sitemap.xml /robots.txt; do
  request "$page"
  if [ "$status" = 200 ]; then pass "GET $page = 200"; else fail "GET $page" "expected 200, got $status $(head -c 200 "$tmp/error" | tr '\n' ' ')"; fi
done

# 3. The callback path is reachable from the page a stuck driver lands on.
request /call-me-back
if grep -Eq 'Message our 24/7 team|Message us, day or night' "$tmp/body"; then pass "/call-me-back shows 'Message our 24/7 team'"; else fail "/call-me-back" "'Message our 24/7 team' not found"; fi

# 4. Indexing gate, read from robots.txt (site.siteLive + VERCEL_ENV=production decide it).
request /robots.txt
robots=$(tr -d '\r' <"$tmp/body")
if printf '%s\n' "$robots" | grep -Eqi '^disallow:[[:space:]]*/[[:space:]]*$'; then
  echo "Mode: NOT indexable (robots.txt disallows everything)"
  request /
  case "$(header x-robots-tag)" in
    *noindex*) pass "GET / sends X-Robots-Tag noindex" ;;
    *) fail "GET / X-Robots-Tag" "site is not indexable but X-Robots-Tag is '$(header x-robots-tag)'" ;;
  esac
  if printf '%s\n' "$robots" | grep -qi '^sitemap:'; then fail "robots.txt" "lists a sitemap while not indexable"; else pass "robots.txt has no Sitemap line"; fi
else
  echo "Mode: indexable (robots.txt allows crawling)"
  request /
  case "$(header x-robots-tag)" in
    *noindex*) fail "GET / X-Robots-Tag" "site is indexable but / sends noindex" ;;
    *) pass "GET / has no noindex header" ;;
  esac
  if grep -Eqi '<meta[^>]+name="robots"[^>]+noindex' "$tmp/body"; then fail "GET / robots meta" "noindex meta tag on an indexable site"; else pass "GET / has no noindex meta tag"; fi
  if printf '%s\n' "$robots" | grep -Eqi '^sitemap:[[:space:]]*https?://'; then pass "robots.txt lists the sitemap"; else fail "robots.txt" "no Sitemap line on an indexable site"; fi
fi

finish
