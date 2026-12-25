#!/usr/bin/env python3
"""Help the network while charging (ADR 0183) on the running emulator, signed up (after signup.py):
turn it on, take the charger and the Wi-Fi away, with the app open and without it, open the app on
top of a job, remove the copy, and fill the phone. The charger is Android's own pretend one; the
Wi-Fi and the network are real.   python3 tests/phone/helping.py <out>"""
import re
import sys
import time

from screen import APP, NotReached, Phone

phone = Phone(sys.argv[1])
started = time.time()
problems = []


def sh(*args):
    return phone.adb("shell", *args).decode("utf8", "replace").strip()


def said():
    """What the helping wrote down since the last `forget`, oldest first."""
    lines = phone.adb("logcat", "-d", "-v", "brief", "-s", "SpHelp:I").decode("utf8", "replace")
    return [line.split("): ", 1)[1].strip() for line in lines.splitlines() if "): " in line]


def forget():
    phone.adb("logcat", "-c")


def until(what, ready, seconds, fatal=True):
    """Wait for `ready`, say how long it took, and note it when it never comes."""
    begun = time.time()
    while time.time() - begun < seconds:
        if ready():
            print(f"[{time.time() - started:4.0f}s] {what}: after {time.time() - begun:.0f} s")
            return True
        time.sleep(1)
    print(f"::{'error' if fatal else 'warning'}::{what}: not within {seconds} s. It said {said()}")
    if fatal:
        problems.append(what)
        phone.picture(f"never-{len(problems)}")
    return False


def pid():
    return sh("pidof", APP)


def helping():
    return any(line.startswith("helping") for line in said())


def plug(on):
    if on:
        sh("dumpsys", "battery", "set", "ac", "1")
        sh("dumpsys", "battery", "set", "status", "2")
    else:
        sh("dumpsys", "battery", "unplug")


def in_front():
    """Whether the app is what the phone shows."""
    all_of_it = sh("dumpsys", "activity", "activities")
    return any(APP in line for line in all_of_it.splitlines() if "ResumedActivity" in line)


def open_page():
    sh("am", "start", "-n", f"{APP}/.MainActivity", "--es", "sp_link", "/network")
    phone.tap(phone.find("This device", scroll=False, seconds=90))
    phone.find("What this phone keeps", scroll=False)


def switch():
    """The switch beside its name."""
    phone.find("Help the network while charging", scroll=False)
    return next(n for n in phone.look() if "Switch" in n.kind or "ToggleButton" in n.kind)


def memory():
    total = re.search(r"TOTAL PSS:\s+(\d+)", sh("dumpsys", "meminfo", APP))
    return f"{int(total.group(1)) // 1024} MB" if total else "unknown"


def with_the_app_open():
    plug(False)
    sh("svc", "data", "disable")
    open_page()
    phone.picture("5-off")
    forget()
    phone.tap(switch())
    time.sleep(2)
    phone.picture("6-waiting")
    time.sleep(10)
    if said():
        problems.append("it started without a charger")
    plug(True)
    if not until("on the charger, Android starts it", helping, 180):
        print(sh("dumpsys", "jobscheduler", APP)[:6000])
        return
    until("it has all of it", lambda: "helping, all of it" in said(), 420, fatal=False)
    time.sleep(6)
    phone.picture("7-helping")
    print("the page:", [n.said for n in phone.look() if n.said])
    forget()
    plug(False)
    until("unplugged, it stops", lambda: "stopped" in said(), 30)
    time.sleep(4)
    phone.picture("8-unplugged")


def without_the_app():
    before = pid()
    sh("input", "keyevent", "HOME")
    time.sleep(3)
    sh("am", "kill", APP)
    until("the app is gone", lambda: pid() != before, 60)
    forget()
    plug(True)
    if not until("without the app, Android starts it", helping, 240):
        print(sh("dumpsys", "jobscheduler", APP)[:6000])
        return
    print("the app in front meanwhile:", in_front(), "- memory:", memory())
    until("it has all of it", lambda: "helping, all of it" in said(), 420, fatal=False)
    forget()
    sh("svc", "wifi", "disable")
    until("without Wi-Fi, it stops", lambda: "stopped" in said(), 30)
    until("and its process goes", lambda: not pid(), 90)
    sh("svc", "wifi", "enable")
    until("Wi-Fi again, Android starts it again", helping, 300)


def the_app_on_top():
    """One node: the app takes over the one the job started, and gives it back by closing."""
    job = pid()
    forget()
    open_page()
    if pid() != job:
        problems.append("opening the app started another process")
    time.sleep(8)
    phone.picture("9-opened-on-top")
    log = phone.adb("logcat", "-d").decode("utf8", "replace")
    print("same node:", "the node is running already" in log)
    if "the node is running already" not in log:
        problems.append("the app didn't take over the node")
    if "stopping" in said():
        problems.append("opening the app stopped the helping")
    task = re.search(rf"taskId=(\d+): {re.escape(APP)}", sh("am", "stack", "list"))
    if not task:
        print("::warning::the app's task wasn't found, so closing it isn't tried")
        return
    forget()
    sh("am", "stack", "remove", task.group(1))
    until("closed, its process goes", lambda: pid() != job, 60)
    if not until("and Android starts it again without the app", helping, 420):
        print(sh("dumpsys", "jobscheduler", APP)[:6000])


def a_long_stretch():
    """Android may end a job after 10 minutes. Before that the other one takes over."""
    if not helping():
        return
    forget()
    if not until("the next job takes over", lambda: any("started" in s for s in said()), 620):
        print(sh("dumpsys", "jobscheduler", APP)[:6000])
    time.sleep(15)
    if "stopping" in said():
        problems.append("helping stopped as the jobs took turns")
    print("the turns:", said())


def opened_right_after():
    """The node a job started has just closed, and its process isn't gone yet."""
    job = pid()
    forget()
    plug(False)
    if not until("unplugged without the app, it stops", lambda: "stopped" in said(), 30):
        return
    open_page()
    print("the same process:", pid() == job)
    time.sleep(12)
    phone.picture("9b-opened-right-after")
    if not in_front():
        problems.append("the app closed after being opened right after a job")


def removing():
    forget()
    plug(True)
    until("helping again with the app open", helping, 300)
    open_page()
    phone.tap(switch())
    until("turned off, it stops", lambda: "stopped" in said(), 30)
    if not any(n.said == "Remove copy" for n in phone.look()):
        print("::warning::there was no copy to remove")
        return
    phone.picture("10-remove")
    phone.tap([n for n in phone.look() if n.said == "Remove copy" and "Button" in n.kind][-1])
    gone = lambda: not any("Remov" in n.said or "Free up" in n.said for n in phone.look())
    until("the copy is removed", gone, 180)
    phone.picture("11-removed")
    print("the page:", [n.said for n in phone.look() if n.said])
    sh("am", "start", "-n", f"{APP}/.MainActivity", "--es", "sp_link", "/profile")
    time.sleep(15)
    phone.picture("12-own-profile")
    print("the profile:", [n.said for n in phone.look() if n.said][:30])


def low_on_space():
    """The phone fills up while it helps. It leaves a gigabyte alone, whatever the limit."""
    open_page()
    forget()
    if not any(n.said.startswith("Keeps a copy of") for n in phone.look()):
        problems.append("helping isn't off, so filling the phone wasn't tried")
        return
    phone.tap(switch())
    if not until("turned on again, it helps", helping, 300):
        return
    free = int(sh("df", "-k", "/data/local/tmp").splitlines()[-1].split()[3])
    sh("fallocate", "-l", str((free - 700 * 1024) * 1024), "/data/local/tmp/full")
    print("free now:", sh("df", "-h", "/data/local/tmp").splitlines()[-1].split()[3])
    until("with little space left, it pauses", lambda: "low" in said() and "stopped" in said(), 30)
    time.sleep(4)
    phone.picture("13-low-on-space")
    if not any("low on space" in n.said for n in phone.look()):
        problems.append("the page doesn't say that the phone is low on space")
    sh("rm", "/data/local/tmp/full")


steps = [with_the_app_open, without_the_app, the_app_on_top, a_long_stretch]
for step in [*steps, opened_right_after, removing, low_on_space]:
    print(f"-- {step.__name__.replace('_', ' ')}", flush=True)
    try:
        step()
    except NotReached as e:
        problems.append(f"{step.__name__}: {e}")
        phone.log(f"on the screen: {phone.told()}")
        phone.picture(f"stuck-{step.__name__}")
phone.save_log("logcat-helping.txt", [])
sh("dumpsys", "battery", "reset")
sys.exit(f"::error::{problems}" if problems else 0)
