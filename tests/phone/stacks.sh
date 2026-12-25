#!/usr/bin/env bash
# What the app's threads do, for a start that froze.
out=$1; adb root; sleep 3
pid=$(adb shell pidof org.socialproduction.app | tr -d '\r'); echo "FROZEN pid $pid"
adb shell uptime
adb shell top -H -b -n 2 -d 3 -p "$pid" | tail -45 | tee "$out/top.txt"
adb shell debuggerd -b "$pid" > "$out/stacks.txt" 2>&1
adb shell "for t in /proc/$pid/task/*; do echo \$(cat \$t/comm) \$(cat \$t/wchan 2>/dev/null) \$(cut -d' ' -f3,14,15 \$t/stat); done" | tee "$out/threads.txt" | tail -80
