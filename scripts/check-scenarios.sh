#!/usr/bin/env bash
# The multi-conductor scenarios (run `scripts/build-happ.sh` first). Inside `nix develop`.
#   bash scripts/check-scenarios.sh                    every scenario file
#   bash scripts/check-scenarios.sh <shard> <shards>   one of <shards> groups of files
# CI runs the shards as parallel jobs. Files are dealt heaviest first to the lightest shard,
# using the minutes each took in CI (below), so every file lands in exactly one shard and a new
# file (counted as NEW_FILE_MINUTES until it is measured) is picked up without touching CI.
set -euo pipefail
cd "$(dirname "$0")/.."

shard=${1:-0}
shards=${2:-1}

# Minutes per file on CI's runners: the slower of the nightlies of 2026-11-29 and 2026-11-30 (runner
# speed varies up to 2x between nights; `links`, `scopes`, `threads` and `scope_pictures` were cut
# off both nights and keep their earlier figures). Update when a file's
# time changes a lot: a shard over CI's limit is cancelled mid-file (shard 5 lost `links` that
# way every night from 26 Nov, when `invites`, 78 minutes, was still counted as a new file).
declare -A minutes=(
  [forged_records]=20 [read_speed]=0
  [invites]=89 [private_events]=86 [governance]=60 [scope_pictures]=46 [bookings]=43
  [service_requests]=43 [activities]=37 [activity_safety]=20 [whole_chats]=30 [reports]=37 [health]=35 [plans]=34 [scopes]=33
  [discussion]=28 [collective_bookings]=27 [challenges]=26 [identity]=25 [projects]=25
  [software_platform]=25 [events]=23 [threads]=22 [board]=20 [help_requests]=20 [chat_reports]=19
  [groups]=18 [software]=18 [values]=18 [convert]=17 [follows]=17 [reverts]=17 [proposals]=16
  [links]=15 [messages]=14 [bot_reviews]=13 [places]=13 [group_managers]=12 [index_relay]=12
  [notices]=10 [attachments]=7 [seedless]=7 [calls]=6 [collective_requests]=6 [feedback]=6 [restore]=6
  [closed_devices]=8 [cold_start]=4 [first_use]=5 [light_phones]=13
  [helping_phone]=20 [helping_own_things]=15 [devices]=15 [chat_devices]=15 [device_adding]=6
  [changed_votes]=15 [forged_votes]=15 [late_votes]=7 [voting_devices]=10 [vote_speed]=0
  [takedowns]=30 [takedown_spaces]=20 [takedown_hiding]=10
  [many_spaces]=4 [feedback_comments]=6 [missing_pieces]=7 [news_gets_through]=9 [migrate_devices]=8 [notes]=6 [receipts]=6 [scale]=0
)
NEW_FILE_MINUTES=15

# Heaviest first (ties by name, so every shard computes the same split).
order=$(for file in tests/scenarios/tests/*.rs; do
  name=$(basename "$file" .rs)
  echo "${minutes[$name]:-$NEW_FILE_MINUTES} $name"
done | sort -k1,1nr -k2,2)

load=()
for ((s = 0; s < shards; s++)); do load[s]=0; done
tests=()
while read -r weight name; do
  lightest=0
  for ((s = 1; s < shards; s++)); do
    if ((load[s] < load[lightest])); then lightest=$s; fi
  done
  load[lightest]=$((load[lightest] + weight))
  if ((lightest == shard)); then
    tests+=(--test "$name")
  fi
done <<<"$order"

if ((${#tests[@]} == 0)); then
  echo "no scenario files in shard $shard of $shards"
  exit 0
fi
# A whole neighbourhood through two network resets on a real seed node (ADR 0188), ~15 minutes: with
# the scenarios, as the fast check runs on every PR. `old_rules` needs the hApp of the version before the
# reset, which isn't here: run it by hand with SP_OLD_HAPP=<that file>.
if ((shard == shards - 1)); then
  cargo test -p gateway --lib moving_tests -- --ignored --skip how_long --skip old_rules --test-threads=1
fi
echo "scenarios (~${load[shard]} min on CI): ${tests[*]}"
# One at a time: on small CI runners, parallel conductors starve each other until signed zome
# calls expire (BadNonce "Expired").
cargo test -p scenarios "${tests[@]}" -- --test-threads=1
