# Privacy policy (DRAFT for the owner to approve; not legal advice)

Needed by Google Play and the App Store before the phone apps can be listed. Once approved it
goes on a public page (for example `/privacy` on the website), its link goes in both store
listings, and the app needs a link to it too. Words in [brackets] are for the owner to fill in:
[OWNER_QUESTIONS.md](OWNER_QUESTIONS.md) lists them.

Checked against the code on 24 Dec 2026. It describes the app **as it is that day**, including
things we may want to change first (the gaps in OWNER_QUESTIONS.md). Check it again when any of
those change, and just before publishing.

---

**Social Production: privacy policy**

Last updated: [date]. Operator: [name], contact: [contact address].

This policy covers the Social Production apps and website. "We" means the operator, who runs the
website and one server that is always on (the "seed").

## The short version
Social Production is a peer-to-peer network. What you publish is stored by the computers taking
part, including yours, and our seed is one of them. Public things are public for good. We don't
sell data, show ads, or use analytics or tracking.

## What is public
Anyone can read these, also without an account, and they carry your username:

- your profile: name, picture, cover, bio and home area;
- public projects, events, requests, posts, comments and project chats, with their photos, files
  and places;
- your votes, ratings, roles, the safety steps you ticked, who you follow and vouch for, and
  reports you make about public posts;
- what you borrow, give or hand over in the commons, and donations unless you give privately;
- technical records the network needs: your public key, a key for each of your devices, that you
  were active (at most once an hour), and your app's version and storage setting.

Other people's devices keep copies of all this, and may carry it over when the network moves to a
new version. You can edit or delete a post, and the app then stops showing the old one, but the
record stays on the network. The hide switches in Settings › Privacy change what the app shows,
not what is stored.

## What is private
Direct messages, group chats, private communities and private events are held only by the devices
of their members, and are encrypted while they travel between those devices.

There is one exception. **If any member uses the website, our seed holds that member's copy**, and
as its operator we would be technically able to read it. We don't [confirm]. A chat whose members
all use the phone or desktop app isn't on our seed.

Some things around private chats aren't hidden: anyone on the network can see that one account
invited another (not to what), and our server that helps devices find each other can tell which
devices are in the same private group. Anyone in a chat can save a copy of it as a file.

Your blocks, read marks and settings are stored on the network sealed, so that only your own
devices can open them. Our seed is one of those devices if you use the website.

## Your account and keys
Your account is made from 24 words. There is no email address, phone number or password, and
nobody can reset it for you.

- **In the phone and desktop apps** the words are used on your device and not saved. Each device
  makes a key of its own, kept in the app's private storage. We never receive it. Android doesn't
  back it up to Google.
- **On the website** your browser sends the secret your words stand for to our seed, over an
  encrypted connection. The seed uses it to sign you in, or to remove a device, and doesn't save
  it. The seed then runs one device of your account for you, with a key of its own, and holds your
  private chats so that you can use them in a browser.

You can use one account on several devices, and add or remove them in Settings › Devices. A
removed device keeps what it had already downloaded.

## What our server keeps
- A copy of everything public, like other always-on computers in the network.
- For people who use the website: their copy of the account and private chats, when they signed up
  and were last active, their passkeys (the public half), and for each browser its key, what it
  says it is (such as Firefox on Windows) and when it was last used.
- For people who can get notifications: an address for each device (see Notifications).
- In memory only, never in a file: your internet address, to limit sign-ups, tests and place
  searches (for a minute up to a day), and recent place answers (a day).

Our seed's own logs don't record your internet address. They can hold account keys and error
messages. [Our hosting company, Railway, may keep connection logs of its own: check how long.]
The servers are in [country].

## What other computers can see
In a peer-to-peer network, computers connect to each other. The devices your app connects to, our
server that helps devices find each other, and backup servers run by others can see your internet
address and which networks your device is in. The server forgets this about 20 minutes after you
leave. When two devices can't connect directly, what they send passes through it, encrypted.

The phone app doesn't keep the whole feed's index itself. When you open the feed, search, or look
at the map, it asks desktop computers of other members, or our seed. They get your search words or
the place you are looking around, and your account's key when a desktop answers.

## Location
The app asks for your location only when you tap to use it, or when you open the map after
switching on device location in Settings. It uses it to show what is near you or to pin a place. It
doesn't follow you, and it never uses your location in the background.

- **Naming the spot.** Your exact coordinates, or the place you type, go to OpenStreetMap's
  Nominatim service. In the apps they go straight from your device; on the website, through our
  seed.
- **What's near you.** The place you look around goes to the computers that answer (above).
- **A first guess.** If you open the map and haven't set a place, your internet address goes to
  ip-api.com to find your approximate area. This is sent without encryption.
- **The map itself** is drawn from pictures by CARTO (or MapLibre if CARTO doesn't answer). They
  see your internet address and which part of the map you look at.

Your chosen default place is kept on your device. We don't keep a history of your locations. A
place you add to your profile, a project or an event is as public as that page.

## Camera, microphone, photos and files
- **Camera:** only while you scan a QR code.
- **Microphone:** only in voice calls. There are no video calls. Calls are encrypted, go directly
  between the two devices, and aren't recorded. The other person's device can see your internet
  address, and a Google server helps the two devices find each other and sees it too.
- **Photos and files:** only the ones you choose. Photos are made smaller before they are sent,
  which removes the location a camera may have saved in them. Other files are sent as they are.

## Notifications
**Android.** If your phone has Google's services, Google gives the app an address for
notifications (a Firebase token) when you open it. The app sends it to our seed, and to up to two
other computers that members approved for this ("relays"), also if you haven't allowed
notifications. You can use a UnifiedPush app instead of Google in Settings › Notifications.

**In a browser** this happens only if you turn notifications on. The address then belongs to your
browser's own push service.

What a notification says is sealed so that only your device can open it (and our seed, if you use
the website). The relays see who sent it, who it is for and when. Google, or your browser's push
service, sees that something was sent to your device and the sender's account key. On your phone a
notification can show the start of a comment, or of a message that mentions you.

Turning notifications off in a browser cancels the address. On a phone, you turn them off in the
phone's own settings: they then no longer show, but the address stays with the relays until Google
or the UnifiedPush app says it no longer works, for example after you uninstall the app.

## Payments
Donations to a fund go to a holding body (a legal organisation the network approved), through its
own Stripe or PayPal page or its bank account. We never receive the money, and we never see your
card details. The payment company and the holding body handle your payment under their own rules.

The amount given to a fund is public. Your name is public unless you choose to give privately; then
only the holding body can see it.

## The website
The website's letters (fonts) come from Google, which sees your internet address. The website
keeps your sign-in, settings and drafts in your browser. It has no advertising or tracking cookies.

## Deleting your account
Go to Settings › Account › Delete account, in the app or on the website. How it works is also at
[address of the website]/delete-account.

- **What goes:** your account is closed for good and nobody can use it again. You no longer count
  in votes. The device you delete it on removes its copy of your account and private chats. Your
  other devices sign out when they are next opened. If you used the website, our seed deletes your
  private chats, passkeys, browser list and sign-in records 30 days later.
- **What stays:** your public posts, comments, votes and projects, and your profile, marked as
  deactivated. They are held by many people's devices, so neither you nor we can take them back.
  Messages you sent stay with the people you sent them to.
- **Also left behind:** keys that can no longer do anything stay in the app's storage until you
  uninstall it, and on our seed if you used the website. Your phone's notification address goes
  as described above.

If you have lost your 24 words and are signed in nowhere, nobody can close the account for you,
because nobody else has the key.

## Reports and safety
Anyone can report a post, comment or message, and members vote on whether it stays. A removed item
is no longer shown by the app, but its record stays on the network. You can block a person; they
aren't told. [How to report something illegal or urgent, such as child abuse material, and to whom.]

## Children
The app isn't for people under [age]. [How this is checked.]

## Your rights
You can see and change what you published in the app itself, and save a copy of your chats in
Settings › Account. For anything we hold on our seed, or to complain, write to [contact address]. We
answer within [30 days]. If you're in Australia and not happy with our answer, you can contact the
Office of the Australian Information Commissioner (oaic.gov.au).

## Changes and contact
We'll post changes here and in the app. Questions: [contact address].
