# 0198. The reset of ADR 0184, 0188 and 0191 keeps accounts, and nothing else

Date: 2026-12-26. Status: proposed (the owner is asked before it goes live). Changes how that reset was going
to happen, not the rules of any network.

## Context
Three decisions change the rules of the networks and ship in one reset: moderator powers (0184), records that
stay theirs through later resets (0188) and changing votes (0191). What is live now was written before 0188, so
it can't be moved: nobody could tell on the new network whose it is. The owner agreed that this data goes, as
all of it is made up, and wants everybody to stay signed in.

ADR 0188 was going to clear the seed's volume (`GENERATION` in `wipe.rs`). That also clears the accounts:
everybody would have had to sign up again, and there would have been no way back.

## Decision
**The seed's volume isn't cleared.** `GENERATION` stays as it is. The new version starts beside the old
network's data, as it does for later resets.

**An account comes across when its person comes back**, not at the start (`Node::follow_update`). A page that is
open, a passkey and the 24 words all lead there. The new app has the same device key and the same pass, so
it is the same person, and their profile is written again (`archive::introduce`). Phones and desktops do the same by
themselves when they start after their update.

*Why not all at the start:* most accounts on live belong to made-up people whose words are lost. They would come
back as empty profiles. Now nobody sees them again.

**What doesn't come along:**
- Everything written before: projects, posts, votes, chats, follows, blocks, settings kept on the network.
- **Founders.** The two founding seats go to the first two people who sign up in a browser after the reset (ADR
  0135). Today's two belong to made-up people.
- **Closed accounts** don't open again by themselves, and neither does a device or a server copy that its person
  took away. Someone who has the 24 words can start the account again, empty.

**The old network stays for 30 days** (`remove_stale_apps`). People's old apps on the server are switched off, and
the server's own copy of what is public runs on: the old version doesn't switch that one on by itself. So the
old version of the server finds everything as it was.

## Consequences
- **Going back is possible for the server and the website**, for 30 days, by putting the old version back. What was
  written on the new network isn't seen there. Phones and desktops that have updated can't go back by themselves:
  they keep their old data too, but only an older app would use it, and Android installs no older one.
- The volume holds both networks for 30 days, and the server runs both, which takes memory.
- A device that was taken away from an account before the reset, and whose app was changed by whoever has it,
  can join the new network with its old pass. Taking it away again, with the 24 words, ends that. Later resets
  carry the removal along (ADR 0188).
- Somebody who comes back after the old data is gone needs their 24 words.

## Tests
`moving_tests/old_rules.rs` starts a node with the hApp of the release before, and then with this one: same person,
same device, same name, nothing else; a closed account stays closed; and the old version finds it all again.
It needs that older hApp (`SP_OLD_HAPP`), so it is run by hand.
