# 0210. Many spaces, few questions

Status: **accepted** (2026-12-31; live with PR #662). Coordinators, gateway, vendored Holochain and UI: no DNA hash change, no reset.
Builds on [0065](./0065-public-commons-network.md), [0163](./0163-glance-many-spaces.md) and [0205](./0205-pages-open-whole.md).

## Context
Notifications are put together from every space somebody is in. For an account in 64 spaces that was 448 reads and
6 to 8 s of waiting on a phone, and the bell did it again every minute. About 300 of the reads found nothing, and most
of the time of a small read went into things around it: the permission of the call, the list of all apps, the writer's
own chain read again and again.

## Decision
- **What never happened is answered without a read.** A glance first asks once, for all its spaces, which have any proposals, activities,
  messages, takedowns or reports. The lists without any are answered at once (`project/src/unused.rs`, `discussion/src/unused.rs`,
  `acting::any_links`). A "yes" only means that the usual read decides, and what the caller just wrote counts as a yes. When the question fails, all is read.
- **A glance's reads run all together,** not one space after the other, and one glance takes 6 spaces.
- **The Notifications page reads the newest first.** Every write already marks its space under the hour (0065); `active_by_hour` tells which hour. The
  spaces written to last are read until 15 cards are newer than anything the others can hold. The older cards come below, with the
  loading dots, after the page shows. Up to 48 spaces are all read.
- **The bell leaves quiet spaces alone.** A background read of a space nobody wrote to in the last two hours is answered from the
  last answer. A notice makes the next look ask again, and after 15 minutes everything is read anyway: who may vote changes without a write.
  Deleting a message now marks its space too.
- **Only in browsers,** whose server keeps all of the commons. An app may keep only its own things, and would ask others for every hour.
- **Less around each call.** The gateway looks up the one app it needs, permissions are read in one question, and a call that a zome makes to its own cell
  writes no nonce: that number keeps a signed call from being sent twice, and this one never leaves the process. Its permission is still checked, and calls from other
  people, to other cells and from outside are checked in full.
- **The writer's chain is read once per call,** kept only while its newest record is the same (`vendor/README.md`).

## Consequences
- Figures: `docs/plans/SPEED.md`.
- A notification whose write reached the network hours late, from somebody who was offline, can take 15 minutes to show instead of one.
- A new kind of read in a glance is simply read; to make it cheap, add it to `unused.rs`. A new write must call `touch()`, or background looks miss it for 15 minutes.
- `many_spaces` (scenario) holds the glance to the reads' own answers, empty and full.
