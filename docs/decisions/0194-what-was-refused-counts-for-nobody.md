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
| Fetched: the other node says refused, with a warrant for that very record | nothing yet | **leave it out** |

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
- **Refused deletes and updates don't exist** for `get`, `get_links` and both kinds of details.
- **Nodes that ask are told that verdict**, with its warrant. While the warrant isn't there yet, the record is
  left out of the answer: the asking node throws away a whole answer with one unproven refusal in it, so one
  forged link could have blanked a list for phones.
- **A node that is told "refused" remembers it for its readers only.** Validators never go by what somebody
  said: a node that is still catching up would otherwise refuse honest records on a liar's word, and
  accuse their authors. A node's own check replaces what it was told, either way.
- **`must_get_*` is unchanged.** Validators use it, and all of them must see the same.
- `migrate_origin::valid_records` stays for decisions. It also leaves out votes nobody has checked yet.

The seed, the desktop app and the phones all run this copy. The seed's index and archivist read
through the same zome calls.
