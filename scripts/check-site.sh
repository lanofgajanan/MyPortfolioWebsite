#!/usr/bin/env bash
# Read-only checks plus a fresh, unpublished static package.
set -euo pipefail
cd "$(dirname "$0")/.."
for test in tests/*.mjs; do
  [[ "$test" == *-browser.mjs ]] && continue
  node "$test"
done
python3 -B scripts/package-site.py "${1:-$(mktemp -d)/site}"
