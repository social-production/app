#!/usr/bin/env bash
# A changed DNA hash is a network reset (ADR 0028): everyone's data stays behind on the old
# network. ADR 0131: no reset by accident. happ/dna-hashes.txt holds each DNA's hash; a PR that
# changes one must update that file too, so the reset shows in its diff. Run after
# scripts/build-happ.sh. `--write` records the current hashes.
set -euo pipefail
cd "$(dirname "$0")/.."

file=happ/dna-hashes.txt
now=$(for dna in directory project conversation; do
  printf '%s %s\n' "$dna" "$(hc dna hash "dnas/$dna/sp_$dna.dna")"
done)

if [[ "${1:-}" == "--write" ]]; then
  printf '%s\n' "$now" > "$file"
  echo "recorded in $file:"; printf '%s\n' "$now"
  exit 0
fi

if [[ "$now" != "$(cat "$file")" ]]; then
  echo "DNA hashes changed: this PR resets the network (ADR 0028, 0131)." >&2
  diff <(cat "$file") <(printf '%s\n' "$now") >&2 || true
  echo "If the reset is intended, run: bash scripts/check-dna-hashes.sh --write" >&2
  exit 1
fi
echo "DNA hashes unchanged (no network reset)."
