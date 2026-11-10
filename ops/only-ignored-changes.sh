#!/bin/sh
# Exit 0 when NEWER descends from OLDER and every file changed between them is one the Quality
# gate ignores, i.e. NEWER never gets a gate run of its own and OLDER is still the code to ship.
# Exit 1 otherwise (a code change, or NEWER not built on OLDER). Exit 2 on bad input.
# Used by .github/workflows/deploy.yml. Run inside a clone that has both commits.
#
#   sh ops/only-ignored-changes.sh OLDER_SHA NEWER_SHA
#
# Mirrors `paths-ignore` in .github/workflows/ci.yml ("**/*.md", ".omc/**", "LICENSE"):
# change both together.
set -eu
[ $# -eq 2 ] || { echo "usage: $0 OLDER_SHA NEWER_SHA" >&2; exit 2; }
older=$1 newer=$2
git cat-file -e "$older^{commit}" 2>/dev/null || { echo "unknown commit: $older" >&2; exit 2; }
git cat-file -e "$newer^{commit}" 2>/dev/null || { echo "unknown commit: $newer" >&2; exit 2; }

if ! git merge-base --is-ancestor "$older" "$newer"; then
  echo "$newer is not built on $older"
  exit 1
fi

# One path per line. Names git has to quote (unusual characters) end in '"' and so count as code.
code=$(git diff --name-only "$older" "$newer" | grep -Ev '\.md$|^\.omc/|^LICENSE$' || true)
if [ -n "$code" ]; then
  printf '%s\n' "$code" | sed 's/^/gate-checked change: /'
  exit 1
fi
echo "only gate-ignored files changed between $older and $newer"
