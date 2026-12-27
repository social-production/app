#!/usr/bin/env bash
# Put the demo content back, with one command: people, projects in every stage, services, software, events,
# posts, chats, links, and a commons with things, funds and loans. All of it is made up.
#   bash scripts/demo-data.sh http://localhost:4174 <folder>        (a local seed: dev-seed.sh)
#   SP_DEMO_LIVE=1 SP_GATEWAY=<server url> bash scripts/demo-data.sh <site url> <folder>
# <folder> gets the demo people's recovery words. KEEP IT, outside the repo: without it nobody can use
# those accounts again. Run again with the same folder, it signs the same people in and makes the
# content once more, so after a run that broke off say what to leave out: DEMO_SKIP="service,events".
#
# ONLY=commons makes just the holding bodies, things, funds and loans, which come last and need votes from
# most of the people active this week.
#
# Not after demo-content.mjs or demo-melbourne.mjs: they make some of the same projects, which
# is why live had several of them twice. It takes 30 minutes to an hour.
set -euo pipefail
cd "$(dirname "$0")/.."

url=${1:?say which site} folder=${2:?say where to keep the demo people\'s words}
if [[ ! "$url" =~ ^http://(localhost|127\.0\.0\.1)(:[0-9]+)?$ && "${SP_DEMO_LIVE:-}" != 1 ]]; then
  echo "That isn't a local site. To fill a real one, set SP_DEMO_LIVE=1 and SP_GATEWAY." >&2
  exit 2
fi
mkdir -p "$folder"
chmod 700 "$folder"
folder=$(cd "$folder" && pwd)
case "$folder/" in "$(pwd)"/*) echo "Keep the words outside the repo, not in $folder." >&2; exit 2 ;; esac

node tests/e2e/demo-people.mjs "$url" "$folder"
export SP_FOUNDERS="$folder/founders.json"
export DEMO_SHOTS="$folder/failed" # what the page showed when a part broke off
mkdir -p "$DEMO_SHOTS"
log="$folder/log.txt"
: >"$log"
if [[ "${ONLY:-}" != commons ]]; then
  node tests/e2e/demo-economy.mjs "$url" "$folder/people.json" 2>&1 | tee "$log"
fi
node tests/e2e/demo-assets.mjs "$url" "$folder/people.json" 2>&1 | tee -a "$log" || true
if grep -q '^✗' "$log"; then
  echo "These parts are missing (more in $log):" >&2
  grep '^✗' "$log" >&2
  exit 1
fi
echo "Everything is there."
