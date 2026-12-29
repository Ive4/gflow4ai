#!/bin/bash
# Checks that every page in the live sitemap answers 200 and the download page is reachable.
set -euo pipefail
BASE="${1:-https://gflow4ai.andrewbabo.com}"
urls=$(curl -fsSL "$BASE/sitemap.xml" | grep -oE '<loc>[^<]+</loc>' | sed -E 's#</?loc>##g')
[ -n "$urls" ] || { echo "sitemap empty" >&2; exit 1; }
fail=0; n=0
for u in $urls; do
  n=$((n+1))
  code=$(curl -s -o /dev/null -w '%{http_code}' -L --max-time 30 "$u" || echo 000)
  [ "$code" = 200 ] || { echo "FAIL $code $u"; fail=1; }
done
echo "checked $n pages"
exit $fail
