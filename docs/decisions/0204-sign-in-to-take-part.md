# 0204. "Sign in to take part", and back to the same place

Status: accepted (owner, 29 December 2026, from the drawing "6-sign-in-prompt"). It reverses the
owner's choice of 17 November 2026 that a guest goes straight to the sign-up page with no pop-up.

## Context

Someone signed out could press Yes or No on a decision. The app said "You voted", then "Your vote
didn't go through. Sign in to continue. Try again", with no way to sign in. Other actions jumped to
the sign-up page and forgot where the person was.

## Decision

- **One sheet for everything that needs an account**: "Sign in to take part", with Log in and Sign
  up. It opens over the page, and closing it changes nothing.
- **One way in the code.** Everything asks `requireViewer()` (`stores/authNotice.svelte.ts`) before
  it does or shows anything. Votes ask in `heldVotes.hold`, so no vote is ever shown as cast by
  someone signed out. Someone whose device has an account but is still connecting is not asked.
- **Links to pages for members** (Create, Messages, Calendar …; `features/shell/memberPages.ts`,
  checked against the routes) ask too, and lead there after signing in. An address that is typed
  or opened from outside still goes to the sign-up page, as there is no page to stay on.
- **Back to the same place** after Log in and after Sign up: the page, its open tab, how far down
  they were, and the sheets that were open (`stores/signInPlace.ts`, kept in the tab for an hour).
  Signing in makes the page anew, so each tab and sheet is opened again by pressing the button
  that opened it. Only tabs, the map's button and buttons marked `data-opens="<what>"` are ever
  pressed, and only the very same one; a marked button may only open something, and
  `tests/signInPlace.test.mjs` lists them all. If it is gone, nothing is pressed. As soon as the
  person touches the page, it stops.
- **Nothing is done for them.** The press that asked to sign in is never repeated: they vote,
  join or borrow themselves.

## Consequences

- What was typed in a form before being asked is not kept; the forms ask before they open.
- The + still opens "Sign in to create", and the Sign in buttons still go straight to the page;
  both now come back to where the person was.
