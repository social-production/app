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

## 2. Desktop updates (about 10 minutes)
Follow [docs/DESKTOP_UPDATES.md](../DESKTOP_UPDATES.md): make the update key, back it up in your
password manager, add `TAURI_SIGNING_PRIVATE_KEY`, `TAURI_SIGNING_PRIVATE_KEY_PASSWORD` (secrets)
and `SP_UPDATER_PUBKEY` (variable). Then tell Claude, who checks the first signed release and
that an installed desktop offers "Update to … and restart".

## 3. Android signing key (about 10 minutes)
The key that proves future Android updates come from you. Lose it and phones can't update.
1. With Java installed (Android Studio includes it):
   ```
   keytool -genkeypair -v -keystore social-production-upload.jks -alias upload \
     -keyalg RSA -keysize 4096 -validity 10000
   ```
   Use one password for both prompts (the build reads one).
2. Back up the `.jks` file and the password in your password manager.
3. GitHub → `social-production/app` → Settings → Secrets and variables → Actions → New secret:
   - `ANDROID_KEYSTORE`: the file as base64 (`base64 -w0 social-production-upload.jks` on Linux,
     `base64 -i social-production-upload.jks` on macOS, `[Convert]::ToBase64String([IO.File]::ReadAllBytes("social-production-upload.jks"))` in PowerShell)
   - `ANDROID_KEY_ALIAS`: `upload`
   - `ANDROID_KEY_PASSWORD`: the password
4. The next nightly (or Actions → phones → Run workflow) publishes a signed APK on the
   `android-latest` release.

## 4. Firebase, so Android phones get notifications while closed (about 20 minutes)
ADR 0150. Free.
1. [console.firebase.google.com](https://console.firebase.google.com) → Add project
   "Social Production" (analytics off).
2. Add an Android app with package name `org.socialproduction.app`.
3. From Project settings → General, copy into GitHub secrets: `FCM_APP_ID` (App ID),
   `FCM_PROJECT_ID`, `FCM_API_KEY` (Web API key), `FCM_SENDER_ID` (Cloud Messaging sender ID).
   These are app settings, not sending keys.
4. Project settings → Service accounts → Generate new private key. That JSON file **is** a
   sending key: put its whole contents in Railway's `seed-node` variable `RELAY_FCM_ACCOUNT`
   (docs/DEPLOYMENT.md), and keep a copy in your password manager. Don't put it in GitHub.
5. Project settings → Users and permissions → add a second trusted person as **Owner**, so the
   group doesn't lose notifications if you lose access. Firebase only carries "something's new"
   wake-ups; it never sees messages or accounts, and any relay the group approves can send them.

## 5. On your phones (about 30 minutes, after 3 and 4)
- **Android:** install the APK from About › Get the app (allow installs from the browser once).
  Sign up a test account, log in with a phrase on a second device, scan a QR code to link a
  device, send a chat, join a project, close the app and have someone message you (a
  notification should arrive), and take a call with the app closed (full-screen ring).
- **iPhone (browser for now):** open the site in Safari, Share → Add to Home Screen, sign in,
  check the QR camera and notifications.
Tell Claude anything that looks wrong, with a screenshot.

## 6. Store accounts (when you can)
- **Google Play** ($25 USD once): a personal developer account, then a closed test with 12+
  testers for 14 days before it can go public. The store texts and privacy answers are drafted
  in PR #471 (unpublished until you approve them). Add a second trusted person as an admin in
  the Play Console (Users and permissions), as for Firebase.
- **Apple Developer Program** ($99 USD a year): later. The iPhone build is kept ready. Consider
  enrolling as an organisation (needs a registered body) so the account can belong to the group.
- Keep the Android signing key and the desktop update key in a password manager a second trusted
  person can also reach.

## 7. Launch
When the phone apps are ready, say **"launch"** to a session. It merges `claude/launch-dna`
(a fresh network), and you and your wife sign up first: the first two accounts are the
founders.
