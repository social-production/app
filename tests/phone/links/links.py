"""Taps the links of the real Directions sheet in the app and says which app came to the front."""
import json, re, sys, time, os
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
from screen import APP, Phone

out, name = sys.argv[1], sys.argv[2]
os.makedirs(out, exist_ok=True)
phone = Phone(out)
sh = lambda *a: phone.adb("shell", *a).decode("utf8", "replace")
MAPS = "com.google.android.apps.maps"

def front():
    found = re.search(r"(?:topResumedActivity|ResumedActivity).*? u\d+ ([\w.]+)/([\w.$]+)", sh("dumpsys", "activity", "activities"))
    return f"{found[1]}/{found[2]}" if found else "?"

def see(label, seconds=60):
    end = time.time() + seconds
    while time.time() < end:
        for n in phone.look():
            if label in n.said and n.package == APP:
                return n
        time.sleep(1)
    print("not seen:", label, phone.told())
    raise SystemExit(3)

def open_app():
    sh("am", "force-stop", APP); sh("input", "keyevent", "KEYCODE_HOME"); time.sleep(2)
    sh("am", "start", "-W", "-n", f"{APP}/.MainActivity")
    return see("Open directions", 240)

def tap(row, maps):
    phone.tap(open_app())
    if row != "Source link":
        time.sleep(1)
    else:
        sh("input", "keyevent", "KEYCODE_BACK"); time.sleep(1)
    phone.tap(see(row))
    seen = []
    for _ in range(8):
        time.sleep(1.5)
        f = front()
        if not seen or seen[-1] != f: seen.append(f)
    with open(f"{out}/{name}-{maps}-{row.replace(' ', '_')}.png", "wb") as f:
        f.write(phone.adb("exec-out", "screencap", "-p"))
    url = [l for l in sh("dumpsys", "activity", "activities").splitlines() if "dat=" in l and "topResumed" not in l][:1]
    return {"front": seen, "intent": (url or [""])[0].strip()[:220]}

print("geo handlers:", sh("cmd", "package", "query-activities", "--brief", "-a", "android.intent.action.VIEW", "-d", "geo:0,0?q=1,1"))
print("https handlers:", sh("cmd", "package", "query-activities", "--brief", "-a", "android.intent.action.VIEW", "-c", "android.intent.category.BROWSABLE", "-d", "https://example.org"))
sh("adb", "logcat", "-c")
results = {}
for maps in ("with-maps", "without-maps"):
    print(maps, sh("pm", "enable" if maps == "with-maps" else "disable-user", *([] if maps == "with-maps" else ["--user", "0"]), MAPS).strip())
    for row in ("Google Maps", "Your map app", "Waze", "Source link"):
        r = results[f"{maps} · {row}"] = tap(row, maps)
        print(f"{name} | {maps} | {row} -> {r}", flush=True)
sh("pm", "enable", MAPS)
with open(f"{out}/{name}-logcat.txt", "wb") as f: f.write(phone.adb("logcat", "-d"))
with open(f"{out}/{name}.json", "w") as f: json.dump(results, f, indent=1)
stuck = [k for k, r in results.items() if r["front"][-1].startswith(APP)]
print("\nNOTHING OPENED:" if stuck else "\nEvery link opened something.", *stuck, sep="\n  ")
sys.exit(1 if stuck else 0)
