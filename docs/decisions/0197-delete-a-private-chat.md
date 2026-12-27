# 0197. Deleting a private chat for yourself

Status: **accepted** (2026-12-26; the owner's answers on `docs/mockups/delete-from-phone.html`)

## Context
Hide chat deletes nothing. The owner asked for a way to delete a chat, from all their devices. A chat is its own small network, and each device in it has one key. Deleting that network's cell removes the messages, photos and history from the device. Joining again would start a second history under the same key, which other devices accept today only because Holochain's check misses it; in a test old messages also stayed away for good.

## Decision
- **Delete chat**, for chats with one person, in the chat's menu below Hide chat. It asks first, and says that the other person keeps their copy.
- **A private note comes first** (`delete_chats`, sealed to your own devices like other notes, ADR 0175). The inbox leaves out every chat it names, and the app refuses to open one, so no device joins it again, one added later included.
- **Then the copy goes** (`drop_chat`, asked of the inbox cell, which may delete the app's other cells). Your other devices do the same when the app is next open there: at the start and every five minutes. Each waits up to seven days for its own unsent messages.
- **A new, empty chat takes its place** before the old one goes, so the other person can still write. Not when you blocked them. Its address has a mark, which only the two of you can read. Their app shows both chats as one conversation with a line between them, and the messages above can be copied but not answered.
- **What they write in the old chat before their app knows** moves to the new one.
- **Messages that may not have arrived** are counted before you delete, from Holochain's validation receipts. After someone was offline a receipt can lag some minutes behind, so the words say "may". Without a patch in `vendor/holochain_p2p` there would never be one for what they caught up on by gossip. Two website accounts share one copy on the server and give no receipts, so there the server says whether the other person's account is on it (`hosted` in `GET /account/known`).
- **An open request to a service** in the chat has to be settled or cancelled first.
- **Leave group** has a tick, off by default, that deletes the messages too, once the others know that you left. You can't come back to that group.
- **The network's own notes** about a deleted chat go too (a patch in `vendor/holochain`, `delete_cell_databases`), so no file shows that it existed.

No integrity change: no reset.

## Consequences
- Nothing can be brought back. Saved copies (ADR 0169) stay.
- The other person's copy may now be the only one.
- On the website, the server keeps the chat's file while the other person's account there is still in it.
- A device that is never opened again keeps its copy.
- An app from before this shows two chats, and writes into the older one are lost to whoever deleted it.
- A later reset that keeps data (ADR 0188) carries the notes along, and doesn't move a chat they name, also from a device that hadn't removed its copy yet (`archive::deleted_chats`). The version before that reset keeps such a copy until its data goes, 30 days later.
