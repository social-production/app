# On the owner's PC: what only you can do before launch

Everything a cloud session can do is done or in flight (STATUS.md). This list is what needs your
computer, your phones or your own accounts. Work through it with a Claude Code session on your
PC (in the `app` folder); it can walk you through each step and check the result. None of
these steps puts a secret in the repository or in a chat: keys go only into GitHub's Secrets
page or Railway's variables.

## 1. Desktop app checks (about 30 minutes)
1. **Log in with an existing phrase** (ADR 0128). Install the desktop app from
   [desktop-latest](https://github.com/social-production/app/releases/tag/desktop-latest), choose
   Log in, type a test account's 24 words (not your real account yet), and check you get that
   account back, with its name, chats and projects, and not a new empty one.
2. **Two desktops** (SEEDLESS B3). If you have a second computer: one desktop on the default
   Storage, the second with `SP_STORAGE=light`. The second should get its feed from the first.
3. **Finish the fake data.** Only 3 people are in. It stopped at the old limit of 5 sign-ups a day per
   connection; the limit is 50 now. Run `scripts/demo-data.sh` again with the folder used before (the
   command is in [docs/DEPLOYMENT.md](../DEPLOYMENT.md), "The reset", step 5). It takes 30 to 60 minutes.
   Keep that folder: it holds the made-up people's words, and it must never go into the repository.

## 2. Keys: made, now keep them safe
Nothing to make here any more. The desktop update key, the Android signing key and Firebase (the
Google service that wakes a closed Android phone) are set up and in use. **Don't make new ones:**
installed apps accept updates only from the keys they know. What is left:
- Check that the desktop update key, the `.jks` file, their passwords and the Firebase JSON file are
  in your password manager, and that a second trusted person can reach them.
- Check that Firebase has a second trusted person as **Owner** (Project settings → Users and permissions).

How they were set up: [docs/DESKTOP_UPDATES.md](../DESKTOP_UPDATES.md) and ADR 0150.

## 3. Choose a relay for calls
On 27 Dec a call between a phone and a PC connected without sound. When two networks can't reach
each other directly, the sound needs a relay, and none is set up. The options, prices and a
recommendation are in a comment on the pull request that brought this page up to date (28 Dec 2026).
Say which one you want; Claude then builds our side and tells you which account to open.

## 4. On your phones (about 30 minutes)
**First install the new Android version, from 28 Dec 2026 or later**, from About › Get the app: older ones don't ring
while closed. Private chat both ways and a call with the app open already worked on 27 Dec. Still to try:
- **Ringing:** close the app and have someone call you. Then again with the screen locked.
- **Messages:** close the app and have someone write to you. A notification should come.
- **Votes:** vote and undo it within 5 seconds. Vote again and change it.
- **Keyboard:** start a new proposal and type. The field should stay above the buttons.
- **Call sound:** call between two separate networks, for example home Wi-Fi and another person's mobile
  data. Not a PC on the phone's own hotspot. Without a relay it can stay silent; then the call should say so.
- **iPhone (browser for now):** open the site in Safari, Share → Add to Home Screen, sign in,
  check the QR camera and notifications.

Tell Claude anything that looks wrong, with a screenshot.

## 5. Store accounts (when you can)
- **Google Play** ($25 USD once): a personal developer account, then a closed test with 12+
  testers for 14 days before it can go public. The store texts and privacy answers are drafted
  in PR #471 (unpublished until you approve them). Add a second trusted person as an admin in
  the Play Console (Users and permissions), as for Firebase.
- **Apple Developer Program** ($99 USD a year): later. The iPhone build is kept ready. Consider
  enrolling as an organisation (needs a registered body) so the account can belong to the group.
- Keep the Android signing key and the desktop update key in a password manager a second trusted
  person can also reach.

## 6. Launch
The big release of 27 Dec is live on a test network, and its first moderators are two test founders.
When the phone apps are ready, say **"launch"** to a session. It starts one more fresh network, and
you and one family member sign up there first, on the website: the first two accounts become the founders.
No fake data goes on that network.
