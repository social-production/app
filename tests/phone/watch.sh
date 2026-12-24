#!/usr/bin/env bash
# Open the app and watch it closely for 4 minutes.
app=org.socialproduction.app; mkdir -p "$2"
adb install -r "$1"; adb root; sleep 4; adb wait-for-device; adb logcat -c
adb shell am start -W -n $app/.MainActivity
pid=$(adb shell pidof $app | tr -d '\r'); echo "pid $pid"
for i in $(seq 24); do
  sleep 10
  st=$(adb shell "grep -E 'State|Threads|VmRSS' /proc/$pid/status" 2>&1 | tr '\r\n\t' '   ')
  echo "$((i * 10)) s: $st"
  case "$st" in *zombie*|*"No such"*) [ -z "$gone" ] && gone=1 && adb shell "ls /proc/$pid/task; for t in /proc/$pid/task/*; do cat \$t/comm; grep State \$t/status; cat \$t/wchan; done" | head -60; adb shell "ls -la /data/tombstones; head -60 /data/tombstones/tombstone_00"; adb shell dmesg | tail -30;; esac
done
adb logcat -d -b all | grep -aE "$pid|crash_dump|tombstone" | grep -avE "sqlcipher|s_gl" | tail -60 | cut -c1-220
adb exec-out screencap -p > "$2/screen.png"; adb logcat -d -b all > "$2/logcat.txt"; exit 0
