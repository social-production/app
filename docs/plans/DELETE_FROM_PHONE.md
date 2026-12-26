# Plan: delete a chat from this phone

26 December 2026. Drawings: `docs/mockups/delete-from-phone.html`. **Nothing is built.** Hide chat stays as it is.
Each statement says how sure it is: **[read]** in the code, **[test]** seen in a throwaway test with real
Holochain devices on one machine, **[open]** not known.

## The short answer
- **Yes, a phone can really delete its copy.** The chat's file is removed, not hidden. [test]
- **The phone must never join that same chat again** with the same key. It would start a second chain. So when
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
So the first thing to build is a private note, "deleted on this device", that every way into a chat checks.

**What to do instead,** in this order, so that a crash half-way is harmless:
1. Check that others hold everything this phone wrote, as signing out does (ADR 0092). If not, say so (picture 3).
2. Write the private note.
3. Start a new, empty chat with the same person and send its invitation.
4. Delete the old one.

The other person's app then writes in the newest chat with you and shows both as one conversation. A new chat between
the same two keys worked at once after the deletion, in both directions. [test] Showing two chats as one is new work.

Restoring your old chain from the other person's phone would avoid the second chain, but Holochain only does that for a
whole account, not one chat, [read] and it would bring the deleted messages back.

## What happens where
| Where | What happens |
| --- | --- |
| **Your other devices** | Each has its own key and copy, so they keep the chat. [read] The new chat shows there below the old messages |
| **A phone you add later, or the app installed again** | It has a new key and may join, so the old chat comes back from whoever still has it, [read] unless the note covers all your devices |
| **A browser account** | The copy is on the server and shared by all your browsers. Deleting removes it from your account, **but if the other person also uses the website, the server keeps the file for them.** [test] |
| **Groups** | Leave first; that is sent to the others. Today Leave group keeps the messages on your phone, out of sight. [read] After deleting, this phone can't rejoin that group, even if you are added back |
| **Message requests** | The app has none: a stranger's first message is simply a chat. [read] Deleting it should not leave a door open if you also block them |
| **Requests to a service** | They live in a chat too, so their card goes with it. [read] Suggest leaving Delete out for those |
| **Saved copies** | Stay, and can't be put back into the app |
| **After a network reset** | A reset that starts empty: all chats are gone anyway. One that keeps data: this phone doesn't carry the chat, but the note must come along, or the chat returns from the other person. [read] |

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

## Questions for the owner
1. **Does the other person see that you deleted it?** Suggest yes, one quiet line. Otherwise they answer to messages you no longer have.
2. **Only this phone, or all your devices?** Suggest only this one, as the name says.
3. **May it come back on a phone you add later?** Suggest no: the note then covers new devices, while those you have keep it.
4. **Is "can't be brought back" all right?** Suggest yes, with Save a copy one row above.
5. **Groups: as a tick in Leave group?** Suggest yes, off by default, saying that this phone can't rejoin.
6. **When?** Suggest after launch.

## Not tried
Real phones, a poor connection between two phones, deleting through a zome function (the test used the server's
interface), a server with sleeping accounts, and more than one device per person.
