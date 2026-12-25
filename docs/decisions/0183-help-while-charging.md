# 0183. Help the network while charging (Android)

Status: **accepted** (2026-12-25, owner: the drawings in
[`help-while-charging.html`](../mockups/help-while-charging.html) and every suggestion in them). No DNA
hash change, no reset. Builds on [0182](./0182-phones-keep-their-own.md) and
[0037](./0037-sharding-policy.md).

## What it does
A phone keeps only its owner's things (ADR 0182). With this on, it also keeps a copy of everyone's
public posts and projects and serves them to others, but only while it charges **and** is on Wi-Fi
that isn't counted. Android only: iOS can't do it in the background.
- Off until someone turns it on. At most 5 GB to start with (2, 5, 10 or 20).
- No notification while it helps.
- Turning it off stops it at once and asks whether to remove the copy.

## A scheduled job, no foreground service
Android's `JobScheduler` runs a job of ours with these conditions: charging, network `NOT_METERED`,
storage not low. It is persisted, so it also comes back after a restart. Checked again on 25 Dec 2026
in Android's pages for version 16 and 17 (we target 37) and Google Play's policy:

| | |
|---|---|
| Time | While charging there are "no execution limits except for *restricted* standby bucket" (apps the person hardly uses). Android 16's new quotas don't apply then. A single job may still be ended after 10 minutes, and since Android 14 an app whose jobs run into that too often is held back; ours hand over before. |
| Not opened for 8 days | The app is then *restricted*, also while charging: one session of 10 minutes a day. So a phone whose owner doesn't open the app soon hardly helps. That can't be avoided without tricks Google forbids. |
| Notification, declaration | None for a job. Google Play asks for them for foreground services, and allows its transfer jobs only when the person starts each one. |
| Google Play on proxies | An app may only be a proxy for others when that is its main purpose. This isn't one: a phone passes on this network's own signed public posts, never somebody's traffic. The store and privacy texts should still say that it stores and passes on public posts when this is on. |
| Memory | Android 17 ends apps that use far too much. Only a real phone shows how close this comes. |

Rejected: a foreground service of type `dataSync` (6 hours a day, and Google wants to see the person
start each transfer), any foreground service started by a job (not allowed since Android 12), type
`specialUse` (reviewed one by one, same ban), and a user-initiated transfer job (has to be started on
the screen, and ends when "the transfer" does).

**Two jobs take turns.** Nine minutes into one, the other is asked for. When Android starts it, it
takes over and the first one finishes, so helping goes on without a gap and Android still decides each
time. The other is also asked for from the start, with a delay of 10 minutes, so it carries on when the
process is gone by then, for whatever reason. That alone isn't enough: Android was once more than 3
minutes late with such a delay (virtual phone, 25 Dec). A
stopped job never asks to be repeated: Android would wait longer after every stop, up to 5 hours. It
schedules a new one. The same when the app is closed while a job runs: left to itself, Android hadn't
started the job that was cut off again after 7 minutes (virtual phone, 25 Dec).

**It also looks itself**, every 5 seconds, whether the charger is in and the connection is Wi-Fi that
isn't counted, and stops without waiting for Android. Android's own condition is only "isn't counted",
which some mobile plans are too: there it doesn't help, and looks again an hour later.

## One node, with or without the app's window
Tauri starts with the window, and a job has none. So the job calls the app's library itself
(`native/door`, the only place with `unsafe`), and whichever comes first starts the node
(`native/src/engine.rs`). The other uses the same one:
- *The app is opened while a job helps:* it takes over the running node, and helping goes on.
- *The app is closed while helping:* its process ends, as always. Android starts the job again in a
  new one, without the window.
- *The job ends without a window:* the node says goodbye and closes, and the process goes once nothing
  else needs it. Never while a call or a notice is being shown.

`ndk-context` is patched for this: the job sets Android's context, and a second time, when the window
opens, closed the app. That is how the last mistake in this area looked (ADR 0179).

## Keeping, serving, and going back
`help_network` in `vendor/holochain` switches the public networks of a running phone.
- **It says it has everything only once that is so.** A phone that starts to copy waits until it has
  compared itself with somebody who has everything. One that had it all before may stand in at once
  when the server is down, as computers do (ADR 0182): that is what this is for.
- **"Everything" includes the newest.** Gossip's comparison leaves out the last 15 to 30 minutes and
  asks each peer for what is new since last time. While a phone keeps only its own things, peers name
  nothing and still say it is up to date. So a phone that then began to help said it had everything
  while the newest posts were missing, showed neither its owner nor others those posts, and copied
  nothing afresh after a removal. Now it doesn't remember that date while it keeps only its own
  things, and says it has everything once what was named to it is stored too
  (`vendor/holochain_p2p/src/keeping.rs`). A post that never arrives holds it up for 5 minutes at most.
- **Going back is said first**, before anything is written, so others stop asking at once. What was
  asked for just before may still arrive; it is refused. A phone asks for 8 MB at a time instead of
  100 MB, so that is little.
- A phone that loses power can't say anything. It stays listed for up to 20 minutes, which ADR 0187
  makes harmless.

## The limit
Holochain keeps all or nothing, so a limit can't make the copy smaller: the phone stops helping. It
does so 128 MB below the limit, and when less than 1 GB is free on the phone. **Once everything public
takes more than the limit, a phone with that limit no longer helps at all.** Its copy then serves
nobody until the limit is raised or the copy removed, and the page says it is paused.

**The page's numbers are measured, not estimated** (`crates/sp_charging`). *For the network* is what
the public networks' databases grew by while the phone helped. While it doesn't help it stores nothing
for others, so growth then is the person's own. *Space used* is everything else the app stores, except its
own code: made ready for the phone that is some 650 MB, the same for everyone, and it isn't "your posts,
projects and private chats". One thing can't be told apart: what the person writes or opens while
the phone helps counts as the copy's.

## Removing the copy
Holochain stores what a phone holds for others in the same tables as what its owner opened, and can't
tell them apart afterwards. So before copying starts, a table of our own notes everything that is
there. From then on it also notes everything the person's app reads (`copy_for_others.rs`,
`host_fn/opened.rs`). Removing deletes what is neither noted nor written by the person, gives the space
back, and reopens that network for a moment, because it remembers what it held.
- **It can be cut off at any moment.** What was noted goes last, so removing can be done again, and the
  app does the rest by itself when it is next opened. Half a copy is never taken for a whole one: that
  it was whole, and the sums gossip compares, are forgotten first.
- Private chats and events are networks of their own (ADR 0065), and this never opens them.
- What the person wrote on another device of theirs, and never opened on this phone, goes with the
  copy. It stays on that device and on the server, and comes back when it is opened.
- What was deleted by others stays deleted: such marks are kept with what they are about.
- What a phone stored for others before ADR 0182 counts as "was there", so it stays until the app is
  reinstalled.
- From the paused state, removing also turns helping off: the same copy would come straight back.
- Signing out removes everything and turns helping off for the next person.

## Not known without a real phone
Battery, heat, memory and data over a night, how soon Android starts the job, and whether an iPhone's
hotspot counts as metered.
