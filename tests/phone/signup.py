#!/usr/bin/env python3
"""Sign up in the Android app on the running emulator, as a person would: read the screen, tap,
type. Run after opens.sh, with the app open and signed out.
    python3 tests/phone/signup.py <out> [--rehearse]
--rehearse stops before "Create account", so nothing is made on the live network.

It ends with one of:
  0  "signed up as …"
  1  "signing up failed": the app was asked to make the account and didn't
  3  "the test never got to signing up": something was in the way, sign-up wasn't tried
"""

import re
import sys
import time

from screen import NAME, NotReached, Phone

CREATE = "Create account"
ADULT = "I am 18 or older"
AGREE = "I agree to the community agreement"
LINKS = ("Privacy policy", "Child safety rules")  # between the ticks and the button
PAGE = 240  # the slowest virtual phone (ARM, translated) needs minutes to show the first page
FINISH = 240
TRIES = 2  # a person who reads "Try again" does: the app then finishes the same account


class Failed(Exception):
    """The app was asked to make the account and didn't."""


def to_the_form(phone):
    """From the first page to the empty name field."""
    try:
        phone.find("Sign up", seconds=PAGE // 2, scroll=False)
    except NotReached:
        if phone.frozen_by_translation():
            print("::warning::The app froze at its start, waiting for Android's `ip`. Started again.")
            phone.start_again()
        phone.find("Sign up", seconds=PAGE, scroll=False)
    phone.log("the first page is there")
    for _ in range(4):
        if phone.fields() and any(n.said == "Next" for n in phone.look()):
            return
        phone.tap(phone.find("Sign up", scroll=False))
        time.sleep(4)
    raise NotReached("tapped “Sign up” four times and the name field never showed")


def numbered(said):
    """The numbered words in this text. "These 24 words are your account" isn't one of them: "words"
    is in no recovery phrase, and as word 24 it made one run in eight fail."""
    found = re.findall(r"\b(\d{1,2})[.)]?\s+([a-z]{3,8})\b", said)
    return {int(number): word for number, word in found if word != "words"}


def read_words(phone):
    words = {}
    for _ in range(10):
        said = " ".join(n.said for n in phone.look() if n.said)
        words.update(numbered(said))
        if all(n in words for n in range(1, 25)):
            break
        phone.swipe(400)
    phone.log(f"read {len(words)} words")
    return words


def fill_in(phone, name):
    """Everything up to the last button. Gives the words, which never leave this process."""
    to_the_form(phone)
    phone.picture("1-onboarding")
    phone.write(0, name)
    phone.go_on("Next", to="Your recovery phrase")
    words = read_words(phone)
    phone.go_on("I've written them down", to="Check your phrase")
    said = [re.fullmatch(r"Word #(\d+)", n.said) for n in phone.look()]
    asked = list(dict.fromkeys(int(m.group(1)) for m in said if m))
    phone.log(f"asked for words {asked}")
    if not asked or any(n not in words for n in asked):
        raise NotReached("couldn't read the words the app asks for")
    for i, number in enumerate(asked):
        phone.write(i, words[number])
    phone.go_on("Next", to="Before you join")
    phone.tap(phone.find_clear(ADULT))
    phone.tap(phone.find_clear(AGREE))
    phone.picture("3-agree")
    return list(words.values())


def complaint(phone):
    """What the app says went wrong: the line between the agreement and the button."""
    for _ in range(4):
        texts = [n.said for n in phone.look() if n.said]
        if AGREE in texts:
            after = texts[texts.index(AGREE) + 1 :]
            known = (AGREE, *LINKS, CREATE, "Back", NAME, "Just looking?", "English")
            told = [t for t in after if t not in known and "without an account" not in t]
            if told:
                return " / ".join(told)
        phone.swipe()
    return "the app showed no reason"


def signed_in(texts):
    return "Sign up" not in texts and any(t.startswith(("Home", "Global")) for t in texts)


def create(phone):
    """Tap the last button and wait. Raises Failed with the app's own words."""
    phone.tap(phone.find(CREATE, kind="Button"))
    started, left, last, told = time.time(), False, None, []
    while time.time() - started < FINISH:
        texts = [n.said for n in phone.look() if n.said]
        if signed_in(texts):
            return int(time.time() - started)
        waiting = next((t for t in texts if t.endswith("…") and len(t) > 12), None)
        if waiting and waiting != last:
            phone.log(waiting)
            last = waiting
        if CREATE in texts:
            took = int(time.time() - started)
            if left or took > 15:
                raise Failed(f"after {took} s the app said: {complaint(phone)}")
        elif texts:
            left = True
        told = texts or told
        time.sleep(2)
    raise Failed(f"nothing after {FINISH} s; the screen says {told}")


def sign_up(phone, name):
    reasons = []
    for attempt in range(1, TRIES + 1):
        try:
            seconds = create(phone)
        except Failed as e:
            reasons.append(str(e))
            phone.log(f"try {attempt} failed: {e}")
            phone.picture(f"failed-{attempt}")
            if CREATE not in [n.said for n in phone.look()]:
                break
            continue
        extra = f" (try {attempt}; before that: {'; '.join(reasons)})" if reasons else ""
        phone.log(f"signed up as {name} in {seconds} s{extra}")
        if extra:
            print(f"::warning::Signing up needed {attempt} tries: {'; '.join(reasons)}", flush=True)
        time.sleep(5)
        phone.picture("4-signed-up")
        return
    raise Failed("; ".join(reasons))


def first_project(phone):
    """How long a first project takes to open. It only looks, and never fails the run: what is on the
    live network changes. A look at the screen takes 2-4 s, so the times are that rough."""
    nodes = [n for n in phone.look() if n.said]
    # A card: its line "Project · Plan · 2d", then the title at the left edge below it.
    meta = next((n for n in nodes if " · " in n.said or n.said == "·"), None)
    title = meta and next(
        (n for n in nodes if n.top > meta.bottom and n.left < 80 and "Button" not in n.kind), None
    )
    if not title:
        phone.log("no project in sight to open")
        return
    phone.tap(title)
    started, shown = time.time(), None
    while time.time() - started < 120:
        texts = [n.said for n in phone.look() if n.said]
        there = any(t.startswith("Started by") for t in texts)
        if there and shown is None:
            shown = int(time.time() - started)
            phone.log(f"“{title.said}” opened in {shown} s")
        if any("Unnamed" in t for t in texts):
            phone.log("someone shows as Unnamed")
        if there and not any(t == "…" or "…," in t or t.endswith(" …") for t in texts):
            phone.log(f"with everyone's names after {int(time.time() - started)} s")
            break
        time.sleep(1)
    else:
        phone.log(f"“{title.said}” wasn't complete after 120 s")
    phone.picture("5-first-project")


def main():
    phone = Phone(sys.argv[1])
    name = f"phone{int(time.time()) % 1000000}"
    words = []
    code = 0
    try:
        words = fill_in(phone, name)
        if "--rehearse" in sys.argv:
            phone.log("rehearsal: everything up to “Create account” works, nothing was made")
        else:
            sign_up(phone, name)
            first_project(phone)
    except NotReached as e:
        phone.log(f"on the screen: {phone.told()}")
        phone.picture("stuck")
        print(f"::error::The test never got to signing up, so sign-up is unproven: {e}")
        code = 3
    except Failed as e:
        phone.log(f"on the screen: {phone.told()}")
        print(f"::error::Signing up failed: {e}")
        code = 1
    if phone.froze:
        print(f"::warning::Android said {phone.froze} times that our app doesn't answer.")
    phone.save_log("logcat-signup.txt", words)
    sys.exit(code)


if __name__ == "__main__":
    main()
