# 0183. Help the network while charging (Android)

Status: **proposed** (2026-12-24). The owner wants the feature; the screens in
[`help-while-charging.html`](../mockups/help-while-charging.html) wait for their OK, and nothing of it is
in the app yet. Builds on [0182](./0182-phones-keep-their-own.md) and
[0037](./0037-sharding-policy.md).

## What it does
A phone keeps only its owner's things (ADR 0182). With this on, it also keeps a copy of everyone's
public posts and projects and serves them to others, but only while it charges **and** is on Wi-Fi
that isn't counted. Off until someone turns it on, with a storage limit. Android only: iOS can't do
it in the background.

**The network side works.** `tests/scenarios/tests/helping_phone.rs`: a running phone switched over
(`keep_everything`, ADR 0182), had everything after 3 s, served a new phone with no computer left,
and said it stopped 1 s after it was switched back. The test network is tiny, so the 3 s says
nothing about a real one.

## Decision: a scheduled job, no foreground service
Android's `JobScheduler` runs a job of ours with these conditions: charging, network
`NOT_METERED`, storage not low. It is persisted, so it also comes back after a restart. When a
condition stops being true, Android stops the job and the phone goes back to its own things.

Why not the others (Android's pages, read on 24 Dec 2026):

| Way | Why not |
|---|---|
| Foreground service, type `dataSync` | At most 6 hours in 24 since Android 15. Google Play wants a video in which the person starts each transfer, "not automatic background tasks". |
| Foreground service, any type, started by a job | Since Android 12 an app can't start one from the background, and jobs aren't an exception. |
| Type `specialUse` | Reviewed case by case by Google Play, and it has the same ban on starting. |
| User-initiated data transfer job | Has to be started while the app is on the screen, and ends when "the transfer" does. |

**What a job costs us**
- *Time.* Android stops a job after 10 minutes if the phone is busy, otherwise it may go on. While
  charging, the usual limits for jobs don't apply, except to apps the person rarely uses that Android
  has put in the "restricted" group. So it helps in long stretches at night, not without a gap.
- *No notification* is required, so there is none.
- *Google Play.* A job needs no declaration or video. The store listing and privacy text should say
  that the phone can store and pass on public posts when this is on.
- *Hotspots.* We ask Android whether the network is metered. It normally says so for another
  Android phone's hotspot. We found no promise that it does for every hotspot, so this needs a
  try with an iPhone's.

## The storage limit
Holochain keeps all or nothing, so a limit can't make the copy smaller. The phone stops helping when
the copy reaches the limit: it says it keeps nothing of others, and nothing is added. 5 GB is
suggested. Getting the space back is not solved: Holochain has no way to drop what it holds for
others and keep the rest. The simplest way we see is to open the public networks again from an empty
database once everything the person wrote is safely elsewhere (ADR 0092 checks that already).

## Still to build, after the OK
1. **Running without the app on the screen.** Today the node is started by the app's window. A job can
   wake the app without one, so the node has to start by itself, and hand over when the window opens.
   This is the largest part, and it needs trying on real phones: the last mistake in this
   area closed the app at every start (ADR 0179).
2. The job, the page, the limit, and removing the copy.
3. Measuring battery, heat and data for a night on a real phone.

Until 1 is done, a job could only help while the app is still open in the background.
