# 0186. A phone's push address exists only while it is wanted

Status: accepted (owner, 24 Dec 2026). Coordinator, seed and apps; no reset. Builds on ADR 0150, 0181.

## Context
The Android app asked Google for a push address (a token) as it opened and gave it to the relays,
also when notifications weren't allowed. Nothing took it back: `unregister_device` was never called,
and the seed's clean-up of closed accounts left the `relay_devices` table alone.

## Decision
- **No address before the person's yes.** Google's library no longer makes one by itself
  (`firebase_messaging_auto_init_enabled` is off), and `Wakers.follow` asks for one only while the phone
  shows this app's notifications.
- **Turned off, signed out or account closed: it goes back.** The app takes its line out of the
  person's route, every relay is told to forget it (`relays/unregister_with`), and the phone deletes
  the address at Google or the UnifiedPush app, so it no longer works even if a relay was offline.
  A relay that didn't answer is asked again every 30 seconds while the person is signed in. Browsers
  do the same when push is turned off there.
- **Signing out does this first,** because it writes to the account, and that has to be saved too
  before the device's copy goes (ADR 0092). It waits 8 seconds at most.
- **The seed forgets the devices of closed accounts** within the hour, whoever hosted them, and
  `forget_person` clears them too.

## Consequences
- Turning notifications off in the phone's own settings while the app is closed takes effect at
  Google and the relays when the app is next opened. Until then the phone shows nothing.
- After saying yes it can take up to a minute before a closed phone can be woken.
- A desktop that is a relay forgets a device when told, or when Google says the address is dead. It
  doesn't look for closed accounts itself.
- Rows from before ADR 0181 are kept under a device's key, which no notice is addressed to. They
  aren't used, and only the next network reset removes them.
