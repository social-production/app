# 0150: Approved push relays wake closed apps and sleeping accounts

Status: accepted (owner, 15 Dec 2026). Build before launch.

## Context

A notice (a message, a vote, a call) is a signal sent straight to the recipient's node
(ADR 0108). A closed phone app, or a browser account sleeping on the seed (ADR 0149), has no
running node, so the signal is lost and nothing rings. Every messaging app solves this the same
way: a server asks Google (FCM), Apple (APNs) or the browser's push service to wake the device.
Sending to Google or Apple needs the app's own keys **in readable form**, so encrypting them
can't let an untrusted computer send. The owner wants it to work with the seed *and* always-on
desktops, so the network still notifies without a seed, and asked whether one seed could carry
billions of notifications (it can't, and doesn't need to: Apple and Google deliver them; a relay
sends one small request per notice, and many relays share the load).

## Decision

- **Push relays are always-on nodes approved by a group vote.** An operator applies from the
  desktop's Network page; members vote as on other platform decisions; a vote also removes one.
  The seed is simply the first relay. Approved relays are listed in the directory.
- **Only approved relays hold the keys.** The key holder (the owner, later the holding body)
  sends them privately after the vote: a separate Google key per relay (cancelled on its own if
  that relay goes bad), Apple's key and the Web Push (VAPID) key shared and rotated on removal.
  Keys live in the relay's own settings, never on the network or in the repo.
- **Each person's app picks up to three relays** and registers its devices with them (push
  token, platform, and a per-device notice key), by a call to the relay's always-on agent over
  the network, so desktop relays need no public address. The person's public route lists those
  relays and the device notice keys.
- **A sender's app also sends the notice to the recipient's relays**, encrypted to each of the
  recipient's devices. Relays and Apple/Google see only "wake device X". The device decrypts and
  shows **who and what, not the text** ("Sam sent you a message"); tapping opens the app, which
  loads the message itself. The relay can't forge who a notice is from.
- **Duplicates collapse.** Several relays may push the same notice; it carries one id used as
  Apple's collapse id, Android's notification tag and the Web Push tag, and an open app
  suppresses pushes for notices it already showed.
- **Calls ring a full call screen**: iPhone via PushKit and CallKit, Android via a high-priority
  message and a full-screen call notification. The call itself still runs between the phones.
- **UnifiedPush is an option on Android** (Settings › Notifications) for phones without Google:
  any relay, approved or not, can push to its endpoint without keys.
- **Browser accounts sleep fully**: the seed is their relay, so the "push users stay awake" rule
  in ADR 0149 ends.

## Consequences

- Network rules change (relay list, routes, the "push relay" vote kind): built on the launch
  branch.
- Google and Apple accounts belong to whoever registers the app; that is true of every store
  app. UnifiedPush is the route that depends on nobody.
- Android push needs a Firebase project and a signed app; iPhone push needs the Apple account.
  The code is built and compiled in CI before then; it can only be tested on phones once they
  exist.
- Audio relays (TURN) for calls behind strict networks are the real bandwidth cost; they follow
  the same approved-relay idea later.

## Progress (16 Dec 2026, launch branch)
- Built and tested: the `relays` zomes in the directory DNA (apply, vote, routes, register),
  the sender's sealed fan-out in `notices`, the shared relay in `services/push` (FCM, APNs with
  VoIP for calls, Web Push and UnifiedPush), the seed's relay, an approved always-on desktop's
  relay (keys in `push-relay.json`), browser registration and the service worker opening sealed
  copies, the Network page's relay list with votes and the desktop's apply and keys panel.
- Browser accounts with push on now sleep like the rest (ADR 0149).
- Android receivers built (16 Dec): Google push (FCM) and UnifiedPush services open sealed
  notices with the device's own key (lazysodium) and show them; calls ring a full-screen call
  notification for 30 s. The app registers its token with its relay through the web view
  (`SpPush` bridge), and Settings › Notifications offers "Use UnifiedPush". CI compiles it; it
  needs the owner's Firebase project (`FCM_*` secrets) to deliver.
- Not built yet: the iPhone's notification extension, PushKit and CallKit. They need the
  owner's Apple account; the network side is ready for them.

