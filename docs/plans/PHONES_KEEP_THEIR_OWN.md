# Phones keep their own data (hand-over, 24 Dec 2026)

Branch `claude/phones-keep-their-own`, on top of `claude/real-devices` (PR #608). No PR yet. ADR 0182 (part 1) and 0183 (part 2) are not written yet.

**State: done, apart from charging mode.** "A and B" and "C" are ADR 0187 (`claude/sign-up-survives`), the arc policy is ADR 0182 (this branch), and charging mode is ADR 0183 (`claude/help-while-charging`: drawings and the network side only). What follows is kept as it was written before anything had been run.

**What turned out true.** Findings 1 to 7 and 9: yes; 6 and 7 were shown by `light_phones.rs`. 8 (one dead peer holds up publishing): read in the source only, and publishing now asks first. 10: yes, both crates are vendored. 11: closing the app properly does take it off the list. 12 and 13: not looked at again.

## What was asked
- **Part 1:** a phone keeps its owner's data, its private chats and events in full, and a cache. Arc zero in the public networks, full in clones. Closed devices stop being asked quickly.
- **First, from the real phone:** A. `must_get_*` survives a dead peer. B. Why a dead peer kept being dialled. C. A sign-up that fails half-way carries on.
- **Part 2** (own PR, stacked, branch `claude/help-while-charging`): "Help the network while charging", Android only, off by default.
- **Rules:** no DNA hash change, no new constants in `sp_core`, don't merge, don't touch `STATUS.md` or the changelog, files at most 300 lines, functions at most 60. New text goes in every language.

## Findings
1. **Why the dead peer kept being chosen (B).** Most likely it wasn't chosen again: the messages were already queued.
   - `kitsune2_transport_iroh` 0.5.2, `send()`: messages to one peer wait on a lock, and each one that gets the lock dials again if there is no connection. It never looks at whether the dial it waited for failed.
   - A dial lasts 22 s: Holochain sets `connectTimeoutS` to 3/8 of `request_timeout_s` (60), overwriting `advanced`.
   - So about 45 messages queued during one sign-up explain "every 22 s from 16:06 to 16:22", also after the entry expired. This fits the logs but is not reproduced yet. The new unit test should show it: 20 waiting messages, one dial.
   - Also: when another peer answers first, the dial to the dead one is dropped, so that peer is not marked unresponsive then. The ping worker marks it later.
2. **`must_get_*` asks one peer (A)**, as the coordinator read.
3. **`must_get_valid_record` asks the network even for a record this device holds as valid**, unless it is an authority or wrote it in the same call. Every entry cites the device's own pass, so each write waited for a peer. An arc-zero phone would always be in this position.
4. **"Nothing" waits for the dead.** `select_ok_non_empty` returns an empty answer only once every asked peer has answered or timed out.
5. **A new device's first messages are dropped** by a peer that doesn't know it yet in that network (ADR 0178). The question then waits a full minute, and a dropped publish isn't sent again for 5 minutes.
6. **Arc zero would break the seed after a restart. Fix this before phones go light.** A full node starts with an empty arc and claims the full one only after comparing data with another node that wants a full arc. With only arc-zero phones online it never claims it, and phones then find nobody to ask or publish to.
7. **For an arc-zero phone, publishing is the only way out.** Gossip offers its data to nobody in the public networks. `publish_dht_ops_workflow` doesn't retry when no peer is known yet (next try after 60 s), and won't publish an op again within 5 minutes. A person who writes and closes the app may never deliver it.
8. **The publish queue is one at a time per network**, so one dead peer holds up the live ones for 22 s.
9. Peers with an empty arc are already left out of gets and publishes, so a light phone stops being asked as soon as its new entry is known.
10. **There is no smaller way than vendoring `holochain_p2p`:** nothing public in 0.7.1 reaches a network's local agents, except through the `test_utils` feature.
11. Leaving a network already makes a tombstone and sends it to the bootstrap server and peers (`local_agent_leave`), but quitting the app never leaves. The space is removed right after, which may cancel the send. The gateway already shuts its conductor down on SIGTERM.
12. Reads look fine for arc zero: lists go by links and `get_details`, which ask the network; the `GetStrategy::Local` uses are all "what I hold, then the network" or own data. A plain `get` returns a cached record without noticing a later delete.
13. `native/src/nodes.rs` announces phones as `kind: "desktop"`. Not changed.

## Files changed so far
| File | What it does |
|---|---|
| `vendor/kitsune2_transport_iroh/` (new copy, 0.5.2) | `send()`: messages that waited for a failed dial fail with it. Test `waiting_messages_share_one_failed_dial`. |
| `vendor/holochain_p2p/` (new copy, 0.7.1) | `must_get_options` asks 3. `select_answering_urls`: connected or answering peers first, up to 8 at once when none is known. 2 s for the others after an empty answer (`AFTER_EMPTY`). Reads are asked again after 3, 6 and 12 s (`ask_again_until_answered`). Unit tests for the first two of these selections. |
| `vendor/holochain/.../must_get_valid_record.rs` | `held_or_fetched`: uses a record held here as valid before asking anyone. |
| `Cargo.toml`, `Cargo.lock` | The two new patches; their registry source and checksum lines are gone. |
| `native/src/account.rs` | `resume`: the same words carry on with the half-opened account. |
| `ui/src/lib/holo/account.ts` | `openAnew`: other words remove an account that a failed try left, then open the new one. |
| `ui/src/lib/services/account.ts`, `features/shell/shellLoops.svelte.ts` | The name of a sign-up under way is kept on the device; `finishSignUp` writes it after a restart if the account has none. |
| `ui/src/lib/services/errors.ts`, `i18n/*`, `docs/STRINGS.md` | "Check your connection, then try again." for Holochain's timeouts. |
| `tests/scenarios/tests/common/phones.rs` | A local network as the apps make it: seed, phones with passes, listed closed devices. |
| `tests/scenarios/tests/closed_devices.rs` | Sign-ups beside closed devices; fails if one errors or takes over 20 s. `CLOSED`, `SIGN_UPS`, `LIGHT=0`. |

## Next steps, in order
**A and B**
1. Compile: `cargo check -p holochain_p2p -p kitsune2_transport_iroh -p holochain`, then `native` and `scenarios`.
2. Run the vendored crates' own tests from their folders (they are outside the workspace): `connect_failure`, `weighted_selection`, `select_ok_non_empty`.
3. Run `closed_devices` with these patches and on the parent commit, with `LIGHT=0` for today's behaviour. Raise `SIGN_UPS` for many runs. The change was only to go in where tests show a gain, so measure the 2 s rule and the ask-again rule separately too.
4. `World::phone` uses arc 0 in every network, so it needs the arc policy below before its private chats work.
5. Add rows to `vendor/README.md` for both crates and for `must_get_valid_record`. Add `closed_devices` to `scripts/check-scenarios.sh` once timed.

**C**
1. Compile `native`. Test on a virtual phone: kill the network during sign-up, tap Create account again; then again after a restart, and with new words.
2. Check that `resume` can't hang: `my_agent` runs the zomes' init, which may ask the network.

**Arc policy (not started)**
1. In `vendor/holochain_p2p`: a `set_arc_factor(dna_hash, factor)` on `HcP2p`, kept per network and used in `join`. Create local agents with factor 1 and a target of empty or full, so it can also change while running (part 2 needs that): set the target hint, empty the current arc when going light, then `invoke_cb()` to announce it.
2. In `vendor/holochain`, before both joins (`create_cells_and_startup`, `join_network_and_build_restore_cascade`): with `target_arc_factor` 0, cells in `app.clone_cells()` get factor 1. Public spaces are never clones (ADR 0065).
3. The seed fix (finding 6): a node that wants a full arc and has none claims it after about 20 s if it knows live peers and none of them has an arc. Skip it when it knows nobody, so a desktop that starts offline doesn't answer itself with old data.
4. Publishing (findings 5, 7, 8): dial and ping a peer outside the queue until it answers in that network, then publish. On light nodes, retry after about 5 s when no peer is known, and ignore the 5-minute limit on the first round after a start.
5. `native/src/network.rs`: `target_arc_factor: if cfg!(mobile) { 0 } else { 1 }`. Update the comment in `storage.rs`.
6. Clean exit: on `RunEvent::Exit`, shut the conductor down with a limit of about 3 s, and check that the tombstone arrives (`World::listed` counts the entries).
7. Going to the background: no change planned, because public arcs are already empty and the fixes above make a dead member of a private chat cheap. Confirm by measuring.
8. Scenarios still to write: two phones in a private chat with nobody else; a phone's post reaching the seed, also when closed straight after writing and opened again; the seed restarting with only phones online; time to open a project; restoring; notices and search (`index_relay`) from a phone.
9. Write ADR 0182, amend 0036 and 0037, update `docs/NETWORK.md`, run `check-dna-hashes.sh`, `ci` and `phones`, then open the PR with base main.

**Charging mode (part 2, not started)**
- Plan: WorkManager with the constraints "charging" and "unmetered network" starts a foreground service with a notification. It uses `set_arc_factor` to go full, and light again as soon as a constraint is lost. The foreground service type (`dataSync` has a daily time limit on Android 15 and later) and Google Play's rules must be checked in the current documentation first.
- Holochain has only full or empty arcs, so a storage limit can't shrink the share: the phone must stop helping, and delete what it held for others, before it reaches the limit. How to delete that is open.
- Drawing at `docs/mockups/help-while-charging.html`, light and dark, for the owner to approve before any UI ships.

## Only a real phone can show
Whether sign-up over mobile data works beside a dead peer, how soon Android freezes the app after closing, and whether a post written just before that arrives.
