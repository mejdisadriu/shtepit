#!/usr/bin/env bash
# Reports which NEXA prerequisites are present. Changes nothing.
set -uo pipefail

missing=0

check() {
  local name="$1" min="$2" cmd="$3"
  printf '%-12s ' "$name"
  if ! command -v "$cmd" >/dev/null 2>&1; then
    printf 'MISSING   (need >= %s)\n' "$min"
    missing=$((missing + 1))
    return
  fi
  printf 'ok        %s\n' "$("$cmd" --version 2>&1 | head -1)"
}

echo "NEXA prerequisites"
echo
check node       22     node
check pnpm       9      pnpm
check git        2.34   git
check psql       16     psql

echo
if [ -f .env.local ]; then
  echo ".env.local   present"
else
  echo ".env.local   absent (copy .env.example and fill it in)"
fi

echo
if [ "$missing" -eq 0 ]; then
  echo "All prerequisites installed."
else
  echo "$missing missing. See the 'Machine setup' section of README.md."
  exit 1
fi
