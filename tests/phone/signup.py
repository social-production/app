#!/usr/bin/env python3
"""Sign up in the Android app on the running emulator, as a person would: read the screen, tap,
type. Run after opens.sh, with the app open and signed out.   python3 tests/phone/signup.py <out>"""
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


name = f"phone{int(time.time()) % 1000000}"
tap(find("Sign up", scroll=False))
time.sleep(4)
picture("1-onboarding")
if not fields():
    tap(find("Sign up", scroll=False, kind=""))
    time.sleep(2)
write(fields()[0], name)
tap(find("Next", kind="Button"))
find("Your recovery phrase", scroll=False)
words = {}
for _ in range(8):
    texts = [n[0] for n in screen() if n[0]]
    said = " ".join(texts)
    for number, word in re.findall(r"\b(\d{1,2})[.)]?\s+([a-z]{3,8})\b", said):
        words[int(number)] = word
    if len(words) >= 24:
        break
    adb("shell", "input", "swipe", "500", "1500", "500", "1100", "300")
    time.sleep(1)
print(f"read {len(words)} words")
tap(find("I've written them down", kind="Button"))
time.sleep(1)
asked = [int(m.group(1)) for n in screen() if (m := re.fullmatch(r"Word #(\d+)", n[0]))]
asked = list(dict.fromkeys(asked))
print(f"asked for words {asked}")
picture("2-check")
for i, number in enumerate(asked):
    write(fields()[i], words[number])
tap(find("Next", kind="Button"))
tap(find("I agree to the community agreement"))
picture("3-agree")
tap(find("Create account", kind="Button"))
started = time.time()
while time.time() - started < 150:
    said = [n[0] for n in screen() if n[0]]
    if any(t.startswith(("Home", "Global")) for t in said) and "Sign up" not in said:
        print(f"signed up as {name} in {int(time.time() - started)} s")
        time.sleep(5)
        picture("4-signed-up")
        sys.exit(0)
    if any("Request timed out" in t for t in said):
        break
    time.sleep(3)
picture("stuck")
print([n[0] for n in screen() if n[0]])
sys.exit("::error::signing up didn't finish")
