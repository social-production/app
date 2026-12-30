#!/usr/bin/env bash
# Compile the zomes the first feed needs, for the computers and phones the app is built for (ADR 0208).
# Run after scripts/build-happ.sh; the app's build puts happ/ready/<target>.bin into the program.
#   bash scripts/build-ready.sh [target…]      this computer's kind when none is named
set -euo pipefail
cd "$(dirname "$0")/.."

targets=("$@")
if [ ${#targets[@]} = 0 ]; then
  targets=("$(rustc -vV | sed -n 's/^host: //p')")
fi
cargo run --release --locked -p ready_make -- make happ/social_production.happ happ/ready "${targets[@]}"
