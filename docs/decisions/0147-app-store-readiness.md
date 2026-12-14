# 0147: What the app stores require, and what's built

Status: accepted (2026-12-14, the owner asked for "everything necessary for acceptance to app stores" and gave Claude the calls overnight)

## Context
The owner won't launch until the Android and iPhone apps are ready (ADR 0143). Google Play and
Apple's App Review each refuse apps that miss a list of requirements. Most can be built now;
a few need the owner's accounts, money or a public text they approve.

## Decision
Built now:
- **"Delete account", in the app.** Both stores require that an account made in the app can be
  deleted in the app, under that name. Settings › Account's "Deactivate account" is now "Delete
  account". It does what it did (ADR 0133): the account is closed for good and its keys forgotten;
  public work stays on other people's devices, which the panel says plainly.
- **A public page, `/delete-account`.** Google Play's listing must link to a web page that says
  how to delete an account. It works signed out and shows at once, without waiting on the network.
- **Android backup off.** `allowBackup="false"` plus data-extraction rules that exclude
  everything, so the keys never reach Google's cloud backup or a phone-to-phone copy. A new
  phone signs in with the 24 words. (Play's Data safety form asks about this.)
- **Apple's privacy manifest** (`native/ios/PrivacyInfo.xcprivacy`): no tracking, no data
  collected by us, and the reasons for the system calls the WebView and Holochain's storage make.
  The Xcode project is generated in CI, so `scripts/ios-privacy.sh` adds it after `ios init`.
- **Export compliance**: `ITSAppUsesNonExemptEncryption = false`. The app only uses standard,
  published encryption (TLS, QUIC, libsodium) for the network's own security, which is exempt.
  App Store Connect asks once anyway; the owner gives the same answer.
- Already in place or on the launch branch: camera, microphone and location reasons (ADR 0143);
  reporting content, blocking people and terms agreed at sign-up (ADR 0133), which Apple's
  rule 1.2 asks of apps with user-generated content.

Needs the owner (in `docs/store/` drafts, PR #471):
- A privacy policy at a public URL, a support page with a contact, and the store texts. These
  are legal or personal, so they wait for the owner's approval.
- The developer accounts (Play $25 once, Apple $99 a year), signing keys, screenshots from a
  real phone, the content rating and Data safety forms, and Play's 14-day closed test.

## Consequences
- An app-store reviewer finds "Delete account" where they expect it, and the listing's deletion
  link works without an account.
- Restoring a phone from a backup doesn't restore the account; the 24 words do. That's the
  design (the keys only ever live on the person's devices).
