"""python3 tests/phone/test_screen.py: the ticks before "Create account" are tapped, not the bar
over them, wherever the page happens to be scrolled to."""

import unittest

import screen
from screen import APP, Node, Phone

BAR = 2180  # the top of the bar on the virtual phone, whose screen is 2400 high


class Scrolled(Phone):
    """The last step of signing up, scrolled `by` pixels."""

    def __init__(self, by):
        super().__init__("out")
        self.by = by
        self.hit = None

    def _dump(self):
        top = 2560 - self.by
        return [
            Node("I am 18 or older", "android.widget.CheckBox", APP, 95, top, 147, top + 52),
            Node("Back", "android.widget.Button", APP, 42, BAR, 168, BAR + 126),
        ]

    def swipe(self, by=600):
        self.by += by

    def tap(self, node):
        y = (node.top + node.bottom) // 2
        self.hit = "Back" if y >= BAR else node.said


class Ticks(unittest.TestCase):
    def test_a_tick_behind_the_bar_is_scrolled_clear_first(self):
        screen.time.sleep = lambda _: None
        for by in range(200, 900, 20):
            phone = Scrolled(by)
            phone.tap(phone.find_clear("I am 18 or older"))
            self.assertEqual(phone.hit, "I am 18 or older", f"scrolled {by}")


unittest.main()
