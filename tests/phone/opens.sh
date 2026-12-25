#!/usr/bin/env bash
# Install an Android app on the running emulator, open it, and check it is still running after a
# while. Prints the crash when it isn't.   bash tests/phone/opens.sh <apk> <out dir> [seconds]
set -uo pipefail
apk=$1 out=$2 seconds=${3:-60}
app=org.socialproduction.app
mkdir -p "$out"
adb shell getprop ro.product.cpu.abilist
adb install -r "$apk" || exit 1
# The virtual phone's own apps can be too slow and put a box over ours.
adb shell settings put global hide_error_dialogs 1
adb logcat -c
adb shell am start -W -n "$app/.MainActivity"
first=
alive=1
again=0
for ((i = 0; i < seconds; i += 5)); do
  sleep 5
  pid=$(adb shell pidof "$app" | tr -d '\r')
  first=${first:-$pid}
  if [ -n "$pid" ] && [ "$pid" = "$first" ]; then continue; fi
  # On a phone that has just started, Google's services restart themselves, and Android closes every
  # app that uses them. That says nothing about ours: open it again, once.
  if [ "$again" = 0 ] && adb logcat -d | grep -qE "Killing $first:$app.*depends on provider"; then
    echo "Google's services restarted and took the app with them: opening it again."
    adb shell am start -W -n "$app/.MainActivity"
    again=1 first='' i=0
    continue
  fi
  # A new process id means it crashed and Android started it again.
  alive=0
  break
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
