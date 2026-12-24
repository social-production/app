# 0184. One moderator can remove child abuse material, and everyone can see that they did

Status: **accepted** (2026-12-24; the owner approved the drawings,
`docs/mockups/moderators.html` on `claude/real-devices`).
Built on `claude/moderator-powers`. It changes all three DNAs, so it needs a network reset. Changes
[0071](./0071-reports-and-moderation.md) and [0133](./0133-blocking-terms-leaving.md) ("no moderator
hides posts") for this one reason, and builds on [0095](./0095-platform-channel-and-moderators.md),
[0126](./0126-private-proposals-and-network-software.md) and [0135](./0135-founding-seats.md).

## Context
Members' votes remove posts. For child abuse material that is too slow, and asks many people to look
at it. The owner decided (24 Dec 2026): moderators are told at once, one of them alone can remove it,
anyone can read what they removed, more than half of them can undo it, and only founders and
moderators seated by real votes have this power. While nobody votes, a volunteer is seated straight
away, so a stranger could otherwise join on day one and remove posts.

The board is in the directory network. Posts, comments and reports are in the project network. A
validator in one can't read the other.

## Decision
**A third report reason, "Child abuse"** (`child-abuse`), for everything that can be reported. It
can be sent without writing anything. An open report for another reason doesn't stand in its way.

**The removal is one record in the directory** (`Takedown`): the space, the item, its kind ("post"),
the report it answers, and the proof of its author's seat. It is what Activity lists and what
readers obey, so nobody can remove something without it being listed. The project network holds a
link from the space to the item (`Takedowns`) that names the report and the removal.

**Each side checks what it can see:**

| Who | Checks |
| --- | --- |
| Directory validators | The author is a listed founder, holds a founding seat, or cites yes votes from at least 3 different people, all from before the removal |
| Project validators | The link's report exists, its reason is child abuse, it is about this item, and the item is in this space |
| Every reader | The author could remove things **at that moment**, by replaying the board; the report exists in the project network; the link and the removal name each other |

A removal that fails any of these does nothing and isn't listed. It is judged at its own time, so a
moderator's earlier removals stand after they leave.

**The power needs 3 yes votes and 66% yes** (`sp_board::State::may_remove`), or being a founder who
hasn't been voted out. Three is the floor members' removals already use: fewer could be one person
and a friend. A seat won while nobody voted gets the power once three people have voted for it.

**Putting it back takes more than half** of those who could remove things when the last vote came in,
the remover included.
- *One moderator:* they can undo their own mistake. Nobody else could.
- *Two:* both must agree. If the remover refuses, members can vote them out (below 66% ends the role
  at once), and the other one votes again and is then a majority alone. Letting one of two undo the
  other would let a single bad moderator bring the material back.
- After a put-back the report has ended. Removing the item again takes a new report and a different
  moderator, so nobody can keep removing the same post.

**Who is told.** The reporter's app writes one copy of the report for each moderator who may act,
sealed to their letterbox (ADR 0175), and wakes them with a notice through ADR 0150's relays. The
notice says that something was reported and its kind, never its words, a picture, its author or where
it is. There is no public list of these reports, because it would lead people to the material. For the
same reason a volunteer nobody voted for isn't told, and a moderator isn't told about their own post.

**"It isn't child abuse"** is that moderator's no vote. The report ends once more than half of them say
so. Other people's no votes never end it, because whoever posted it could bring friends. Members'
yes votes still count, with serious harm's numbers capped at the audience: with more votes needed
than there are people, web's rule ends a report at its second vote.

**What readers do.** Lists of spaces, the feed, search, the map, profiles and the index drop a
removed item. Its own page, its place in a chat and quotes of it show the note. Its words and files
are left out by the zomes, not only hidden by the app.

**Private chats and private spaces.** Moderators can't see them, and that doesn't change: no report
leaves a private chat, and no moderator is told or can act there. A child abuse report hides the
message for everyone in the chat at once, and the people in it decide whether it goes. In a chat of
two the report removes it. The app says all this, and says to call the police.

**The seed.** Within about 15 seconds of a removal the seed takes the item's records out of the table that
Holochain serves from (`node/erasing`): the text, every edit, every part of every photo, and in the
directory the title, summary and the note that lists a comment. From then no page, no account hosted
there and no other computer gets them from the seed. They wait 7 days in an encrypted table nothing
reads, so that a put-back still has something to put back, and are then erased. A copy another
computer sends again is taken out at the next look.

## What can't be deleted
- **Copies on other computers and phones.** Desktops that keep the whole network, and phones that had
  already loaded it, may still hold it. Their apps stop showing it, but Holochain has no way to make them
  erase it. A changed app could still read it there, and could send it to others.
- **The outline of the record.** Its hash, author, time and signature stay everywhere, the seed
  included. They don't contain the content, but show that something was there.
- **The report**, with what the reporter wrote, and votes, ratings and memberships in a removed project.
- **A new title** its author writes on a removed item's directory listing afterwards. No reader shows it,
  but the seed doesn't find it to erase.
- **Backups** of the seed's volume, if any are made.
- After 7 days a put-back only works while some other computer still has a copy.

## Consequences
- A network reset. The directory gains a record type and three link types, the project network a link
  type, and the conversation network the new reason.
- Reading a space costs one extra local link read; chats read the links together with their messages, so
  nothing more. The board is replayed only where something was removed.
- A moderator who was voted out could date a removal back to before that, if they have written nothing
  since. ADR 0095's merges have the same gap. The other moderators can put it back.
- Someone could send false reports to wake moderators. Each is one tap to answer, and false reports are
  visible to everyone. There is no limit yet.
- Someone who becomes a moderator later doesn't get reports from before.
- A moderator whose account was never opened has no letterbox yet, so reports sent before they first open
  the app can't be read. Someone who volunteered or signed up in the app always has one.
- A removed item can be hidden from readers for a few seconds longer or shorter on different computers.
- At a later reset, the seed must not carry removed items to the new network (ADR 0146): it no longer
  has their content, but desktops that carry records should check first.

## Rejected
- **The removal in the project network only.** Its validators can't see the board, and Activity would
  have to search every space.
- **Putting the signed report inside the removal**, so directory validators could check it alone. What
  the reporter wrote would then be on a public list.
- **Erasing at once.** A browser account's only copy is often on the seed, so a mistake could never be
  undone.
- **Hiding a public item as soon as one person reports it.** One account could then hide anything.
