# 0151. Photos on threads, requests and comments; editing and deleting your own posts, threads and comments

Status: **accepted** (2026-12-17; the owner approved the mockups on 2026-12-16 and 2026-12-17:
https://claude.ai/artifact/HMF1jfdFemrA8ymrN1UsyH). Builds on ADR 0101 (a post's photos ride on
its chat), ADR 0070 (threads and posts are commons spaces whose chat holds their comments),
ADR 0107 (comment notes on profiles and Home) and ADR 0056 (photos in chats). No integrity
change: **the DNA hashes do not change** (`scripts/check-dna-hashes.sh`).

## Context
The owner asked for photos of the thing itself on requests and threads (a request to clean up a
mess shows the mess), photos in comments on threads and posts, chat and comment photos on
people's feeds, and for authors to edit and delete their posts, threads and comments, with a
discreet "edited" mark. Charters and chat messages can never be updated (integrity), and
changing that would be a new network.

## Decision
- **Threads and requests take photos as posts do.** They are spaces created the same way in
  the project DNA, and `set_post_media` only checks that the caller founded the space, so the
  create forms write up to ten photos after the space is created (ADR 0101's mechanism, as is).
  Feed cards (`ThreadCard`, `HelpRequestCard`) and the thread and request pages show them with
  `PostPhotos`; cards of these kinds wait for their photos before painting, as posts do.
- **Comment photos are chat photos:** `post_message` already takes them. A comment holds up to
  four (`COMMENT_PHOTOS_MAX`); it shows two tiles at most, never wider than 300 px, with "+N" on
  the second. A comment may be photos only. Picked photos wait in a tray above the comment bar
  (no bar behind it).
- **Photos on feeds:** a comment note (ADR 0107) needs words, so a photo-only message's note is
  `📷`, and a note whose message has words and photos ends with ` 📷`. Feed rows hide the mark
  and read the message's photos (`discussion.message_photos`, edits applied). Rows no longer
  say "Open in chat": the row opens it.
- **Editing a post or thread** (`discussion.edit_post`, founder only): a chat message by the
  founder with the new words as its body and the photos kept or added, tagged `media` (ADR
  0101's tag; newest wins), plus a `title`-tagged message for a thread's new title.
  `post_version` returns the newest photos, title and words and when they were edited; the
  page shows them with a quiet "Edited". The feed index (archivist) applies `post_version`
  to post and thread cards. Media and title messages are never comments.
- **Editing a comment** (`discussion.edit_message`, its author only): a new chat message with
  the same `reply_to`, tagged `edit` + the original's 39-byte hash. Readers show the
  original's id, votes, replies and reports with its author's newest edit's words and photos,
  and "· edited". Deleting the comment deletes its edits' links too. Its feed note is
  rewritten with the new opening words.
- **Deleting a comment** is the chat's delete. One with replies stays as "Comment deleted"
  so the replies keep their place.
- **Deleting a post or thread** (`identity.delete_listing`, its author only, posts and threads
  only): its listing's phase becomes `Deleted` and its author's `AllProjects` and
  `AgentToListings` links to it go, so the index, feeds and profile drop it; its page says it
  was deleted. Its records stay in its network, as every record does.
- Your own ⋮ menus get "Edit …" and a red "Delete …" (asks first); others' menus are unchanged.

## Consequences
- No reset. Edited words are at most 4000 characters (a chat message), not a charter's limit.
- The directory listing keeps the original title and summary; search may find the old words
  until the index refreshes, and the feed card's text comes from `post_version`.
- Anyone can write `media`, `title` or `edit`-tagged messages; they are ignored unless the
  founder (or the comment's author) wrote them, and never show as comments.
- Each comment row with photos makes one extra read (rows without the mark make none).
- A request's photos are fixed at creation (only posts and threads are editable).
