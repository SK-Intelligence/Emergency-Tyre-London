#!/bin/sh
# Host consolidation check against a running build (next start), using Host headers to play the
# production alias, per-deployment/branch URLs and the custom domain. Run by CI (ci.yml e2e job)
# straight after the build, or by hand:
#
#   npm run build && npx next start -p 3100 &
#   sh ops/host-check.sh http://localhost:3100
#
# Asserts (next.config.ts): the alias 308s to the custom domain except /q, /api, /_next, /_vercel;
# other *.vercel.app hosts get X-Robots-Tag noindex; the custom domain and the alias /api/health
# get neither. Prints PASS/FAIL per check and exits non-zero if any check fails.

set -eu

base=${1:-http://localhost:3100}
base=${base%/}
alias_host=emergency-tyre-london.vercel.app
domain=https://emergencytyrelondon.co.uk

tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT
failures=0
pass() { printf 'PASS  %s\n' "$1"; }
fail() {
  printf 'FAIL  %s: %s\n' "$1" "$2"
  failures=$((failures + 1))
}

# request HOST PATH: GET without following redirects; sets $status, headers in $tmp/headers.
request() {
  : >"$tmp/headers"
  status=$(curl -sS --max-time 20 -o /dev/null -D "$tmp/headers" -w '%{http_code}' -H "Host: $1" "$base$2") || status=000
}
header() { # NAME -> value of the last such header (original case)
  sed -n "s/^$1:[[:space:]]*//Ip" "$tmp/headers" | tr -d '\r' | tail -n 1
}

# A real hashed asset from this build, so /_next is tested with a path that exists.
asset=$(curl -sS --max-time 20 "$base/" | grep -o '/_next/static/[^"]*\.js' | head -n 1 || true)
[ -n "$asset" ] || { fail "find a /_next/static asset" "none in the home page HTML"; asset=/_next/static/missing.js; }

for path in / /services; do
  request "$alias_host" "$path"
  loc=$(header location)
  want="$domain$path"
  [ "$path" = / ] && want="$domain/"
  if [ "$status" = 308 ] && { [ "$loc" = "$want" ] || [ "$loc" = "${want%/}" ]; }; then
    pass "alias $path = 308 -> $loc"
  else
    fail "alias $path" "expected 308 to $want, got $status '$loc'"
  fi
done

for path in /q/x/confirm /api/health /api/queue/x/called "$asset" /_vercel/insights/script.js; do
  request "$alias_host" "$path"
  if [ "$status" != 308 ] && [ "$status" != 000 ]; then pass "alias $path not redirected ($status)"; else fail "alias $path" "expected no 308, got $status"; fi
done

request "$alias_host" /api/health
if [ -z "$(header x-robots-tag)" ]; then pass "alias /api/health has no X-Robots-Tag"; else fail "alias /api/health" "X-Robots-Tag '$(header x-robots-tag)'"; fi

for host in etl-abc.vercel.app emergency-tyre-london-git-main-x.vercel.app; do
  request "$host" /
  case "$(header x-robots-tag)" in
    *noindex*) pass "$host / sends X-Robots-Tag noindex" ;;
    *) fail "$host /" "expected X-Robots-Tag noindex, got '$(header x-robots-tag)' ($status)" ;;
  esac
done

request emergencytyrelondon.co.uk /
if [ "$status" = 200 ]; then pass "custom domain / = 200 (no redirect)"; else fail "custom domain /" "expected 200, got $status"; fi
if [ -z "$(header x-robots-tag)" ]; then pass "custom domain / has no X-Robots-Tag"; else fail "custom domain /" "X-Robots-Tag '$(header x-robots-tag)'"; fi

if [ "$failures" -gt 0 ]; then
  echo "Host check FAILED: $failures check(s) failed."
  exit 1
fi
echo "Host check passed."
