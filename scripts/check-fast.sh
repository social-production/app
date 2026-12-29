#!/usr/bin/env bash
# Everything CI runs except the scenarios, in CI order. Run inside `nix develop`.
set -euo pipefail
cd "$(dirname "$0")/.."

bash scripts/check-boundaries.sh
bash scripts/check-sizes.sh
python3 scripts/ux-map.py --check
python3 tests/phone/test_screen.py
node scripts/map.mjs --check
node scripts/strings.mjs --check

npm run test -w ui
npm run check -w ui
npm run lint -w ui
node --test 'tests/ui/*.test.mjs'
npm run build -w ui

# native/ embeds ui/build and the packed hApp at compile time, so pack first.
bash scripts/build-happ.sh
bash scripts/check-dna-hashes.sh

cargo fmt --all -- --check
cargo clippy --workspace --all-targets -- -D warnings
cargo test --workspace --exclude scenarios
