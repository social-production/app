#!/usr/bin/env bash
# Install an Android app on the running emulator, open it, and check it is still running after a
# while. Prints the crash when it isn't.   bash tests/phone/opens.sh <apk> <out dir> [seconds]
set -uo pipefail
apk=$1 out=$2 seconds=${3:-60}
app=org.socialproduction.app
mkdir -p "$out"
adb shell getprop ro.product.cpu.abilist
adb install -r "$apk" || exit 1
# The virtual phone's own apps can be too slow and put a box ("Pixel Launcher isn't responding") over
# ours. Android reads this setting only when its configuration changes, so change that and back.
adb shell settings put global hide_error_dialogs 1
adb shell cmd uimode night yes
adb shell cmd uimode night no
# And let the phone finish starting: its home screen is what gets stuck when ours opens on top.
for ((i = 0; i < 24; i++)); do
  load=$(adb shell cat /proc/loadavg | cut -d' ' -f1)
  echo "waiting for the phone to settle: load $load"
  awk -v l="${load:-99}" 'BEGIN { exit !(l < 3) }' && break
  sleep 5
done
adb logcat -c
adb shell am start -W -n "$app/.MainActivity"
first=
alive=1
for ((i = 0; i < seconds; i += 5)); do
  sleep 5
  pid=$(adb shell pidof "$app" | tr -d '\r')
  first=${first:-$pid}
  # A new process id means it crashed and Android started it again.
  if [ -z "$pid" ] || [ "$pid" != "$first" ]; then alive=0; break; fi
done
adb exec-out screencap -p > "$out/screen.png"
adb logcat -d > "$out/logcat.txt"
if [ "$alive" = 0 ]; then
  echo "::error::The app closed within $((i + 5)) seconds of opening."
  grep -E "AndroidRuntime|FATAL|DEBUG   |RustStdoutStderr|panicked|native_lib|tauri|UnsatisfiedLink|$app" "$out/logcat.txt" | head -150
  exit 1
fi
echo "Still open after $seconds seconds."
grep -E "RustStdoutStderr|panicked|native_lib" "$out/logcat.txt" | grep -v s_gl | tail -40
exit 0
