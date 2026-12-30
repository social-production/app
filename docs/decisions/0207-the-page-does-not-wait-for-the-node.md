# 0207. The app shows its page while its own node is still starting

Status: accepted (2026-12-30). No DNA hash change, no reset, no new design. Adds to
[0205](./0205-pages-open-whole.md) what its rule needs in the desktop and phone apps.

## Problem
A start of the desktop app was measured at 34 s, the first feed after signing up took its whole 20 s and was still
incomplete, and the feed at the next start filled in bit by bit. In browsers none of it happens. The causes, each seen
in a trace of the real Linux app on the live network:

- **29 of the 34 s were the test's.** GTK asks the desktop portal for its settings before any of our code runs, and on
  GitHub's Linux machines that portal can't start: 25 s until it gives up. With a message bus of its own the app was
  signed in after 3.4 to 4.8 s. A Linux computer with a broken portal has the same wait; Windows and macOS have no portal.
- **The page waited for the node.** The window opened once the node ran, about 2.3 s after the start.
- **The page gate opened on nothing.** Linux, macOS and iPhone start the app at `tauri://localhost`, whose path is
  empty. The gate took the empty path for "no page", so Home showed empty and filled in for 6 to 17 s.
- **The browser part's storage can go quiet.** In WebKit an IndexedDB question sometimes gets no answer until the next
  start: opening it, or reading it once it is open. Every read waits for the kept answers, so nothing was asked
  for 20 s. Seen only right after signing up, in about half of the test's rounds.
- **At the 20 s limit the feed opened empty.** From that moment its list was all cards instead of the first screenful, and
  nothing showed until every one of them had its photos: 3 to 14 s more.
- **Cards grew later.** A software project's card read its repository line by itself, after it was on screen.

## Decision
- **The window opens beside the node** (`native/src/lib.rs`). The page loads and shows the last feed's copy meanwhile;
  `account_state` and every other command a person can reach that early wait for the node (`steps::running`). A node that
  can't start answers them with its reason. Nothing can be written before the account is open, as before.
- **The app starts at `/`**, and an empty path counts as Home (`features/shell/pageAt.ts`).
- **The storage has 2 s** (`holo/keptAnswers.ts`), for opening and reading together, and for signing out. What it says
  later is still used, except for spaces written to meanwhile. Nothing is written to it before its owner was checked.
- **A card comes with its repository line** (`features/projects/feed/cardParts.ts`), like a post with its photo.
  Each card further down comes when its own parts are there, and none of them holds back the first screenful
  (`photoGate` in `feedPlace.svelte.ts`).
- **`discussion` is compiled ahead third** (`native/src/compiling.rs`): the first feed needs it.
- **The log says how far a start got** (`native/src/steps.rs`): `start: … after …`. In the page,
  `localStorage['sp-trace'] = '1'` keeps every question and its time in `window.spTrace`.

## Tests
`tests/desktop/restart.mjs` opens the real app a second time: the last feed shows before the node runs, and what is
on screen doesn't change when it does. `tests/ui/{pageAt,keptAnswers,cardParts,firstCards}.test.mjs`, and the tests in
`steps.rs` and `compiling.rs`. The desktop checks on GitHub have a message bus of their own.

## Not done
- The first feed right after signing up still waits for zomes to be compiled when somebody is quicker than the
  compiler (about 40 s on GitHub's machine for the first four). Shipping them compiled would end that.
- The index could carry the repository line, which saves one network read a card.
