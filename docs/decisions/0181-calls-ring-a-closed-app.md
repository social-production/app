# 0181. A call rings a phone whose app is closed

Status: **accepted** (2026-12-24, asked by the owner: crucial for adoption). No DNA hash change, no reset.
Builds on [0050](./0050-voice-calls-direct-signals.md), [0108](./0108-push-notifications.md),
[0150](./0150-push-relays.md) and [0175](./0175-one-person-many-devices.md).

## Context
ADR 0150 built the receiving half of a call push (the relay's `call` flag, Android's full-screen
notification), but nothing ever sent a notice of kind `call`: calls used direct signals only, which a
closed app can't hear. The caller also gave up after 15 s, less than a closed app needs to be woken,
opened and connected (5.5 s to the feed on a Galaxy S26, and more until it is in touch).

Reading the code for this turned up three faults in what was there:
- **No push reached a closed app at all since ADR 0175.** A phone registered with its relay under its
  *device's* key, and notices are addressed to the *person*, so the relay never found a device. The
  person's list of devices was read by the device's key too, so each device that joined replaced the
  others.
- **Blocks weren't applied to calls**, nor to any push the phone shows. A failed read of the block
  list also counted as "nobody is blocked" until the app was restarted.
- A caller's device this app hadn't met yet was remembered as an unknown person, so every later ring
  from it was ignored until a restart.

## Decision

**Three notices.** Starting a call also sends a notice of kind `call`, with a link naming the chat and
the call. `missed-call` follows if the caller gives up, `call-over` if the call was answered or
declined on one device. They go through the relays like any notice. The website's server no longer
pushes them by itself, because its copy doesn't say who sent it.

**How long the caller waits** (`domain/callTiming.ts`). It first asks whether the other person has
any device a push can wake (their public route).
- None, and no open app answers: "Not available right now" after 15 s, as before.
- Some: 60 s. A push takes about 5 s, the phone rings for 45 s, and an app opened at the last moment
  needs about 10 s. Nobody by then: "Not available right now".
- An open app is ringing: 45 s (60 s if others may still wake), and an app that opened late always
  gets 25 s. Then "No answer".

The invite repeats every 2.5 s until someone answers, not only until the first device rings, and so
does "accept" until the caller's offer arrives. Direct signals are best effort and a phone that has just
started may not be in touch yet.

**The phone rings by itself.** The notification uses Android's own call style with Answer and Decline,
the phone's ringtone and vibration, repeated by the system until it is dealt with or 45 s pass. While
locked it opens the app over the lock screen, and the page draws the call before anything else, from
what the phone already knows. When the call leaves the screen the lock screen closes over the app
again. If Android doesn't allow the full screen (14 and later), the same notification shows at the top
of the screen and rings the same; Settings › Notifications then has a row that opens the system's
page for it.

**Who may ring is decided on the phone.** A push arrives when nothing can be looked up. So while the
app is open it writes down the other person of each direct chat, without those you blocked, and the
devices of those you did (`services/callers.ts`). A sealed notice proves which device wrote it; it now
also carries that device's pass, and the phone checks the pass's signatures itself. Only a person on the
list, calling in their own chat, rings, under the name you know them by. Anything from someone you
blocked is dropped, calls or not. A call that can't be opened doesn't ring. The service worker does
the same for browsers.

**Several devices.** Each device gives itself a random name for the session. The first to accept has the
call; the caller tells the others (`taken`), and they say "Answered on another device". Declining on
one ends the call for all. A device that closes, or is busy, doesn't end a call another one has.

**What others learn.** The relay and Google see one more "wake device X" with the call flag, as ADR 0150
planned, and a later "wake device X" without it. Who is calling, the chat, the call and the pass are
inside the sealed part.

## Consequences
- Coordinators, UI, the gateway and Android only. An older app rings as it did, without the checks.
- Every device registers with its relay again once, on its next start.
- **Decline on the notification of a closed app** only silences the phone: the caller hears it ring out.
  Telling them would mean opening the app.
- A chat that began in the last minute may not be on the phone's list yet.
- The phone can't know about a device its owner has removed (ADR 0175), so a removed device of someone in
  your chats can still ring. Signals have the same gap.
- Someone you blocked who uses a changed app on a new device, and leaves out the pass, can still cause
  an ordinary notification. They can't ring.
- The app asks once for Android's notification permission, when there is first someone who could call.
  Without it nothing rings, and before this nothing ever asked.
- An answered call still needs a path for the sound between the two phones (ADR 0050).
- The iPhone is not included: it needs PushKit and CallKit (ADR 0150).

## Rejected
- **Android's Telecom service** (calls in the phone's own call log, Bluetooth buttons): more to build
  and to go wrong, and not needed to ring. It can come later.
- **A list of known device keys instead of the pass:** a friend's new phone would not ring yours until
  you had next opened the app.
- **Sending the call notice again and again:** each is a push, and the relay would see how long
  calls go unanswered.

## Addendum (29 Dec 2026): an app still open behind the lock screen
The owner's locked phone rang, but showed only the notification. The app was allowed over the lock screen in
`onNewIntent`, which Android doesn't deliver to an activity that is hidden behind the lock: it stayed hidden. A closed app
is started afresh and was fine. The phone now allows it as soon as the call arrives, after the page has drawn the call, and takes
that back when the ringing ends.
