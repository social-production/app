# Before Google Play: what the owner decides, and what the app still lacks

Written 24 Dec 2026, from the code on `main` that day and Google's and the Australian regulators'
own pages. Not legal advice. The texts these answers go into:
[PRIVACY_POLICY_DRAFT.md](PRIVACY_POLICY_DRAFT.md) and [LISTING_DRAFT.md](LISTING_DRAFT.md).

**The app isn't ready to submit yet.** Gaps 1 to 6 below would probably get it refused. The closed test
can be prepared meanwhile.

## Your decisions

1. **Whose name is on it: a personal or an organisation account?**
   Recommended: personal, unless a registered body already exists.
   Why: an organisation needs a registration and a D-U-N-S number. A personal account shows your
   **legal name, country and email** to everyone; an organisation's shows its address and phone
   number too ([Google](https://support.google.com/googleplay/android-developer/answer/13628312)).
   Google also asks if you are a "trader", which shows an address and phone number. You can answer no
   while the app isn't offered in Europe or the UK
   ([Google](https://support.google.com/googleplay/android-developer/answer/17594752)).

2. **A contact address** for the policy, the store and support.
   Recommended: a new mailbox for this only, read by two people.
   Why: it is public, and deletion and safety requests arrive there.

3. **The youngest age.**
   Recommended: 18 and over for the first release, with Google's "Restrict Minor Access" switched on
   ([Google](https://support.google.com/googleplay/android-developer/answer/9867159)).
   Why: strangers meet through the app, and nobody can take a post down at once. Australian law also
   asks more of apps that let in under-16s (question 4) and under-18s
   ([children's privacy code](https://www.oaic.gov.au/privacy/privacy-registers/privacy-codes/childrens-online-privacy-code),
   in force from 10 December 2027).

4. **Does Australia's social media age law cover the app?**
   Recommended: ask eSafety or a lawyer before opening it to the public, and keep the answer.
   Why: each service has to judge this itself, and the app looks like it could be covered: people
   post, and interact with each other. A covered service must take reasonable steps to keep under-16s
   from having accounts, and the fines are very large
   ([eSafety](https://www.esafety.gov.au/about-us/industry-regulation/social-media-age-restrictions/which-platforms-are-age-restricted)).

5. **Who may hide child abuse material at once, and who is Google's contact for it?**
   Recommended: one narrow exception to "only members' votes remove posts": two named people may hide
   this one kind of material, and every use is listed in public.
   Why: Google requires apps in its Social category to act on it, to publish rules against it and to
   name a contact. Today nobody can hide it without a vote (gap 2).

6. **What should "Delete account" take away?**
   Recommended: before closing the account, the app also empties the profile (name, picture, bio, area)
   and deletes the person's own posts from view.
   Why: Google says closing an account isn't deleting it (gap 1). Copies on other devices still can't
   be recalled, and the policy says so.

7. **May the phone app stop asking for the precise location?**
   Recommended: yes. Use the approximate one, and let people move the pin.
   Why: it avoids a new Google rule that starts on 27 January 2027 (gap 4).

8. **May ringing over a locked screen wait?**
   Recommended: yes, take that permission out of the first release.
   Why: it doesn't work yet, and Google allows it by default only for calling and alarm apps (gap 5).

9. **Facts only you can confirm for the policy.**
   - That nobody reads the private chats held on the seed. Recommended: promise it, if it's true.
   - Which country the servers are in, and how long Railway keeps its own connection logs (both in
     Railway's settings and documents).
   - How fast you answer people. Recommended: 30 days, a usual time you can keep.

10. **A web address of your own.**
    Recommended: yes, before the store links are made.
    Why: the policy, support, child safety and delete pages need addresses that stay. The site now
    has a Railway address.

11. **Who tests, and in which countries.** At least 12 people with Android phones, for 14 days in a row.
    Recommended: invite about 20, and offer the app in Australia only at first.
    Why: one country means one set of laws to start with. Google requires the test of new personal
    accounts, and a tester who leaves early doesn't count
    ([Google](https://support.google.com/googleplay/android-developer/answer/14151465)).

12. **Approve the texts.** Recommended: have a lawyer read the policy once.
    Why: a business with a turnover of $3 million or less is usually outside Australia's Privacy Act, but
    there are exceptions
    ([OAIC](https://www.oaic.gov.au/privacy/privacy-guidance-for-organisations-and-government-agencies/organisations/small-business)),
    and Google asks for an accurate policy whatever your size.

## Gaps that need code

### Google Play requires these
1. **Deleting an account only closes it.** Google says "temporary account deactivation"
   isn't deletion, and that the account's data must go too
   ([deletion](https://support.google.com/googleplay/android-developer/answer/13327111),
   [user data](https://support.google.com/googleplay/android-developer/answer/10144311)). Our delete
   writes a "deactivated" mark and leaves profile and posts in view.
   `ui/src/lib/features/settings/AccountSettings.svelte`,
   `dnas/directory/zomes/coordinator/identity/src/deactivation.rs`. The web page `/delete-account`
   exists, but offers no contact for someone who is stuck.
   Even with question 6 built, a reviewer may object to what stays on other devices.
2. **Nobody can remove illegal material.** Reports are decided only by votes
   (`crates/sp_moderation`), with no quick way for the worst cases, and "child abuse" isn't a reason in
   the report sheet (`ui/src/lib/components/moderation/ReportComposer.svelte`). There is no page
   with rules against it. Google asks for all of this
   ([child safety](https://support.google.com/googleplay/android-developer/answer/14747720)), and for
   effective moderation
   ([posts by users](https://support.google.com/googleplay/android-developer/answer/9876937)).
3. **No privacy policy page, and no link in the app.** Google wants both. Nothing in `ui/src/routes`
   yet; the link fits in Settings, About and the sign-up's last step.
4. **Precise location.** The app targets Android 17 (`native/gen/android/app/build.gradle.kts`) and
   asks for `ACCESS_FINE_LOCATION` (`AndroidManifest.xml`). From 27 January 2027 that needs Android's own
   location button, or a declaration that explains why the button isn't enough
   ([Google](https://support.google.com/googleplay/android-developer/answer/17033915)). Without the
   precise permission neither is needed; check on a phone that "My location" still works.
5. **Full-screen ringing is asked for but never used.** Nothing sends a "call" notice: the only
   sender, `ui/src/lib/services/notices.ts`, has no such kind, although
   `dnas/directory/zomes/coordinator/notices/src/relay.rs` and `Notifier.kt` wait for one. So a closed
   app doesn't ring. Either take `USE_FULL_SCREEN_INTENT` out, or build the notice, declare it and ask
   the person, since calls aren't the app's main purpose
   ([Google](https://support.google.com/googleplay/android-developer/answer/13392821)).
6. **One lookup isn't encrypted.** `services/geo/src/settings.rs` asks `http://ip-api.com`, and the map
   does it without asking when no place is set (`ui/src/lib/features/map/markerLoader.ts`,
   `initialCenter`). Google requires personal data to be sent encrypted. The free service has no encrypted
   version and is for non-commercial use only ([its terms](https://ip-api.com/docs/legal)). Drop it, or
   use another service.
7. **Reporting and blocking people.** Google requires both. A profile's menu has only "Mark as a bot"
   (`ui/src/lib/features/people/ProfileMenu.svelte`), and only for vouched members. Blocking doesn't stop
   the person's calls (`ui/src/lib/services/calls.ts`) or their notifications on a phone
   (`Notifier.kt`), although the block sheet promises "No notifications from anything they do".
8. **The terms don't name what is forbidden** beyond threats and harassment
   (`ui/src/lib/domain/agreement.ts`). Google wants forbidden content defined; at least illegal
   material and sexual content involving children.
9. **No age question at sign-up** (`ui/src/lib/features/account/SignupFlow.svelte`), needed for
   whatever question 3 decides.

### Privacy promises the app doesn't keep
10. **Phone notifications.** The phone's address goes to the relays when the app opens, before anyone
    allows notifications (`push/Wakers.kt`, `ui/src/lib/features/shell/phonePushLoop.ts`). Nothing takes it
    back: `unregister_device` is never called, and the seed's own clean-up after 30 days leaves the
    `relay_devices` table alone (`services/gateway/src/store.rs`, `forget_person`).
11. **Two settings do nothing on a phone:** "Show what it's about" (which promises a private lock
    screen) and the notification categories. `Notifier.kt` always shows everything, including the start
    of a reply, or of a message that mentions you.
12. **Address search while typing** (`LocationPicker.svelte`, `PlaceSearchField.svelte`).
    OpenStreetMap forbids this on its free service, and its limit of one search a second counts all
    our users together ([its rules](https://operations.osmfoundation.org/policies/nominatim/)). It could
    cut the app off.

### Wrong words in the app
13. - `/delete-account` says deleting in the phone app removes its keys "at once". They stay in the
      app's storage, unusable, until it is uninstalled (`native/src/account.rs`).
    - Deleting on a phone doesn't mention the website's copy of the account, kept for 30 days
      (`LeaveSummary.svelte`, shown there without `hosted`).
    - The agreement says "your name stops showing"; the delete panel says posts stay "under your old
      name". The second is true.
    - The iPhone app says the camera shows "your video in calls" (`native/Info.ios.plist`), but calls have
      no video. `native/ios/PrivacyInfo.xcprivacy` says no data is collected.

### Before the closed test
14. **The published Android app is on a different network** from the website and the seed, so nothing
    written on it reaches anyone. The fix is PR #608, still open on 24 Dec.

## Not checked
- Anything on a real phone: this was done by reading the code. In particular, how a payment page opens on
  Android (`native/src/pay.rs`), and the location permission inside the app.
- Railway's logs, settings and region, and the Firebase project.
- eSafety's and the OAIC's pages refuse automatic reading, so those points come from search results
  of the same pages. Open the links before relying on them.
- Google's forms themselves, which need the account. Its rules change often: check again on the day.
