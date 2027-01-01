import { t } from '#lib/i18n/index.ts';
import { CONTACT, OPERATOR, POLICY_DATE, SERVER_COUNTRY } from '#lib/domain/operator.ts';

import type { LegalSection } from './content.ts';

/**
 * The privacy policy (from docs/store/PRIVACY_POLICY_DRAFT.md, PR #609, shortened). It waits for the
 * owner's approval. It says what the app does, so change it whenever that changes. Words in
 * [brackets] are for the owner; the rest of the blanks are in `#lib/domain/operator.ts`.
 */
export const privacyIntro = (): string =>
  t('Last updated: {date}. Operator: {name}. Contact: {contact}.', {
    date: POLICY_DATE,
    name: OPERATOR,
    contact: CONTACT,
  });

/** What is stored, and who can see it. */
const stored = (): LegalSection[] => [
  {
    title: t('The short version'),
    text: [
      t(
        'Social Production is a peer-to-peer network. What you publish is stored by the computers taking part, including yours. The operator runs the website and one server that is always on, the seed.',
      ),
      t(
        'Public things are public for good. We don’t sell data, show ads, or use analytics or tracking.',
      ),
    ],
  },
  {
    title: t('What is public'),
    text: [
      t(
        'Anyone can read these, also without an account, with your username on them: your profile; public projects, events, requests, posts, comments and project chats, with their photos, files and places; your votes, ratings and roles; who you follow and vouch for; reports you make about public posts; what you borrow or give in the commons; and donations, unless you give privately.',
      ),
      t(
        'Public too are technical records the network needs: your public key and one for each of your devices, that you were active (at most once an hour), and your app’s version and storage setting.',
      ),
      t(
        'Other people’s devices keep copies of all this. You can edit or delete a post, and the app then stops showing it, but the record stays on the network.',
      ),
    ],
  },
  {
    title: t('What is private'),
    text: [
      t(
        'Direct messages, groups, private communities and private events are held only by their members’ devices, and are encrypted while they travel.',
      ),
      t(
        'There is one exception. If a member uses the website, the seed holds that member’s copy, and the operator would technically be able to read it. [We don’t: to be confirmed.]',
      ),
      t(
        'Anyone on the network can see that one account invited another, but not to what. Anyone in a chat can save a copy of it.',
      ),
    ],
  },
  {
    title: t('Your account'),
    text: [
      t(
        'Your account is made from 24 words. There is no email address, phone number or password, and nobody can reset it for you.',
      ),
      t(
        'In the apps, each device makes a key of its own and keeps it. On the website, the seed runs one device of your account for you and holds its key.',
      ),
    ],
  },
];

/** What the always-on computers hold and see. */
const seen = (): LegalSection[] => [
  {
    title: t('What the seed keeps'),
    text: [
      t(
        'A copy of everything public. For people who use the website also: their private chats, when they signed up and were last active, their passkeys (the public half), and what each browser says it is. For people who allow notifications: an address for each device.',
      ),
      t(
        'Your internet address is kept in memory only, for at most a day, to limit sign-ups and searches. The hosting company may keep connection logs of its own. The servers are in {country}.',
        { country: SERVER_COUNTRY },
      ),
    ],
  },
  {
    title: t('What other computers can see'),
    text: [
      t(
        'Computers in the network connect to each other, so the ones yours connects to can see your internet address. When you open the feed, search or look at the map, computers of other members or the seed answer, and get your search words or the place you are looking at.',
      ),
      t(
        'In a call, the other person’s device can see your internet address, and a Google server helps the two devices find each other.',
      ),
      t(
        'Calls use a relay, a computer in the network that passes the sound on. It sees the internet addresses of both devices but can’t hear the call. “Only call directly” in Settings keeps your calls away from relays.',
      ),
    ],
  },
];

/** What the app uses, and who else hears of it. */
const used = (): LegalSection[] => [
  {
    title: t('Location'),
    text: [
      t(
        'The app asks where you are only when you tap to use it, and only roughly. It never follows you or asks in the background.',
      ),
      t(
        'A place you search for, or the spot to be named, goes to OpenStreetMap’s Nominatim service. The map’s pictures come from CARTO or MapLibre, who see your internet address and which part of the map you look at.',
      ),
      t('Your default place stays on your device. A place you add to something public is public.'),
    ],
  },
  {
    title: t('Camera, microphone and files'),
    text: [
      t(
        'The camera is used only to scan QR codes, and the microphone only in calls, which are encrypted and never recorded. Only the photos and files you choose are used. Photos are made smaller first, which removes the location a camera may have saved in them. Other files are sent as they are.',
      ),
    ],
  },
  {
    title: t('Notifications'),
    text: [
      t(
        'Only if you allow them, your device gets an address from Google, your UnifiedPush app or your browser’s maker, and gives it to the seed and up to two other computers that members approved. When you turn notifications off, sign out or delete your account, the address is taken back.',
      ),
      t(
        'What a notification says is sealed so that only your device can open it, and the seed if you use the website. Those in between see that something was sent to your device, and by which account.',
      ),
    ],
  },
  {
    title: t('Payments'),
    text: [
      t(
        'Donations go to a legal organisation that the network approved, through its own payment page or bank account. We never receive the money or see your card. The amount is public, and so is your name unless you give privately.',
      ),
    ],
  },
  {
    title: t('The website'),
    text: [
      t(
        'Its letters (fonts) come from Google, which sees your internet address. Your sign-in, settings and drafts are kept in your browser. There are no advertising or tracking cookies.',
      ),
    ],
  },
];

const choices = (): LegalSection[] => [
  {
    title: t('Deleting your account'),
    text: [
      t(
        'In Settings, under Account, choose Delete account. Your profile is emptied, your posts, threads and comments are taken down, and the account is closed for good. If you used the website, the seed deletes your private chats and sign-in records 30 days later.',
      ),
      t(
        'Projects, events and requests you started stay, without your name, and so do your votes and the messages you sent to others. Other people’s devices may keep copies of what was public, and nobody can call those back.',
      ),
      t(
        'If you have lost your 24 words and are signed in nowhere, nobody can delete the account for you, because nobody else has the key.',
      ),
    ],
  },
  {
    title: t('Age'),
    text: [
      t('Social Production is for people aged 18 and over. Everyone confirms this when they join.'),
    ],
  },
  {
    title: t('Your rights'),
    text: [
      t(
        'You can see and change what you published in the app, and save a copy of your chats in Settings. For anything the seed holds, or to complain, write to {contact}. We answer within [30 days]. In Australia you can also turn to the Office of the Australian Information Commissioner (oaic.gov.au).',
        { contact: CONTACT },
      ),
      t('Changes to this policy are posted here.'),
    ],
  },
];

export const privacyPolicy = (): LegalSection[] => [
  ...stored(),
  ...seen(),
  ...used(),
  ...choices(),
];
