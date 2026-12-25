"""Reading the screen of the running emulator and tapping on it, as a person would. The pictures go
to the folder given as the script's first argument."""
import re
import subprocess
import sys
import time
import xml.etree.ElementTree as ET

OUT = sys.argv[1]


def adb(*args):
    return subprocess.run(["adb", *args], capture_output=True, timeout=60).stdout


def picture(name):
    with open(f"{OUT}/{name}.png", "wb") as f:
        f.write(adb("exec-out", "screencap", "-p"))


def screen():
    """What is on the screen: (text, class, left, top, right, bottom), in reading order."""
    adb("shell", "uiautomator", "dump", "/sdcard/ui.xml")
    raw = adb("exec-out", "cat", "/sdcard/ui.xml").decode("utf8", "replace")
    try:
        nodes = ET.fromstring(raw).iter("node")
    except ET.ParseError:
        return []
    out = []
    for n in nodes:
        box = [int(v) for v in re.findall(r"-?\d+", n.get("bounds", ""))]
        said = (n.get("text") or n.get("content-desc") or "").strip()
        if len(box) == 4 and box[2] > box[0] and box[3] > box[1]:
            out.append((said, n.get("class", ""), *box))
    return out


def tap(box):
    adb("shell", "input", "tap", str((box[2] + box[4]) // 2), str((box[3] + box[5]) // 2))
    time.sleep(1)


def find(label, seconds=60, scroll=True, kind=""):
    end = time.time() + seconds
    while time.time() < end:
        nodes = screen()
        for n in nodes:
            if n[0] == label and kind in n[1]:
                return n
        if scroll:
            adb("shell", "input", "swipe", "500", "1500", "500", "900", "300")
        time.sleep(1)
    picture("stuck")
    print([n[0] for n in screen() if n[0]])
    sys.exit(f"::error::never saw “{label}”")


def fields():
    return [n for n in screen() if n[1].endswith("EditText")]


def write(box, text):
    tap(box)
    adb("shell", "input", "text", text)
    time.sleep(1)
