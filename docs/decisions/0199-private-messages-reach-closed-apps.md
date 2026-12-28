# 0199. A private message reaches a closed app

Status: **accepted** (2026-12-28, asked by the owner). No DNA hash change, no reset.
Builds on [0108](./0108-push-notifications.md), [0150](./0150-push-relays.md),
[0181](./0181-calls-ring-a-closed-app.md) and [0186](./0186-push-address-only-while-wanted.md).

## Context
With the app closed, a call rang and an @mention arrived, but a plain private message said nothing: no
notice was ever sent for one. A message differs from the other notices in three ways. There are many of
them. People mute chats, and a sender can't know that. And its words are read as coming from someone you
know, while anyone's app can send anyone a notice.

## Decision

**One notice for a message.** Kind `message`, category `messages`, a link that opens the chat, and the
start of the text (180 characters), "Photo", or the file's name. Whoever is mentioned gets kind `mention`
instead, never both, and nobody outside the chat gets either. It goes out after the message is written
and nobody waits for it: a notice that fails changes nothing (`services/chatNotices.ts`).

**The device decides what to show**, as for calls. While the app is open it writes down its chats: who is
in each, a group's name, and which are quiet (muted, left, or turned away). It takes this from the chat
list and unread count the app reads anyway (`services/chatList.ts`). Then, when a push comes:

| The push names | What shows |
| --- | --- |
| a quiet chat, or comes from someone you blocked | nothing |
| a chat its sender is in | the sender as *you* know them (`Ann · Garden` in a group) and their words |
| a group the sender isn't in, as far as this device knows | the group's name and "New message" |
| a direct chat with someone else | nothing |
| a chat this device doesn't know yet | "New message", without words or a name |

The last rows are there because a chat can be new, or a group can have grown, since the app was last open.
A sender's words are shown only when the device can tell they belong there.

The same rules are written three times, for want of a shared language: `domain/chatNotices.ts` (computers),
`static/sw-chats.js` (browsers) and `push/Chats.kt` (Android, UnifiedPush included). **Any notice that opens a
private chat is judged this way**, whatever its kind says.

**Through the relays only.** They carry the notice sealed, with the sender's pass, so the device can check who
wrote it. The website's server no longer pushes its own copy of a private chat's notice: that copy doesn't say
who sent it. An open app on a computer hears the sender's device from Holochain (`recv_remote_signal`
now passes it on).

**One notification for each chat.** A newer message replaces the words. It makes a sound at most once a minute;
in between it changes silently. It goes away when you open that chat, and none comes while the chat is on
screen on that device: the page tells Android, and the service worker asks the page.

**Few calls.** The first message goes at once. What follows within four seconds goes as one notice with the
newest words, sooner if the app is put away. So ten quick messages are two or three calls, not ten.

**Settings › Notifications › Messages** switches it off, on by default. The device now also keeps the
switched-off categories and "Show what it's about" for its closed app. Until now a relay's push ignored
both, for every kind of notice.

## Consequences
- Coordinators, UI, the gateway and Android only.
- A muted chat still costs a push that the phone drops. In a browser, Chrome may then say by itself that the site was
  updated in the background, if that happens often. The sender can't be told who muted a chat without telling
  them something private.
- **Reading a chat on one device doesn't clear another's notification** until the chat is opened there. That would
  take a push for each reading.
- Older Android apps show the notice as it is: a new notification for each, and muted chats aren't quiet. They have to
  update.
- A share into a chat keeps its own notice ("Ann shared a project with you") and sends no second one.
- A group is at most 50 people, and a message wakes all of them; other notices still wake 30.
- Computers can't replace a notification, so there a chat shows at most one a minute.
- Notices to other people are still worded in the sender's language where an older app shows them; newer ones
  use the reader's.
- The iPhone is not included, as in 0181.

## Rejected
- **Telling senders who muted a chat:** it saves pushes and tells people something they shouldn't know.
- **Dropping every message from a chat the device doesn't know:** the first message from someone new
  would never arrive, and that is the one most worth a notification.
- **A list of all unread messages in the notification:** more to keep on the phone, and more of a private chat on the lock
  screen.
