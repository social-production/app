#!/usr/bin/env bash
# Open the app and watch its threads and log for 9 minutes.
set -uo pipefail
app=org.socialproduction.app; mkdir -p "$2"
adb install -r "$1"; adb logcat -c; adb root; sleep 3
adb shell am start -W -n $app/.MainActivity
for i in $(seq 18); do
  sleep 30
  echo "=== $((i * 30)) s"
  pid=$(adb shell pidof $app | tr -d '\r')
  adb shell top -H -b -n 1 -m 6 -p "$pid" | tail -6 | cut -c1-110
  adb logcat -d | grep -aE "native_lib|lair-keystore running|HOLOCHAIN_SETUP|panicked|Fatal signal" | grep -v s_gl | cut -c1-200 | tail -4
  [ "$i" = 4 ] && adb shell debuggerd -b "$pid" > "$2/stacks.txt"
  adb logcat -d | grep -qa "HOLOCHAIN_SETUP_END" && [ "$i" -gt 6 ] && break
done
adb exec-out screencap -p > "$2/screen.png"; adb logcat -d > "$2/logcat.txt"; exit 0
