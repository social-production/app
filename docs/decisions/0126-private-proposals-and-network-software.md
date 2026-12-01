# 0126. Private-community proposals, going public, and the network's own software

Status: **accepted** (2026-12-01, owner's picks on the "Private proposals and network software"
mockup, https://claude.ai/artifact/BwTYuvR68256x31bjYwRe6). Amends
[0068](./0068-channels-and-communities.md), [0069](./0069-private-community-events.md),
[0086](./0086-software-projects.md) and [0095](./0095-platform-channel-and-moderators.md).

## Context
The owner, 2026-12-01:
- "Private communities should be able to have proposals posted on them and they should be able
  to evolve into all types including productive. But they should have a warning that public
  means of production and assets collectively owned by the network ... they cannot make use of
  them. If they later want to be able to use them, there must be a path to convert tag or add
  tag to a public surface through the edit menu ... public can not be converted to private."
- "On network channel page, it must have link to the source of which it pulls updates. Also on
  platform page when the network is created, a pinned proposal/service for maintaining and
  upgrading the network software is created. No 'started by x' ... it must be editable
  including the repo ... mergers would be the moderators ... we start with founders so they
  should auto be the first moderators."
- Every service is collective, so the network's software is an ordinary collective service.

## Decision
1. **A proposal can be posted in a private community.** It is a private space as a
   private-community event is (ADR 0069): its own clone (`<creator>.private.<nonce>`), tagged
   `@<community>`, listed in the community with `ScopeItems`. Members see it in the community's
   feed. It grows through plans into any type, productive included. The create flow and its page
   warn that, while private, it can't use the network's public means of production or
   collectively owned assets (not built yet), so no private group controls what everyone owns.
2. **Edits can change tags** (`ProposalKind::Edit { tags }`, project integrity). The edit page's
   "Where it's shared" lists the space's channels and communities and adds or removes them.
3. **Going public is one way.** A private space is public once it has a directory listing (its
   private seed in `network_seed`). An edit that adds a public channel or community to a private
   space is "going public": the page says what changes, then members vote as on any edit (66%).
   When it passes, the creator's app writes the listing. Everything in the space becomes readable
   to anyone who joins: details, plans, updates, history and chat. A public space only offers
   public channels and communities, so it can't be made private; commons spaces can't move into
   a clone at all. The future asset rules read "public" as "listed".
4. **The Network software service** is a fixed space in the commons, as the Platform channel is:
   a `collective-service` with subtype `software`, title "Network software", a fixed
   description, tagged `#platform`. Integrity accepts only that exact charter; anyone may write it
   (the app does when #platform opens and finds none); readers take the earliest. Its page reads
   "Created with the network", not "Started by". It is pinned at the top of #platform.
5. **Its repository** starts as the project DNA's `software_repository` property (`dna.yaml`)
   and changes by a vote: a repository replacement no longer has to cite a pull request
   (`SoftwareRequest::Repository { pull_request: Option<_> }`). #platform's "Source code" link
   is that service's current repository, so a passed change moves both.
6. **Mergers are the platform moderators** (0095's amendment: `#platform` software).
7. **A network's founders are its first moderators.** `sp_board`'s replay seats every founder
   at the network's start without a candidacy; votes keep or remove them under the usual rules.
   Coordinator only (the directory's `identity` zome reads it), so no directory reset.

## Consequences
- **Project network reset** (Edit tags, the repository request, the fixed charter and the DNA
  property). Directory and conversation unchanged.
- Only the creator can write a space's listing (directory integrity: the seed names its
  author). If the creator never opens the app after the vote passes, the space stays unlisted
  until they do. Any of their devices will do it.
- "Can't use public means of production" is a warning until shared assets exist; then their
  rules check that a space is listed.
- Integrity can't tell a private `@community` tag from a public one (both are `@slug`), so the
  one-way rule is kept by the app and by listings never being deleted.
