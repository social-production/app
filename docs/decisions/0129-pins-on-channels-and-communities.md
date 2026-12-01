# 0129. Pins on channels and communities, decided like their other edits

Status: **accepted** (2026-12-01). The owner asked for it on 1 Dec, after #369 pinned the
Network software on #platform: "people should be able to pin or remove pins from channels and
communities and it goes to vote, or if private community and organiser led they can do as
they please. Should do the pinning through the 3 dot menu. Should be able to remove the
platform pin also". Asked whether to reset now, they said yes ("it's all fake data").

## Context
- A channel's or community's settings are its `Charter` in the project DNA, changed by passed
  `Edit` proposals (ADR 0109): a member vote in public scopes, organisers at once where they
  decide (ADR 0068 part d).
- #platform pinned the Network software above its feed in the UI alone (ADR 0126). The
  Platform channel took no proposals (ADR 0095), so nothing could unpin it.
- The pinned card's look is the owner's pick from the same day: the chats' pin mark just left
  of its ⋯ menu, as the first card of the feed, no separate "Pinned" label.

## Decision
1. **`Edit` gains `pins`**: `Option<Vec<ActionHash>>`, the scope's whole pin list after the
   edit, as directory listings. At most `sp_scope::PINS_MAX` (3), no repeats; only channels
   and communities take it. An empty list unpins everything.
2. **The charter reads them.** `Charter.pins` (`Option`, `None` when founded: a charter with
   pins is refused) is set by the newest passed edit (`Applied.pins`, merged in
   `get_project`). Integrity can't read the directory, so any listing hash may be pinned;
   readers show only pins they find among the items tagged with the scope.
3. **The Platform takes pin edits and nothing else.** On #platform, `None` means the Network
   software is pinned; a passed edit replaces that, `[]` included. Its votes are open to
   anyone with Full standing, as #platform projects' are: `sp_scope::votes_open` is now
   "tagged #platform, or the Platform channel itself".
4. **The ⋯ menu pins.** A card in a scope's feed has Pin or Unpin; it proposes the new list
   (a fourth pin drops the oldest). The vote sheet names it "Change pins".

## Consequences
- **Projects network reset** (new fields on `Edit`, `Charter` and `Applied`, and the
  Platform's rule). Directory and conversation unchanged. The seed drops every hosted
  account's cells on a hApp change (STATUS lesson), so the demo is reseeded.
- Pinned cards are read from the first 50 items tagged with the scope (oldest first); a pin
  older than that doesn't show until the feed index can read one card by id.
- "Network vote" is gone from cards and sheets (#369): #platform items are normal spaces whose
  votes are open.
