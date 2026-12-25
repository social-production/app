#!/usr/bin/env bash
# Temporary: both conductors on one machine, in turns.
set -euo pipefail
export CARGO_PROFILE_DEV_DEBUG=0 CARGO_INCREMENTAL=0
build() {
  for t in read_speed vote_speed; do
    exe=$(cargo test -p scenarios --no-run --test $t --message-format=json 2>/dev/null |
      grep -a '"executable":"' | grep -a "\"name\":\"$t\"" | tail -1 | sed 's/.*"executable":"\([^"]*\)".*/\1/')
    cp "$exe" "/tmp/$1-$t"
  done
}
build after
git checkout -q origin/claude/change-your-vote -- vendor Cargo.toml Cargo.lock
rm -rf vendor/holochain_data vendor/holochain_state
build before
for round in 1 2 3; do
  for which in before after; do
    for t in read_speed vote_speed; do
      echo "== $which round $round"
      "/tmp/$which-$t" --ignored --nocapture --test-threads=1 2>/dev/null | grep -aE "SPEED|median|test result" |
        sed "s/^/$which $round | /"
    done
  done
done
