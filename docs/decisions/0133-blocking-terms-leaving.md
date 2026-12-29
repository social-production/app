# 0133. Blocking, sign-up terms and leaving, before the group joins

Status: **accepted** (2026-12-02, owner approved the mockup, with one change: the agreement
says "no threats and no harassment", **not "no hate"**, which the owner finds too broad, a door to
censorship). Mockup:
https://claude.ai/artifact/LeWUKdxsAYNN6eqEQQU4Y3 (six screens). Part of `docs/plans/LAUNCH.md`
§7. Neither the FastAPI site nor this app had blocking or terms.

## Context
A real group needs three things that a demo network didn't: a way to keep one person away from
you, terms people accept when they join, and an honest way to leave. On a P2P network nobody can
stop another person reading public data, and nobody can delete what other devices hold, so each
of these has to promise only what the network can keep.

## Decision
**Blocking is personal and private.**
- A private `Block { agent }` entry (and its undo) on your own directory chain, so it syncs to
  your devices and nobody else can see it. A new entry type, so it ships with the launch reset;
  until then the list can't be stored properly, so blocking waits for it. **Built on
  `claude/launch-dna` (2026-12-08); ships with the launch reset.**
- Your app folds away the blocked person's posts, comments and chat messages ("1 comment from
  someone you blocked · Show"), hides your direct chat with them, and turns away their chat
  invitations and follow requests (the inbox simply doesn't show them). No notifications from
  them.
- Spaces they're in still show; votes are untouched (theirs count, yours count). They aren't told.
- From a profile's ⋯ menu ("Block rex_q"), with a sheet that says what it does and what it can't
  (they can still read what's public). Settings › Blocked people lists and unblocks. Reporting
  stays separate: members vote on each report (ADR 0071); no moderator hides posts (owner,
  2026-12-02).

**Terms: a short community agreement at sign-up.** Two layouts for the owner: (A) a step before
Create account with five points and a checkbox, or (B) one checkbox on the sign-up form linking
to the agreement in a sheet. Wording is the owner's; the approved draft says: one real person,
one account; treat people decently (no threats and no harassment; deliberately nothing broader,
such as "hate", which could be stretched to silence people); public posts last and can't be
fully deleted; the recovery phrase is the account; you can leave. Accepting is recorded on the device (a version number),
not on the network, so changing the wording needs no reset.

**Leaving: say exactly what goes and what stays.** Deactivate (ADR 0088) already closes the
chain and signs out. The page lists what goes (sign-in, the name, the device's keys and private
chats) and what stays (public posts, votes and spaces under the old name; messages with their
recipients), and offers Sign out for a break. **Gap found:** a browser account's keys and private
chats stay on the seed after it deactivates; the seed should uninstall a hosted app once its
chain is closed (approved with the mockup). **Built 3 Dec, with a grace period (owner):** an
hourly sweep on the seed (`node/leaving.rs`, `lib.rs::forget_leavers`) finds hosted accounts
whose `deactivated_since` is more than **30 days** old and removes their hosted app and every
sign-in record (passkeys, device keys, push subscriptions). The Leave panel warns browser
accounts: "The seed keeps the keys and private chats it holds for you for 30 days, then deletes
them for good." Lair keeps the key itself (it never deletes), unusable with nothing pointing at it.

## Consequences
- Blocking hides, it doesn't protect from someone determined: they can make another account. The
  bot marks and member-voted reports are what handle that.
- Folding content away is done by each reader's app, so a blocked person's content still reaches
  everyone else as before.

## Addition (owner, 24 Dec 2026)
- Joining, and the first log-in on a device, also asks for a tick at "I am 18 or older". It stays on
  the device, like the agreement.
- The agreement names what is never allowed: sexual content involving children, scams, and anything
  else that is against the law.
- Leaving empties the profile and takes down the person's own posts first (ADR 0088).
- A person can be reported from their profile. No record can hold a report about a person yet, so the
  sheet leads to what works: reporting the post, blocking, the bot mark, or the contact address.
  **Needs a reset:** a report entry about a person, for members to vote on.
