#!/usr/bin/env bash
# Temporary: the tests of our copies of holochain_state and holochain_data (vendor/README.md).
set -euo pipefail
mkdir -p /tmp/v && cp -r vendor/holochain_state vendor/holochain_data /tmp/v/
cd /tmp/v/holochain_state
printf '\n[dev-dependencies.fixt]\nversion = "0.7.1"\n' >>Cargo.toml
sed -i '/^#\[cfg(test)\]/,$d' src/wasm.rs
cargo test --features test_utils dht_store --config 'patch.crates-io.holochain_data.path="../holochain_data"'
cd ../holochain_data
cargo test --features test-utils --lib
