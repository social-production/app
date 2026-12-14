#!/usr/bin/env bash
# Puts Apple's privacy manifest into the generated Xcode project (ADR 0147). The project is
# generated on every CI build (no Mac here), so this runs after `tauri ios init`.
set -euo pipefail
root="$(cd "$(dirname "$0")/.." && pwd)"
apple="$root/native/gen/apple"
dir=$(find "$apple" -maxdepth 1 -type d -name '*_iOS' | head -1)
[ -n "$dir" ] || { echo "no *_iOS folder under $apple" >&2; exit 1; }
cp "$root/native/ios/PrivacyInfo.xcprivacy" "$dir/PrivacyInfo.xcprivacy"
# xcodegen files .xcprivacy as a resource of the target whose sources hold it.
(cd "$apple" && xcodegen generate)
grep -q PrivacyInfo.xcprivacy "$apple"/*.xcodeproj/project.pbxproj ||
  { echo "PrivacyInfo.xcprivacy is not in the Xcode project" >&2; exit 1; }
echo "privacy manifest added to $(basename "$dir")"
