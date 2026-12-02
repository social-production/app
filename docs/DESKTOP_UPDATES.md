# Turning on desktop updates (owner, once)

The app and CI are ready (ADR 0134). They need the project's update key, which only you should
hold. About ten minutes.

1. **Make the key** on your computer (Node installed), choosing a password when asked:

   ```
   npx @tauri-apps/cli@2.12.6 signer generate -w ~/.tauri/social-production.key
   ```

   This writes `social-production.key` (private) and `social-production.key.pub` (public).

2. **Back up both files and the password** somewhere safe (a password manager). If the private
   key is lost, existing desktops can't update until everyone reinstalls.

3. **Give them to GitHub**: repository `social-production/app` → Settings → Secrets and
   variables → Actions.
   - *Secrets* tab, New repository secret:
     - `TAURI_SIGNING_PRIVATE_KEY`: the whole contents of `social-production.key`
     - `TAURI_SIGNING_PRIVATE_KEY_PASSWORD`: the password from step 1
   - *Variables* tab, New repository variable:
     - `SP_UPDATER_PUBKEY`: the whole contents of `social-production.key.pub`

4. **Tell Claude**. The next build of main (or Actions → desktop → Run workflow) makes version
   0.1.N with signed installers and `latest.json` on the Desktop preview release. Claude checks
   the run and moves the About page's download links to the installers.

From then on each desktop's Network › This device shows "Update to … and restart" when a newer
build is published.
