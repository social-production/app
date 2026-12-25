#!/usr/bin/env bash
# Temporary: run browser tests one after another, each on its own fresh seed (inside nix develop).
set -uo pipefail
export RP_ORIGIN=http://localhost:4174
(cd ui && exec ../node_modules/.bin/vite preview --port 4174 --strictPort) >/dev/null 2>&1 &
mkdir -p logs failed; code=0
for name in "$@"; do
  setsid bash scripts/dev-seed.sh >"logs/$name.seed.log" 2>&1 & seed=$!
  for _ in $(seq 150); do curl -sf -o /dev/null localhost:8080/readyz && break; sleep 2; done
  for _ in $(seq 120); do grep -q "coordinators up to date\|coordinator update failed" "logs/$name.seed.log" && break; sleep 2; done
  echo "::group::$name"; start=$SECONDS
  third=$PWD/screens/$name; mkdir -p "$third"
  if [ "$name" = borrow ]; then # it borrows from the demo commons
    third=$PWD/accounts.json
    E2E_OUT=$PWD/screens/demo-assets timeout 2400 node --import "$PWD/.github/e2e-temp/debug.mjs" tests/e2e/demo-assets.mjs http://localhost:4174 "$third" 2>&1 | tee logs/demo-assets.log
    echo "RESULT demo-assets (setup for borrow) exit ${PIPESTATUS[0]}"
  fi
  MEM_PROJECTS=2 E2E_OUT=$PWD/screens/$name timeout --kill-after=60 ${LIMIT:-2400} \
    node --import "$PWD/.github/e2e-temp/debug.mjs" "tests/e2e/$name.mjs" http://localhost:4174 "$third" 2>&1 | tee "logs/$name.log"
  status=${PIPESTATUS[0]}
  echo "::endgroup::"
  if [ "$status" = 0 ]; then echo "RESULT $name passed in $((SECONDS-start)) s"; else
    echo "RESULT $name FAILED ($status) after $((SECONDS-start)) s"; code=1
    tail -40 "logs/$name.seed.log"
    mkdir -p "failed/$name"; cp screens/"$name"/FAILED-*.jpg "failed/$name/" 2>/dev/null; tail -300 "logs/$name.seed.log" >"failed/$name/seed.log"; cp "logs/$name.log" "failed/$name/"
  fi
  kill -- -"$seed" 2>/dev/null; sleep 3; kill -9 -- -"$seed" 2>/dev/null; wait "$seed" 2>/dev/null
done
exit $code
