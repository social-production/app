# 0194. What validators refused counts for nobody

Date: 2026-12-25. Status: proposed. No DNA hash change, no reset. Builds on
[0053](0053-wasm-module-leak.md) (our copy of Holochain) and closes what
[0191](0191-change-your-vote.md) left open.

## Context
Every rule of the app is checked by every node that keeps the network's data: seed and desktops. A node
that refuses a record keeps it, marked as refused. Holochain 0.7.1 then hands it to readers like any other:
- `get` and `get_links` don't look at the mark. A refused delete of a link or record still deletes, and a
  refused update still replaces, whoever wrote it.
- `get_details` has a status, but only of one of the record's operations, and says nothing about the
  deletes and updates it lists.
- A node that fetches instead of keeping (a phone, ADR 0182) is told "refused", with the proof, and stores
  "accepted".

ADR 0191 fixed this for decisions, in the zome. Everything else read the old way.

## What a node knows
| | In its database | Readers must |
| --- | --- | --- |
| Judged here: fine | accepted | show it |
| Judged here: refused | refused, if any one of its operations was | leave it out |
| Waiting for its check, or for something it cites | nothing yet | show it, as before |
| Written here | accepted | show it |
| Fetched: the other node says fine, or doesn't say | nothing yet | show it |
| Fetched: the other node says refused, with a signed warrant for that very record | nothing yet | **leave it out, and check it now** |

## Options
| | In every zome (`valid_records` everywhere) | In our copy of Holochain |
| --- | --- | --- |
| Places to change | About every read in 12 zomes, and every one written later | The seven database reads behind `get`, `get_details` and `get_links` |
| A refused delete of a link | Can't be seen from `get_links`; needs a second, longer read | Left out in the same read |
| Phones | Doesn't work: the status they stored says "accepted" | Works, once they keep what they are told |
| A record waiting for its check | Hidden, because `get_details` has nothing for it yet | Shown |
| Cost | One more host call for each list | None: the mark is on a row that is read anyway |
| Price | – | Two more vendored crates, to be carried through each Holochain upgrade |

## Decision
**In our copy of Holochain** (`vendor/holochain_data`, `vendor/holochain_state`, and `get_details` in
`vendor/holochain`), so no zome has to remember it.
- **One verdict for a record.** Validators judge a record's operations one by one, and rules often sit in one
  of them. Holochain already adds them up in `Action.record_validity`: refused if any was. Reads go by that.
- **Refused deletes and updates don't exist** for `get`, `get_links` and both kinds of details. **One that
  waits for its verdict doesn't count yet**: showing a record nobody judged hides nothing, but letting such a
  delete work would hide what may be honest. Upstream lets it work at the first verdict on any of its
  operations, so one the rules refuse worked until they got to it (`is_judged`, checked when an operation
  is taken in, so reads cost nothing more). What a person deletes themselves still goes at once for them.
- **Nodes that ask are told that verdict**, with its warrant. While the warrant isn't there yet, the record is
  left out of the answer: the asking node throws away a whole answer with one unproven refusal in it, so one
  forged link could have blanked a list for phones.
- **A node that is told "refused" remembers it for its readers only, and checks at once.** Validators never go
  by what somebody said: a node that is still catching up would otherwise refuse honest records on a liar's
  word, and accuse their authors. The node's own check starts after the call that heard it, takes seconds,
  and replaces what it was told, either way. Whoever made it up is blocked, as upstream does.
- **Only a word that can be checked counts:** a warrant with its author's signature, about this very record.
  Upstream takes a warrant that only names the record's author, and doesn't look at the signature.
- **Nobody's record is judged by what somebody else did to it.** A signature covers what a person wrote, not
  how it is sent on. Upstream judges a mangled copy all the same, and the verdict lands on the record; as
  upstream's readers don't look at it, it did no harm there. Going by verdicts made it a way to hide
  anybody's record. So a copy its author can't have sent is left out before it is stored
  (`is_as_its_author_sends`), and the genuine one is still welcome. The same goes for a copy that a warrant
  asks a node to make.
- **`must_get_*` is unchanged.** Validators use it, and all of them must see the same.
- `migrate_origin::valid_records` stays for decisions. It also leaves out votes nobody has checked yet.

The seed, the desktop app and the phones all run this copy. The seed's index and archivist read
through the same zome calls.

## What an attacker can still do
- **Fool a phone that asks them first.** A phone believes whoever answers, and a forger's own node says its
  records are fine. Lists, links, deletes and updates are asked for each time, so a refusal gets through
  with the first honest answer and then stays. **A single record the phone already fetched isn't asked for
  again**, so that one can stay. Before this ADR a phone never learned of any refusal.
- **Say "refused" about something that isn't,** to a phone, with a made-up warrant. The phone hides that record
  until it has checked it itself: two seconds in the test, longer if what the record rests on has to be
  fetched, and as long as nobody who has that can be reached. A read that had just asked the liar waits out
  its minute. New with this ADR; that node could already have answered "nothing there".
- **Write a record that rests on something nobody has.** Validators wait for it for ever, so it is never refused,
  and `get` shows it to whoever has its address or finds a link to it. Hiding what isn't judged yet would hide
  honest records too, for as long as a phone or computer that holds what they cite is off.
- **Make a phone ask again** for a refused record each time it meets a link to it, as for a deleted one.

## Tests
- `forged_records`: a node with a changed app writes what every other node refuses, in the directory, a
  project and a group chat, read on two full nodes and on a phone. And the other way round (`honest.rs`, and
  a phone that is told wrongly): nobody can have an honest record refused.
- In `vendor/holochain`: `op_its_author_never_sent_is_left_out` and
  `validate_invalid_chain_op_warrant_rejected_no_such_op`. Its tests run outside the workspace too, with the
  three copies side by side and `fixt` as below; those that need Holochain's test zomes can't, as the
  published crate leaves them out.
- `refused_tests.rs` in `vendor/holochain_state`: one refused operation, deletes, warrants, what a node is told,
  a word that can't be checked, its own check afterwards, restoring an account, a record nobody judged yet. The crate is outside the
  workspace: copy it and `holochain_data` side by side somewhere else, add `fixt = "0.7.1"` to its
  dev-dependencies, cut the tests from `src/wasm.rs` (they need a wasm toolchain), and run
  `cargo test --features test_utils dht_store --config 'patch.crates-io.holochain_data.path="../holochain_data"'`.
- `read_speed` and `vote_speed` time the pages, by hand.
