#!/usr/bin/env bash
# Do the native app's own small crates (native/*/) compile for every system it is built for? The whole
# apps are only built after a merge, and on 28 Dec 2026 the Windows and iPhone ones failed there
# because of one Linux-only import. Type-checking needs no Windows or Mac, so this runs on every PR.
# It doesn't see native/src: that needs each system's C compiler. So put code for one system
# in a crate of its own here.
# usage: bash scripts/check-targets.sh   (adds the Rust targets with rustup)
set -euo pipefail
cd "$(dirname "$0")/.."

targets=(
  x86_64-pc-windows-msvc x86_64-unknown-linux-gnu aarch64-apple-darwin aarch64-apple-ios
  aarch64-linux-android armv7-linux-androideabi x86_64-linux-android
)
rustup target add "${targets[@]}"

packages=()
for manifest in native/*/Cargo.toml; do
  # It unpacks with zstd, which is C, so it needs each system's C compiler too. It has no code for
  # one system; the app builds compile it for all of them.
  [ "$manifest" = native/ready/Cargo.toml ] && continue
  packages+=(-p "$(sed -n 's/^name = "\(.*\)"/\1/p' "$manifest" | head -1)")
done

failed=()
for target in "${targets[@]}"; do
  echo "── $target"
  cargo check --locked --quiet "${packages[@]}" --target "$target" || failed+=("$target")
done
if ((${#failed[@]})); then
  echo "✗ doesn't compile for: ${failed[*]}"
  exit 1
fi
echo "✓ native crates compile for every system"
