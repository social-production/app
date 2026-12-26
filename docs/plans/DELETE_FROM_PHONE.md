# Plan: delete a private chat

26 December 2026. Drawings: `docs/mockups/delete-from-phone.html`. **Nothing is built.** Hide chat stays as it is.

**The owner's answers (26 December 2026):** the other person sees one quiet line; it goes from **all your devices**; it doesn't
come back on a device added later; it can't be brought back; it is built **before launch**. Because it is no longer only this
phone, the drawings call it **Delete chat**. Still open: groups (below).

Each statement says how sure it is: **[read]** in the code, **[test]** seen in a throwaway test with real
Holochain devices on one machine, **[open]** not known.

## The short answer
- **Yes, a device can really delete its copy.** The chat's file is removed, not hidden. [test]
- **A device must never join that same chat again** with the same key. It would start a second chain. So when
  the other person writes again, it has to be in **a new, empty chat**.
- **No network reset is needed.** It is work in the app and the coordinator zomes.
- **The other person keeps everything.** Nothing we build can delete from their phone.

## How a chat is stored
Every private chat is its own small network: a clone of the conversation cell, found by a secret address in your
encrypted inbox (ADR 0043). Every device in the chat keeps all of it, photos too (`target_arc_factor: 1`, and
photos are pieces stored in the same network). [read]

## What deleting removes
- Holochain first switches the clone off, then deletes it. The app can do the first today; the second is offered to
  the server's own interface and to zome code (`delete_clone_cell`), so it needs one new coordinator function. [read]
- The chat's database file is gone afterwards, with messages, photos and your own chain in it. The other person
  still read and wrote as before. [test]
- **A small file stays:** `p2p-peer-meta-…`, with network notes about that chat, no messages. [test] It shows that
  a chat existed. Removing it needs a small patch in `vendor/holochain`.
- It is an ordinary deletion, not a secure wipe of the storage.
- Not touched: saved copies (ADR 0169) and photos you downloaded. They are files outside the app. [read]

## Can the phone join that chat again?
**Not safely.** Each device has one key for all its chats (ADR 0175), and joining again starts a new first entry
under it. In the test:
- The phone let itself back in, and the other device then held **two chains** under one key. [test]
- Nothing objected during four minutes of writing: no warrant, no block. [test] The check only looks for two
  entries that follow the same one, and two fresh starts share none. [read] That is luck, not permission. ADR 0128
  calls it a fork; a later Holochain may punish it, and whether a log-in can then restore that chain is unknown. [open]
- **It came back broken:** some old messages returned and others never did. The person who had been invited could
  no longer write ("You're not in this chat anymore"). [test] Probably the leftover network file made the phone
  ask only for what was newer. [open]

**Today's app would do this by itself:** Messages opens every chat in the inbox and joins the ones it doesn't have. [read]
So the first thing to build is a private note, "I deleted this chat", that every way into a chat checks. Such notes already
reach all your devices and nobody else can read them (`acting::keep`, ADR 0175). [read]

**What to do instead,** in this order, so that a crash half-way is harmless:
1. Check that others hold everything this phone wrote, as signing out does (ADR 0092). If not, say so (picture 3).
2. Write the private note.
3. Start a new, empty chat with the same person and send its invitation.
4. Delete the old one.

**Your other devices** read the note when the app is next open there, check their own unsent messages as in step 1, and delete
their copy. A device that is never opened again keeps its copy; removing it in Settings doesn't erase it either. Only the device
you deleted on starts the new chat. A device added later reads the note and never joins. None of this is tested yet. [open]

The other person's app then writes in the newest chat with you and shows both as one conversation. A new chat between
the same two keys worked at once after the deletion, in both directions. [test] Showing two chats as one is new work.

Restoring your old chain from the other person's phone would avoid the second chain, but Holochain only does that for a
whole account, not one chat, [read] and it would bring the deleted messages back.

## What happens where
| Where | What happens |
| --- | --- |
| **Your other devices** | Each has its own key and copy. [read] They delete it when next opened, because of the note |
| **A device you add later, or the app installed again** | It has a new key and could join, [read] but the note says no |
| **A browser account** | The copy is on the server and shared by all your browsers. It counts as one of your devices. Deleting removes it from your account, **but if the other person also uses the website, the server keeps the file for them.** [test] |
| **Groups** | Leave first; that is sent to the others. Today Leave group keeps the messages on your phone, out of sight. [read] If you also delete them, your devices can't rejoin that group, even if you are added back |
| **Message requests** | The app has none: a stranger's first message is simply a chat. [read] Deleting it should not leave a door open if you also block them |
| **Requests to a service** | They live in a chat too, so their card goes with it. [read] Suggest leaving Delete out for those |
| **Saved copies** | Stay, and can't be put back into the app |
| **After a network reset** | A reset that starts empty: all chats are gone anyway. One that keeps data: your devices don't carry the chat, but the note must come along, or the chat returns from the other person. [read] |

## If the other person's phone was the only other copy
- **They keep the chat** and can go on reading it. [test]
- **Your copy was their safety net.** If they lose their phone afterwards, nobody has it: the 24 words bring back an
  account, not a chat no one holds. [read]
- **What hadn't reached them is lost** when you delete, which is why step 1 comes first. [read]
- If both delete, the chat is gone for good.

## What would need a reset (a DNA change)
- Nothing in the plan above.
- A real "left this chat" entry in chats of two: the rules allow leaving only for groups. [read] The new chat does the job.
- Deleting for both people. Even then it could only ask the other app; a copy can always be kept.

## Still open for the owner
**Groups.** When you leave a group today, its messages stay stored on your devices where you can't see them. Should leaving offer a
tick, "Also delete its messages"? Suggest yes, off by default. With it, you can't come back to that same group.

## Order of work, before launch
1. The private note, and every way into a chat checks it.
2. The coordinator function that switches a chat off and deletes it, tested on a device and on the server.
3. One conversation shown from two chats with the same person, with the quiet line on both sides.
4. The menu, the question, unsent messages, and the other devices.
5. Scenarios with two devices each: one offline while the chat is deleted, both people deleting, a device added later.
6. A Holochain patch for the leftover network file.

## Not tried
Real phones, a poor connection between two phones, deleting through a zome function (the test used the server's
interface), a server with sleeping accounts, and more than one device per person.
