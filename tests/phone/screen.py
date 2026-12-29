"""Reading and tapping the running emulator's screen, for signup.py. It moves other apps' boxes out
of the way, and never prints, photographs or keeps the 24 words."""

import re
import subprocess
import time
import xml.etree.ElementTree as ET
from typing import NamedTuple

APP = "org.socialproduction.app"
NAME = "Social Production"
# The steps that show the words or have them typed in.
SECRET = ("Your recovery phrase", "Check your phrase")


class NotReached(Exception):
    """The test never got as far as signing up: this says nothing about the app's sign-up."""


class Node(NamedTuple):
    said: str
    kind: str
    package: str
    left: int
    top: int
    right: int
    bottom: int


class Phone:
    def __init__(self, out):
        self.out = out
        self.started = time.time()
        self.boxes = 0  # how many boxes of other apps were put away
        self.froze = 0  # how often Android said our own app doesn't answer
        self.private = False  # whether the last look showed the words

    def log(self, text):
        print(f"[{time.time() - self.started:4.0f} s] {text}", flush=True)

    @staticmethod
    def adb(*args):
        """What adb printed. An emulator busy for a minute gives nothing, and is asked again."""
        try:
            return subprocess.run(["adb", *args], capture_output=True, timeout=60).stdout
        except subprocess.TimeoutExpired:
            return b""

    def look(self):
        """Everything on the screen in reading order, with other apps' boxes put away first."""
        for _ in range(6):
            nodes = self._dump()
            if not self._put_away(nodes):
                break
        said = {n.said for n in nodes}
        # Nothing of ours to read, between two pages or behind a box: keep to the last answer.
        if any(n.package == APP for n in nodes):
            self.private = any(s in said for s in SECRET)
        return nodes

    def _dump(self):
        # Without this, a dump that fails would show the screen of the last one that worked.
        self.adb("shell", "rm", "-f", "/sdcard/ui.xml")
        self.adb("shell", "uiautomator", "dump", "/sdcard/ui.xml")
        raw = self.adb("exec-out", "cat", "/sdcard/ui.xml").decode("utf8", "replace")
        self.adb("shell", "rm", "-f", "/sdcard/ui.xml")
        try:
            found = ET.fromstring(raw).iter("node")
        except ET.ParseError:
            return []
        out = []
        for n in found:
            box = [int(v) for v in re.findall(r"-?\d+", n.get("bounds", ""))]
            said = (n.get("text") or n.get("content-desc") or "").strip()
            if len(box) == 4 and box[2] > box[0] and box[3] > box[1]:
                out.append(Node(said, n.get("class", ""), n.get("package", ""), *box))
        return out

    def _put_away(self, nodes):
        """Close a box Android or another app put over ours. True when there was one."""
        title = next(
            (n for n in nodes if re.search(r"isn.t responding|keeps stopping|has stopped", n.said)),
            None,
        )
        by_label = {n.said: n for n in nodes}
        if title:
            ours = NAME in title.said
            self.froze += ours
            # "Wait" for ours. Another app that still doesn't answer is closed.
            wanted = ["Wait"] if ours or self.boxes < 2 else ["Close app", "Wait"]
            button = next((by_label[w] for w in [*wanted, "Close app", "OK"] if w in by_label), None)
        elif nodes and all(n.package != APP for n in nodes):
            wanted = ("Don’t allow", "Don't allow", "Not now", "No thanks", "Got it")
            button = next((by_label[w] for w in wanted if w in by_label), None)
        else:
            return False
        if not button:
            return False
        self.boxes += 1
        self.log(f"put away a box: {title.said if title else 'a question'} -> {button.said}")
        self.tap(button)
        return True

    def picture(self, name):
        """A picture for the run's artifacts, never one with the words on it."""
        self.look()
        if self.private:
            self.log(f"no picture “{name}”: the words are on the screen")
            return
        with open(f"{self.out}/{name}.png", "wb") as f:
            f.write(self.adb("exec-out", "screencap", "-p"))

    def told(self):
        """What the screen says, for the log."""
        texts = [n.said for n in self.look() if n.said]
        return "(not shown: the words are on the screen)" if self.private else texts

    def tap(self, node):
        x, y = (node.left + node.right) // 2, (node.top + node.bottom) // 2
        self.adb("shell", "input", "tap", str(x), str(y))
        time.sleep(1)

    def swipe(self, by=600):
        """Scroll down by so many pixels (up when negative)."""
        start = 1500 if by > 0 else 900
        self.adb("shell", "input", "swipe", "500", str(start), "500", str(start - by), "300")
        time.sleep(1)

    def to_front(self):
        """Our app again, when something else (the home screen, settings) is in front."""
        nodes = self.look()
        if nodes and all(n.package != APP for n in nodes):
            self.log("the app wasn't in front: opening it again")
            self.adb("shell", "am", "start", "-W", "-n", f"{APP}/.MainActivity")

    def frozen_by_translation(self):
        """The app froze at its start in a way only a phone that translates ARM code has: iroh's
        netwatch runs Android's `ip` to find the route, and the new process never becomes `ip`, so
        there are two of ours. The app waits for it for good (3 of 7 starts of one build, 25 Dec 2026)."""
        return len(self.adb("shell", "pidof", APP).split()) > 1

    def start_again(self):
        self.adb("shell", "am", "force-stop", APP)
        time.sleep(3)
        self.adb("shell", "am", "start", "-W", "-n", f"{APP}/.MainActivity")

    def find(self, label, seconds=60, scroll=True, kind=""):
        end = time.time() + seconds
        while time.time() < end:
            for n in self.look():
                if n.said == label and kind in n.kind and n.package == APP:
                    return n
            self.to_front()
            if scroll:
                self.swipe()
            time.sleep(1)
        raise NotReached(f"never saw “{label}” in {seconds} s")

    def find_clear(self, label, tries=6):
        """`find`, with what it found scrolled out from under the step's bottom bar: Android reports
        what is behind the bar too, and a tap there lands on the bar's round "Back"."""
        for _ in range(tries):
            self.find(label)
            nodes = self.look()  # one look for both, so neither has moved since
            node = next((n for n in nodes if n.said == label and n.package == APP), None)
            bar = max((n.top for n in nodes if n.said == "Back" and "Button" in n.kind), default=None)
            if node and (bar is None or node.bottom <= bar):
                return node
            self.swipe(300)
        raise NotReached(f"“{label}” stayed behind the bottom bar")

    def fields(self):
        return [n for n in self.look() if n.kind.endswith("EditText")]

    def write(self, index, text):
        """Type into the field with this number until it holds the text, in case letters get lost.
        What it holds is only compared, never logged."""
        for _ in range(4):
            for _ in range(10):
                fields = self.fields()
                if len(fields) > index:
                    break
                time.sleep(1)
            else:
                raise NotReached(f"field {index + 1} of this step never showed")
            if fields[index].said == text:
                return
            self.tap(fields[index])
            if fields[index].said:
                self.adb("shell", "input", "keyevent", "KEYCODE_MOVE_END")
                self.adb("shell", "input", "keyevent", *["KEYCODE_DEL"] * (len(text) + 12))
            self.adb("shell", "input", "text", text)
            time.sleep(2)
        fields = self.fields()
        if len(fields) <= index or fields[index].said != text:
            raise NotReached(f"typed into field {index + 1} four times and it holds something else")

    def go_on(self, button, to, seconds=90):
        """Tap this step's button until the next step, known by the text `to`, is there."""
        end = time.time() + seconds
        while time.time() < end:
            self.tap(self.find(button, kind="Button"))
            for _ in range(4):
                if any(n.said == to for n in self.look()):
                    return
                time.sleep(1)
        raise NotReached(f"tapped “{button}” for {seconds} s and “{to}” never came")

    def save_log(self, name, words):
        """Android's log, without any line that holds one of the typed commands or several words."""
        text = self.adb("logcat", "-d").decode("utf8", "replace")
        with open(f"{self.out}/{name}", "w", encoding="utf8") as f:
            for line in text.splitlines():
                here = set(re.findall(r"[a-z]+", line))
                if "input text" not in line and len(here & set(words)) < 3:
                    f.write(line + "\n")
