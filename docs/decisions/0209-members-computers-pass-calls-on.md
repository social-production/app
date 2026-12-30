# 0209. Members' computers pass calls on

Status: **accepted** (2026-12-30, the owner approved the drawing `docs/mockups/members-relays.png`; live since 31 Dec, 12:12 am Melbourne, PR #661). Coordinators, gateway,
native and UI: no DNA hash change, no reset. Builds on [0150](./0150-push-relays.md), [0168](./0168-helping-the-network.md) and
[0201](./0201-a-relay-for-calls.md). Step 5 of [docs/plans/CALL-RELAYS.md](../plans/CALL-RELAYS.md).

## Context
Only the seed passes a call on when two phones can't reach each other. If it stops, those calls are silent.

## Decision
- **One vote for both jobs** (owner): a computer members approved as a push relay may also pass calls on. Its person then turns on what they
  want. The list "Relays" says what each does.
- **The desktop app runs the same relay as the seed** (`services/call_relay`), on the port the person forwarded, only while it is approved or in
  grace. It asks about the vote every 10 minutes, and when the vote is lost it hangs up and closes the port. If the network can't be
  asked it goes on for 2 hours. On and off work without a restart (`native/src/call_relay_host.rs`). Limits: 40 phones, 8 from one address.
- **A note says what a relay does now** (health's `announce_relay`, daily, dropped after two days): wakes phones, passes calls on, where, and a public
  key. The seed's names no place: phones ask it over the web as before.
- **A note counts only if** its author is approved as far as the reader's own node can see, and its place is a public IPv4 address in numbers. Otherwise
  a relay could point browsers into somebody's home network. Names are refused because a page can't see where one leads; the
  desktop looks up the name its person typed.
- **A phone writes its own pass.** It seals a random password to the relay's key; the relay opens it and asks for that password. Nobody is asked
  over Holochain, because that would hand the relay the account key of everybody in the call, and the plan promises it isn't told.
- **Both phones use the same one.** The caller tries up to three, picked at random, one after the other, with a made-up call id; the first to give it a place is
  used and named in the next offer. All at once would find the nearest, but tell two computers that carry nothing where the caller is. The other phone looks that relay up by itself: the offer holds no address, and an unapproved name is ignored.
- **The seed stays first,** and a member's relay is next when the seed gives no pass or its way brings no sound. The seed is always on, apps from before
  this know no other, and it adds nobody who learns the phones' addresses. To be looked at again when several members' relays have run for some weeks.
- **Older apps:** each side says `relays: true` in its accept and offers. Without it only the seed is used, as before.
- **"Only call directly" on either phone:** no relay is asked, tried or even looked up.

## Consequences
- Only a relay that is used learns anything: both addresses and when, as the seed does.
- Everybody can see the address of a home that passes calls on. The popup says so before it is turned on.
- **A pass doesn't prove that somebody is a member,** as at the seed. A stranger can only use a relay to talk to someone who has the same call id.
- A computer that is switched off without turning this off stays listed for up to two days. Calls notice within 3 seconds and try another.
- TCP only, as at the seed. IPv4 only.

## Rejected
- **Asking the relay for a pass over Holochain,** as desktops ask an index: it tells the relay who calls.
- **A pass over HTTP:** a page on HTTPS can't ask a home computer without a certificate.
- **A vote of its own for calls:** new network rules, so a reset.
