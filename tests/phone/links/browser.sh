#!/usr/bin/env bash
# The same two kinds of map link in the phone's own browser, with and without a map app.
out=$1; mkdir -p "$out" web
cat > web/index.html <<'H'
<!doctype html><meta name=viewport content="width=device-width"><body style="font:40px sans-serif">
<p><a target=_blank rel=noopener href="geo:-37.8183,144.9671?q=-37.8183,144.9671(Flinders)">GEOLINK</a>
<p><a target=_blank rel=noopener href="intent:-37.8183,144.9671?q=-37.8183,144.9671(Flinders)#Intent;scheme=geo;S.browser_fallback_url=https%3A%2F%2Fwww.google.com%2Fmaps%2Fdir%2F%3Fapi%3D1%26destination%3D-37.8183%2C144.9671;end">INTENTLINK</a>
H
(cd web && python3 -m http.server 8000 >/dev/null 2>&1 &) ; sleep 1
adb root; sleep 3
echo 'chrome --disable-fre --no-default-browser-check --no-first-run' > c; adb push c /data/local/tmp/chrome-command-line
adb shell am set-debug-app --persistent com.android.chrome
adb shell pm list packages | grep -iE 'chrome|browser|webview'
for maps in with without; do
  if [ $maps = with ]; then adb shell pm enable com.google.android.apps.maps; else adb shell pm disable-user --user 0 com.google.android.apps.maps; fi
  for link in GEOLINK INTENTLINK; do
    adb shell am force-stop com.android.chrome; sleep 1
    adb shell am start -W -a android.intent.action.VIEW -d http://10.0.2.2:8000/ com.android.chrome >/dev/null; sleep 12
    adb shell uiautomator dump /sdcard/u.xml >/dev/null
    box=$(adb exec-out cat /sdcard/u.xml | tr '>' '\n' | grep "\"$link\"" | grep -oE 'bounds="[^"]*"' | grep -oE '[0-9]+' | tr '\n' ' ')
    set -- $box
    adb exec-out screencap -p > "$out/browser-$maps-$link-before.png"
    [ -n "$box" ] && adb shell input tap $((($1+$3)/2)) $((($2+$4)/2)); sleep 9
    echo "browser | $maps maps | $link | box $box -> $(adb shell dumpsys activity activities | grep -m1 topResumedActivity)"
    adb exec-out screencap -p > "$out/browser-$maps-$link.png"
  done
done
adb shell pm enable com.google.android.apps.maps
exit 0
