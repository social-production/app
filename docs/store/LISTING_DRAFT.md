# Store listing (DRAFT for the owner to approve)

For Google Play (Android) first; the App Store (iPhone) later. Nothing here is published until the
owner approves it and the accounts exist. Checked against the code and Google's pages on
24 Dec 2026. What the owner must decide, and what the app still lacks, is in
[OWNER_QUESTIONS.md](OWNER_QUESTIONS.md).

## Name
Social Production

## Short description (Play, 80 characters)
Plan local projects together, decide by vote, and share what you make.

## Subtitle (App Store, 30 characters)
Make things together, locally

## Description
Social Production helps neighbours organise real work together: a community garden, a repair
café, a tool library, a meal roster, a game of basketball, open-source software.

- **Start or join a project.** Propose it, gather support, and plan it together.
- **Decide together.** Plans, roles and changes go to a vote of the people involved.
- **Turn up and do it.** Activities on a shared calendar, with roles to take, safety steps where
  they're needed, and chats for every group.
- **Share what's made.** Register what was produced and hand it out fairly: first come, lottery,
  equal shares, open commons, or delivery to another project such as a food hub.
- **Borrow what you need.** Tools, supplies and spaces the network shares.
- **Find what's near you** on the map: projects, events and requests in your area.
- **Talk.** Direct and group chats, and voice calls between two people.
- **On all your devices.** One account on your phone, your computer and the website, in ten
  languages.
- **Owned by no company.** The network runs peer to peer. Your account is made from 24 words that
  only you keep. No ads, no tracking.

Good to know: what you post in public is copied to many people's devices and can't be fully taken
back. Private chats stay with their members; if a member uses the website, our server holds that
member's copy.

## Category
Play: Social. App Store: Social Networking (secondary: Productivity).

"Social" brings Google's child safety rules with it (OWNER_QUESTIONS.md, gap 2).

## Pictures
Play needs an icon of 512 × 512, a feature graphic of 1024 × 500, and 2 to 8 phone screenshots
([Google's sizes](https://support.google.com/googleplay/android-developer/answer/9866151)).

Screenshots (phone, light theme, made-up people and projects, never real ones):
1. Feed with project cards near you.
2. A project's Activities: calendar and sessions.
3. The vote sheet on a plan.
4. Produced, with a batch and its list.
5. The map with pins.
6. A group chat.

## Data safety (Play)
The earlier draft said "data collected: none". That was wrong: Google counts anything sent off the
phone as collected, including to our server, and by libraries such as Firebase
([Google's definitions](https://support.google.com/googleplay/android-developer/answer/10787469)).
Its exception for end-to-end encryption doesn't cover our chats, because our server can hold a
website member's copy. These are the suggested answers for the app as it is now. The person who
submits the form is responsible for them, so read them once with Claude before sending.

| Data | Collected | Shared | Why |
|---|---|---|---|
| Approximate location | Yes, optional | Yes: ip-api.com, CARTO | A first guess for the map; the map's pictures |
| Precise location | Yes, optional | Yes: OpenStreetMap's Nominatim | Naming your spot; what's near you; places you add |
| Name | Yes, required | No | Your username, public |
| User IDs | Yes, required | No | Your public key and device keys, public |
| Other personal info | Yes, optional | No | Bio and home area, public |
| Purchase history | Yes, optional | No | Donations: amount, and name unless private |
| Other in-app messages | Yes, optional | No | Chats |
| Photos | Yes, optional | No | Photos you post or send |
| Files and docs | Yes, optional | No | Files you send in a chat |
| App interactions | Yes, required | No | That you were active, at most once an hour, public |
| In-app search history | Yes, optional | No | Search words go to the computers that answer; the app doesn't save them there |
| Other user-generated content | Yes, optional | No | Projects, posts, comments, votes, reports, bookings |
| Other app performance data | Yes, required | No | App version and storage setting, public |
| Device or other IDs | Yes, required | No | The notification token (Firebase or UnifiedPush) |

- **Purpose** for every row: app functionality. For the username, public key and device keys also:
  account management. Nothing is used for ads or analytics.
- **"Shared: No"** relies on Google's exception for things a person sends on purpose, such as a
  public post. If the form or a reviewer sees it differently, answer Yes: that is the safe side.
- **Not collected:** email, phone number, contacts, card or bank details of donors, health,
  calendar, SMS, crash logs. Call sound goes between the two phones, encrypted, so nobody in the
  middle can hear it.
- **Encrypted in transit: No, for now.** One lookup, the first guess of your area, goes to ip-api.com
  without encryption (OWNER_QUESTIONS.md, gap 6). Once that is fixed the answer is Yes.
- **Can people ask for their data to be deleted?** They can delete their account in the app
  (Settings › Account › Delete account) and on the website. Public posts stay, and the form and policy
  must say so (gap 1).
- **Delete account link:** `[address of the website]/delete-account`. The page exists.

## Other Play forms
- **Privacy policy:** its public address, once approved.
- **Ads:** none.
- **App access:** a reviewer can sign up without email or phone. Give them a test account's 24 words
  as well, made for this only, with a few projects and a chat to look at.
- **Target age:** [age groups] (question 3).
- **Content rating:** say yes to people talking to each other, posting content and sharing their
  location.
- **Financial features:** every app fills this in
  ([Google](https://support.google.com/googleplay/android-developer/answer/13849271)). "Crowdfunding"
  is one of its options and the closest to our funds. Donations and physical goods don't need
  Google's own payment system
  ([Payments policy](https://support.google.com/googleplay/android-developer/answer/9858738)), as
  long as the body holding the money is tax-exempt or nothing digital is given in return.
- **Permissions:**

| Permission in the app | Why | Form |
|---|---|---|
| Camera | Scanning a QR code. There are no video calls | None |
| Microphone, audio settings | Voice calls | None |
| Precise and approximate location | What's near you; pinning a place | Location declaration (gap 4) |
| Notifications | Votes, replies, invitations | None |
| Full-screen notification | A ringing call. **Doesn't work yet** | Full-screen intent (gap 5) |

## App privacy (App Store, later)
The same facts as the table above. `native/ios/PrivacyInfo.xcprivacy` still says no data is
collected, so it has to change with this. Encryption: only standard encryption, exempt.

## Still needed
- The privacy policy approved, on a public page, with a link to it in the app.
- A support address, shown on Google Play, and a support page.
- A child safety page and a contact for it.
- The pictures above, taken once the launch network is live.
- The code gaps in OWNER_QUESTIONS.md closed, and the closed test done.
