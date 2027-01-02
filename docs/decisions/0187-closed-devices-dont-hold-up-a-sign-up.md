# 0187. Closed devices don't hold up a sign-up, and a cut-off sign-up carries on

Status: **accepted** (2026-12-24). No DNA hash change, no reset.

## Context
On the owner's phone (24 Dec) a new account couldn't be made. One closed device was still on the
bootstrap server's list, where it stays for up to 20 minutes. The phone dialled it 22 s at a time
for a quarter of an hour. The next try said "This device already has an account", a dead end.
Starting the app also took 24-26 s, against 4 s before.

`tests/scenarios/tests/closed_devices.rs` rebuilds this: a seed, closed devices, and new people
signing up through the bootstrap server. The old code failed 6 of 6 sign-ups, each after 154 s,
which is seven dials.

**Why it waited** (each found by switching the fix off, or by tracing the questions asked)
- A question's time limit started only once it was sent. The app allows 1.5 s to look up a person's
  devices (ADR 0175), but the dial before it took 22 s.
- Every message waiting for a dial dialled again when it failed: 20 messages, 20 dials.
- `must_get_*` asked one peer, picked at random. `must_get_valid_record` asked the network even for a
  record this device holds as valid, such as its own pass, which every write cites.
- An answer of "nothing" was only believed once every asked peer had answered or timed out.
- A peer drops messages in a network where it doesn't know the sender (ADR 0178), and a new
  connection introduced a device in one network only.

**Why it started slowly.** Opening a network, kitsune2 asks the store about 512 sectors and some
twenty spans of time, one by one, and every question reads the whole table. Opening one network that
holds 2,000 operations took 27 s (a debug build on a busy test machine), and the time grew with
what was held. The two installed apps weren't the reason, and neither was the frozen connection
pool fixed in `claude/browser-tests` (that one never recovers).

## Decision
**`holochain_p2p` and `kitsune2_transport_iroh` are vendored** (nothing public reaches these places):
- The time limit covers the dial. The dial goes on in the background, so a closed device is noted as
  unresponsive and not asked again.
- Messages that waited for a failed dial fail with it.
- Peers that are connected and have answered a ping are asked alone. While there are none, the
  connected ones and up to 8 others are asked at once. `must_get_*` asks three.
- After a first "nothing", the others get 2 s. We tried 0.5 s, and an upstream test showed that it
  hides the answer of a peer that is only slow.
- A read is asked again after 3, 6 and 12 s without an answer.
- On connecting, a device introduces itself in every network the peer is known to be in, and in no
  other: which private chats someone is in is not for strangers.
- While a network opens, each span of time is read once for all sectors (`opening_store.rs`).

**`holochain`**: `must_get_valid_record` uses a record held here as valid before asking anyone.

**The app** (`native/src/opening.rs`): a file names the person whose account is being opened, from
before it is installed until the page has shown it. The same words carry on with it, also after a
restart. Other words replace it. Without that file the account is in use, and nothing but signing
out removes it. The name of a sign-up under way is kept too, and written after a restart if the
account has none. Holochain's own error text is never shown (`services/errors.ts`).

## Consequences
- Beside one or three closed devices, 20 of 20 sign-ups worked. Most took about half a second
  to write the name, and the slowest 11 s.
- Taking out one change at a time: without asking again, joining waited 60 s; without the 2 s
  rule, 22 s; without preferring peers that answer, everything took 4-18 s; without the
  introduction, a name typically took 11 s. The own record first and three peers for `must_get_*`
  each showed nothing alone, but without both, one of five sign-ups waited 21 s. Sharing a failed
  dial shows in its unit test only: 1 dial instead of 20.
- What is left of the wait: a network that announced itself after the connection was made is only
  known once the seed next asks the bootstrap server (10 s, ADR 0178). Connecting again brought
  that to 7 s, but it cuts a live connection, so we left it out.
- Two more vendored crates move with Holochain upgrades (`vendor/README.md` has how to test them).
- The same slow reading happens in small every 15 minutes while a network is open. An index would fix
  both, but it changes Holochain's database, so it belongs upstream.
  (Since ADR 0217 there is one, made beside the migrations.)
- Accounts left half-made by earlier versions have no such file. They open on the next start,
  without a name, which can be set in the profile.
