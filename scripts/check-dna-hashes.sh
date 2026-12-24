#!/usr/bin/env bash
# A changed DNA hash is a network reset (ADR 0028): everyone's data stays behind on the old
# network. ADR 0131: no reset by accident. happ/dna-hashes.txt holds each DNA's hash; a PR that
# changes one must update that file too, so the reset shows in its diff. Run after
# scripts/build-happ.sh. `--write` records the current hashes.
#
# A reset must change every DNA's integrity code, not only `network_seed` in dna.yaml or one DNA:
# a chat or private project keeps its own seed and properties when it moves, so with the same code
# it would be the same network as before, which the old app is still in, and it can't move
# (docs/plans/MANY_DEVICES.md). happ/dna-code.txt holds a sum of each DNA's integrity zomes, and
# `--write` refuses a reset that leaves one as it was. A change to `migrate_proof` changes all three.
set -euo pipefail
cd "$(dirname "$0")/.."

file=happ/dna-hashes.txt
code_file=happ/dna-code.txt
dnas=(directory project conversation)

now=$(for dna in "${dnas[@]}"; do
  printf '%s %s\n' "$dna" "$(hc dna hash "dnas/$dna/sp_$dna.dna")"
done)
code=$(for dna in "${dnas[@]}"; do
  mapfile -t zomes < <(sed -n '/^integrity:/,/^coordinator:/s/^ *path: *//p' "dnas/$dna/dna.yaml")
  sum=$(cd "dnas/$dna" && sha256sum "${zomes[@]}" | cut -d' ' -f1 | sha256sum | cut -d' ' -f1)
  printf '%s %s\n' "$dna" "$sum"
done)

if [[ "${1:-}" == "--write" ]]; then
  if [[ "$now" != "$(cat "$file")" && -f "$code_file" ]]; then
    same=$(comm -12 <(sort "$code_file") <(sort <<<"$code") | cut -d' ' -f1)
    if [[ -n "$same" ]]; then
      echo "The integrity code of these didn't change, so their chats and projects can't move:" >&2
      echo "$same" >&2
      echo "A reset changes the code of all three (docs/plans/MANY_DEVICES.md)." >&2
      exit 1
    fi
  fi
  printf '%s\n' "$now" > "$file"
  printf '%s\n' "$code" > "$code_file"
  echo "recorded in $file:"; printf '%s\n' "$now"
  echo "recorded in $code_file:"; printf '%s\n' "$code"
  exit 0
fi

if [[ "$now" != "$(cat "$file")" ]]; then
  echo "DNA hashes changed: this PR resets the network (ADR 0028, 0131)." >&2
  diff <(cat "$file") <(printf '%s\n' "$now") >&2 || true
  echo "If the reset is intended, run: bash scripts/check-dna-hashes.sh --write" >&2
  exit 1
fi
if [[ "$code" != "$(cat "$code_file")" ]]; then
  echo "$code_file is out of date: run bash scripts/check-dna-hashes.sh --write" >&2
  exit 1
fi
echo "DNA hashes unchanged (no network reset)."
