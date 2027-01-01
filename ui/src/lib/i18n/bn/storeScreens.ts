import type { Entry } from '../languages.ts';

/** Privacy policy, child safety rules, joining at 18 and deleting an account (docs/mockups/store-ready.html). */
export const storeScreens: Record<string, Entry> = {
  'A copy of everything public. For people who use the website also: their private chats, when they signed up and were last active, their passkeys (the public half), and what each browser says it is. For people who allow notifications: an address for each device.':
    'প্রকাশ্য সবকিছুর একটি কপি। যাঁরা ওয়েবসাইট ব্যবহার করেন, তাঁদের ক্ষেত্রে আরও থাকে: তাঁদের ব্যক্তিগত চ্যাট, কবে সাইন আপ করেছেন ও শেষ কবে সক্রিয় ছিলেন, তাঁদের পাসকি (প্রকাশ্য অংশটি), আর প্রতিটি ব্রাউজার নিজের যে পরিচয় দেয়। যাঁরা নোটিফিকেশনের অনুমতি দেন, তাঁদের ক্ষেত্রে: প্রতিটি ডিভাইসের জন্য একটি ঠিকানা।',
  'A place you search for, or the spot to be named, goes to OpenStreetMap’s Nominatim service. The map’s pictures come from CARTO or MapLibre, who see your internet address and which part of the map you look at.':
    'আপনি যে জায়গা খোঁজেন, বা যে স্থানের নাম জানতে হয়, তা OpenStreetMap-এর Nominatim পরিষেবায় যায়। মানচিত্রের ছবি আসে CARTO বা MapLibre থেকে; তারা আপনার ইন্টারনেট ঠিকানা এবং আপনি মানচিত্রের কোন অংশ দেখছেন তা দেখতে পায়।',
  Age: 'বয়স',
  'Any sexual content involving someone under 18, also when it is drawn or made by a computer. Approaching a child sexually, or asking a child for pictures. Threatening a child with pictures. Sharing where to find such material.':
    '18 বছরের কম বয়সী কাউকে নিয়ে যেকোনো যৌন কনটেন্ট, আঁকা বা কম্পিউটারে তৈরি হলেও। যৌন উদ্দেশ্যে কোনো শিশুর সঙ্গে যোগাযোগ করা, বা কোনো শিশুর কাছে ছবি চাওয়া। ছবি দিয়ে কোনো শিশুকে হুমকি দেওয়া। এমন জিনিস কোথায় পাওয়া যায় তা জানানো।',
  'Anyone can read these, also without an account, with your username on them: your profile; public projects, events, requests, posts, comments and project chats, with their photos, files and places; your votes, ratings and roles; who you follow and vouch for; reports you make about public posts; what you borrow or give in the commons; and donations, unless you give privately.':
    'এগুলো যে কেউ পড়তে পারেন, অ্যাকাউন্ট না থাকলেও, আর সঙ্গে আপনার ইউজারনেম থাকে: আপনার প্রোফাইল; প্রকাশ্য প্রকল্প, অনুষ্ঠান, অনুরোধ, পোস্ট, মন্তব্য ও প্রকল্পের চ্যাট, সেগুলোর ছবি, ফাইল ও জায়গাসহ; আপনার ভোট, রেটিং ও ভূমিকা; আপনি কাকে অনুসরণ করেন ও কার প্রতি আস্থা জানান; প্রকাশ্য পোস্ট নিয়ে আপনার করা রিপোর্ট; যৌথ সম্পদ থেকে আপনি যা ধার নেন বা সেখানে যা দেন; এবং দান, যদি না আপনি গোপনে দেন।',
  'Anyone on the network can see that one account invited another, but not to what. Anyone in a chat can save a copy of it.':
    'একটি অ্যাকাউন্ট অন্যটিকে আমন্ত্রণ জানিয়েছে, তা নেটওয়ার্কের যে কেউ দেখতে পারেন, তবে কীসে আমন্ত্রণ তা নয়। চ্যাটে থাকা যে কেউ সেটির একটি কপি সেভ করতে পারেন।',
  'Block them. You can also report a message in the chat.':
    'তাঁকে ব্লক করুন। আপনি চ্যাটের কোনো বার্তা নিয়ে রিপোর্টও করতে পারেন।',
  'Call the police first. In Australia the number is 000.':
    'আগে পুলিশে ফোন করুন। অস্ট্রেলিয়ায় নম্বরটি 000।',
  'Camera, microphone and files': 'ক্যামেরা, মাইক্রোফোন ও ফাইল',
  'Changes to this policy are posted here.': 'এই নীতিতে কোনো পরিবর্তন হলে তা এখানে প্রকাশ করা হয়।',
  'Child safety rules': 'শিশু সুরক্ষার নিয়ম',
  'Choose it below on their profile, tap ⋮, then Report.':
    'নিচে তাঁর প্রোফাইল থেকে সেটি বেছে নিন, ⋮-এ চাপুন, তারপর ‘রিপোর্ট করুন’।',
  'Close my account anyway': 'তবুও আমার অ্যাকাউন্ট বন্ধ করুন',
  'Closing your account': 'আপনার অ্যাকাউন্ট বন্ধ করা হচ্ছে',
  'Computers in the network connect to each other, so the ones yours connects to can see your internet address. When you open the feed, search or look at the map, computers of other members or the seed answer, and get your search words or the place you are looking at.':
    'নেটওয়ার্কের কম্পিউটারগুলো একে অপরের সঙ্গে যুক্ত হয়, তাই আপনার কম্পিউটার যেগুলোর সঙ্গে যুক্ত হয় সেগুলো আপনার ইন্টারনেট ঠিকানা দেখতে পারে। আপনি ফিড খুললে, কিছু খুঁজলে বা মানচিত্র দেখলে অন্য সদস্যদের কম্পিউটার বা সিড উত্তর দেয়, এবং আপনার খোঁজার শব্দ বা আপনি যে জায়গা দেখছেন তা পায়।',
  'Copies on other people’s devices can’t be called back, so telling the police matters.':
    'অন্যদের ডিভাইসে থাকা কপি ফিরিয়ে আনা যায় না, তাই পুলিশকে জানানো জরুরি।',
  'Copies on other people’s devices. Nobody can call those back.':
    'অন্যদের ডিভাইসে থাকা কপি। সেগুলো কেউ ফিরিয়ে আনতে পারে না।',
  'Could not delete this account.': 'এই অ্যাকাউন্ট মোছা যায়নি।',
  'Delete your account any time in Settings. Your profile and your own posts go with it.':
    'সেটিংস থেকে যেকোনো সময় আপনার অ্যাকাউন্ট মুছুন। সঙ্গে আপনার প্রোফাইল ও আপনার নিজের পোস্টও মুছে যায়।',
  'Deleted account': 'মুছে ফেলা অ্যাকাউন্ট',
  'Deleting your account': 'আপনার অ্যাকাউন্ট মোছা হচ্ছে',
  'Direct messages, groups, private communities and private events are held only by their members’ devices, and are encrypted while they travel.':
    'সরাসরি বার্তা, গ্রুপ, ব্যক্তিগত কমিউনিটি ও ব্যক্তিগত অনুষ্ঠান শুধু সেগুলোর সদস্যদের ডিভাইসেই থাকে, এবং পাঠানোর পথে এনক্রিপ্ট করা থাকে।',
  'Donations go to a legal organisation that the network approved, through its own payment page or bank account. We never receive the money or see your card. The amount is public, and so is your name unless you give privately.':
    'দান যায় নেটওয়ার্কের অনুমোদিত একটি আইনসম্মত সংস্থার কাছে, তাদের নিজস্ব পেমেন্ট পেজ বা ব্যাংক অ্যাকাউন্টের মাধ্যমে। আমরা কখনো টাকা পাই না বা আপনার কার্ড দেখি না। দানের পরিমাণ প্রকাশ্য, আর গোপনে না দিলে আপনার নামও প্রকাশ্য।',
  'Don’t share it, not even to warn others. Tap ⋮ on it, then Report. Then write to {contact} and say where it is, without sending the material itself.':
    'এটি শেয়ার করবেন না, অন্যদের সতর্ক করতেও নয়। এটির ⋮-এ চাপুন, তারপর ‘রিপোর্ট করুন’। এরপর {contact}-এ লিখে জানান এটি কোথায় আছে, তবে জিনিসটি পাঠাবেন না।',
  'Emptying your profile': 'আপনার প্রোফাইল খালি করা হচ্ছে',
  'For good. Here is exactly what goes and what stays.':
    'চিরতরে। ঠিক কী মুছে যায় আর কী থেকে যায়, তা এখানে দেওয়া হলো।',
  'I am 18 or older': 'আমার বয়স 18 বা তার বেশি',
  'If a child is in danger now': 'কোনো শিশু এখন বিপদে থাকলে',
  'If you have lost your 24 words and are signed in nowhere, nobody can delete the account for you, because nobody else has the key.':
    'আপনি যদি আপনার 24টি শব্দ হারিয়ে ফেলেন এবং কোথাও সাইন ইন করা না থাকেন, তাহলে আপনার হয়ে কেউ অ্যাকাউন্টটি মুছতে পারবে না, কারণ চাবিটি আর কারও কাছে নেই।',
  'If you see it': 'আপনি এটি দেখলে',
  'In Settings, under Account, choose Delete account. Your profile is emptied, your posts, threads and comments are taken down, and the account is closed for good. If you used the website, the seed deletes your private chats and sign-in records 30 days later.':
    'সেটিংসে ‘অ্যাকাউন্ট’ অংশে ‘অ্যাকাউন্ট মুছুন’ বেছে নিন। আপনার প্রোফাইল খালি করা হয়, আপনার পোস্ট, আলোচনা ও মন্তব্য সরিয়ে ফেলা হয়, এবং অ্যাকাউন্টটি চিরতরে বন্ধ হয়ে যায়। আপনি ওয়েবসাইট ব্যবহার করে থাকলে, এর 30 দিন পরে সিড আপনার ব্যক্তিগত চ্যাট ও সাইন ইনের তথ্য মুছে দেয়।',
  'In a call, the other person’s device can see your internet address, and a Google server helps the two devices find each other.':
    'কলের সময় অপর ব্যক্তির ডিভাইস আপনার ইন্টারনেট ঠিকানা দেখতে পারে, আর Google-এর একটি সার্ভার দুটি ডিভাইসকে একে অপরকে খুঁজে পেতে সাহায্য করে।',
  'Calls use a relay, a computer in the network that passes the sound on. It sees the internet addresses of both devices but can’t hear the call. “Only call directly” in Settings keeps your calls away from relays.':
    'কলে রিলে ব্যবহার হয়। রিলে হলো নেটওয়ার্কের এমন কম্পিউটার, যা শব্দ পৌঁছে দেয়। এটি দুটি ডিভাইসেরই ইন্টারনেট ঠিকানা দেখে, কিন্তু কল শুনতে পারে না। সেটিংসে “শুধু সরাসরি কল করুন” চালু করলে আপনার কল রিলের মাধ্যমে যায় না।',
  'In the apps, each device makes a key of its own and keeps it. On the website, the seed runs one device of your account for you and holds its key.':
    'অ্যাপে প্রতিটি ডিভাইস নিজের একটি চাবি তৈরি করে নিজের কাছেই রাখে। ওয়েবসাইটে সিড আপনার হয়ে আপনার অ্যাকাউন্টের একটি ডিভাইস চালায় এবং সেটির চাবি রাখে।',
  'It isn’t a real person': 'এটি আসল মানুষ নয়',
  'Its letters (fonts) come from Google, which sees your internet address. Your sign-in, settings and drafts are kept in your browser. There are no advertising or tracking cookies.':
    'এর অক্ষরগুলো (ফন্ট) আসে Google থেকে, যারা আপনার ইন্টারনেট ঠিকানা দেখতে পায়। আপনার সাইন ইন, সেটিংস ও খসড়া আপনার ব্রাউজারে রাখা হয়। বিজ্ঞাপন বা ট্র্যাকিংয়ের কোনো কুকি নেই।',
  'Keep the app open. If it closes, it carries on when you open it again.':
    'অ্যাপটি খোলা রাখুন। বন্ধ হয়ে গেলে, আবার খুললে কাজটি চলতে থাকবে।',
  'Last updated: {date}. Operator: {name}. Contact: {contact}.':
    'সর্বশেষ হালনাগাদ: {date}। পরিচালক: {name}। যোগাযোগ: {contact}।',
  'Mark the account as a bot. Members review it.':
    'অ্যাকাউন্টটিকে বট হিসেবে চিহ্নিত করুন। সদস্যরা এটি পর্যালোচনা করেন।',
  'Messages or calls to me': 'আমাকে পাঠানো বার্তা বা করা কল',
  'Never allowed': 'কখনোই অনুমোদিত নয়',
  'Not possible right now.': 'এখন সম্ভব নয়।',
  'Only if you allow them, your device gets an address from Google, your UnifiedPush app or your browser’s maker, and gives it to the seed and up to two other computers that members approved. When you turn notifications off, sign out or delete your account, the address is taken back.':
    'শুধু আপনি অনুমতি দিলে, আপনার ডিভাইস Google, আপনার UnifiedPush অ্যাপ বা আপনার ব্রাউজারের নির্মাতার কাছ থেকে একটি ঠিকানা পায়, এবং তা সিডকে ও সদস্যদের অনুমোদিত সর্বোচ্চ আরও দুটি কম্পিউটারকে দেয়। আপনি নোটিফিকেশন বন্ধ করলে, সাইন আউট করলে বা অ্যাকাউন্ট মুছলে ঠিকানাটি ফিরিয়ে নেওয়া হয়।',
  'Other people’s devices keep copies of all this. You can edit or delete a post, and the app then stops showing it, but the record stays on the network.':
    'অন্যদের ডিভাইসে এসবের কপি থাকে। আপনি কোনো পোস্ট সম্পাদনা করতে বা মুছতে পারেন, তখন অ্যাপ সেটি আর দেখায় না, কিন্তু রেকর্ডটি নেটওয়ার্কে থেকে যায়।',
  Payments: 'পেমেন্ট',
  'Privacy policy': 'গোপনীয়তা নীতি',
  'Projects, events and requests you started stay, without your name, and so do your votes and the messages you sent to others. Other people’s devices may keep copies of what was public, and nobody can call those back.':
    'আপনার শুরু করা প্রকল্প, অনুষ্ঠান ও অনুরোধ আপনার নাম ছাড়া থেকে যায়, আপনার ভোট এবং অন্যদের পাঠানো আপনার বার্তাও থেকে যায়। যা প্রকাশ্য ছিল তার কপি অন্যদের ডিভাইসে থেকে যেতে পারে, আর সেগুলো কেউ ফিরিয়ে আনতে পারে না।',
  'Projects, events and requests you started, and your votes, under the name “Deleted account”. Other people take part in them.':
    'আপনার শুরু করা প্রকল্প, অনুষ্ঠান ও অনুরোধ, এবং আপনার ভোট, ‘মুছে ফেলা অ্যাকাউন্ট’ নামে। অন্যরাও এগুলোতে অংশ নেন।',
  'Public things are public for good. We don’t sell data, show ads, or use analytics or tracking.':
    'প্রকাশ্য জিনিস চিরকালের জন্য প্রকাশ্য। আমরা তথ্য বিক্রি করি না, বিজ্ঞাপন দেখাই না, এবং অ্যানালিটিক্স বা ট্র্যাকিং ব্যবহার করি না।',
  'Public too are technical records the network needs: your public key and one for each of your devices, that you were active (at most once an hour), and your app’s version and storage setting.':
    'নেটওয়ার্কের দরকারি কিছু কারিগরি তথ্যও প্রকাশ্য: আপনার প্রকাশ্য চাবি ও আপনার প্রতিটি ডিভাইসের একটি করে প্রকাশ্য চাবি, আপনি সক্রিয় ছিলেন কি না (ঘণ্টায় সর্বোচ্চ একবার), এবং আপনার অ্যাপের সংস্করণ ও স্টোরেজ সেটিং।',
  'Report {name}': 'রিপোর্ট করুন: {name}',
  'Rules and privacy': 'নিয়ম ও গোপনীয়তা',
  'Sexual content involving children, scams, and anything else that is against the law.':
    'শিশুদের নিয়ে যৌন কনটেন্ট, প্রতারণা, এবং আইনবিরুদ্ধ অন্য যেকোনো কিছু।',
  'Signing out': 'সাইন আউট করা হচ্ছে',
  'Social Production is a peer-to-peer network. What you publish is stored by the computers taking part, including yours. The operator runs the website and one server that is always on, the seed.':
    'Social Production এমন একটি নেটওয়ার্ক যেখানে কম্পিউটারগুলো সরাসরি একে অপরের সঙ্গে যুক্ত। আপনি যা প্রকাশ করেন তা অংশগ্রহণকারী কম্পিউটারগুলোতে রাখা হয়, আপনারটিতেও। পরিচালক ওয়েবসাইটটি এবং সবসময় চালু থাকা একটি সার্ভার চালান, যার নাম সিড।',
  'Social Production is for people aged 18 and over. Everyone confirms this when they join.':
    'Social Production 18 বছর ও তার বেশি বয়সীদের জন্য। যোগ দেওয়ার সময় সবাই এটি নিশ্চিত করেন।',
  'Something they wrote or posted': 'তাঁর লেখা বা পোস্ট করা কিছু',
  'Taking down your posts and comments': 'আপনার পোস্ট ও মন্তব্য সরানো হচ্ছে',
  'The app asks where you are only when you tap to use it, and only roughly. It never follows you or asks in the background.':
    'আপনি অবস্থান ব্যবহার করতে চাপলে তবেই অ্যাপ জানতে চায় আপনি কোথায় আছেন, তাও শুধু মোটামুটিভাবে। এটি কখনো আপনাকে অনুসরণ করে না বা পটভূমিতে জানতে চায় না।',
  'The camera is used only to scan QR codes, and the microphone only in calls, which are encrypted and never recorded. Only the photos and files you choose are used. Photos are made smaller first, which removes the location a camera may have saved in them. Other files are sent as they are.':
    'ক্যামেরা শুধু QR কোড স্ক্যান করতে ব্যবহার হয়, আর মাইক্রোফোন শুধু কলে; কলগুলো এনক্রিপ্ট করা থাকে এবং কখনো রেকর্ড করা হয় না। শুধু আপনার বেছে নেওয়া ছবি ও ফাইল ব্যবহার হয়। ছবি আগে ছোট করা হয়, এতে ক্যামেরা সেগুলোতে যে অবস্থান সেভ করে থাকতে পারে তা মুছে যায়। অন্য ফাইল যেমন আছে তেমনই পাঠানো হয়।',
  'The short version': 'সংক্ষেপে',
  'Their name, picture or bio, or something illegal': 'তাঁর নাম, ছবি বা পরিচয়, অথবা বেআইনি কিছু',
  'There is one exception. If a member uses the website, the seed holds that member’s copy, and the operator would technically be able to read it. [We don’t: to be confirmed.]':
    'একটি ব্যতিক্রম আছে। কোনো সদস্য ওয়েবসাইট ব্যবহার করলে সেই সদস্যের কপি সিডের কাছে থাকে, এবং কারিগরি দিক থেকে পরিচালকের পক্ষে তা পড়া সম্ভব। [আমরা পড়ি না: নিশ্চিত করা বাকি।]',
  'This account was deleted. Its votes, and projects others are in, stay.':
    'এই অ্যাকাউন্ট মুছে ফেলা হয়েছে। এর ভোট, এবং যেসব প্রকল্পে অন্যরা আছেন, সেগুলো থেকে যায়।',
  'What a notification says is sealed so that only your device can open it, and the seed if you use the website. Those in between see that something was sent to your device, and by which account.':
    'নোটিফিকেশনে কী লেখা আছে তা এমনভাবে বন্ধ করা থাকে যে শুধু আপনার ডিভাইসই তা খুলতে পারে, আর আপনি ওয়েবসাইট ব্যবহার করলে সিডও পারে। মাঝখানে যারা থাকে তারা দেখে যে আপনার ডিভাইসে কিছু পাঠানো হয়েছে, এবং কোন অ্যাকাউন্ট পাঠিয়েছে।',
  'What is it about?': 'এটি কী নিয়ে?',
  'What is private': 'কী ব্যক্তিগত',
  'What is public': 'কী প্রকাশ্য',
  'What other computers can see': 'অন্য কম্পিউটার যা দেখতে পারে',
  'What the seed keeps': 'সিড যা রাখে',
  'What we do': 'আমরা যা করি',
  'Who to contact': 'কার সঙ্গে যোগাযোগ করবেন',
  'Write to {contact}. If someone is in danger now, call the police first.':
    '{contact}-এ লিখুন। কেউ এখন বিপদে থাকলে আগে পুলিশে ফোন করুন।',
  'You blocked them. You can also report a message in the chat.':
    'আপনি তাঁকে ব্লক করেছেন। আপনি চ্যাটের কোনো বার্তা নিয়ে রিপোর্টও করতে পারেন।',
  'You can see and change what you published in the app, and save a copy of your chats in Settings. For anything the seed holds, or to complain, write to {contact}. We answer within [30 days]. In Australia you can also turn to the Office of the Australian Information Commissioner (oaic.gov.au).':
    'আপনি যা প্রকাশ করেছেন তা অ্যাপে দেখতে ও বদলাতে পারেন, এবং সেটিংসে আপনার চ্যাটের একটি কপি সেভ করতে পারেন। সিডের কাছে থাকা কোনো কিছুর জন্য, বা অভিযোগ জানাতে, {contact}-এ লিখুন। আমরা [30 দিনের] মধ্যে উত্তর দিই। অস্ট্রেলিয়ায় আপনি অস্ট্রেলিয়ার তথ্য কমিশনারের দপ্তরেও (Office of the Australian Information Commissioner, oaic.gov.au) যেতে পারেন।',
  'You marked this account as a bot.': 'আপনি এই অ্যাকাউন্টকে বট হিসেবে চিহ্নিত করেছেন।',
  'Your account': 'আপনার অ্যাকাউন্ট',
  'Your account is made from 24 words. There is no email address, phone number or password, and nobody can reset it for you.':
    'আপনার অ্যাকাউন্ট 24টি শব্দ থেকে তৈরি। কোনো ইমেইল ঠিকানা, ফোন নম্বর বা পাসওয়ার্ড নেই, এবং কেউ আপনার হয়ে এটি রিসেট করতে পারে না।',
  'Your account, for good: nobody, you included, can sign in or post as you again.':
    'আপনার অ্যাকাউন্ট, চিরতরে: কেউই, আপনিও না, আর কখনো আপনার নামে সাইন ইন বা পোস্ট করতে পারবেন না।',
  'Your default place stays on your device. A place you add to something public is public.':
    'আপনার ডিফল্ট জায়গা আপনার ডিভাইসেই থাকে। প্রকাশ্য কিছুতে আপনি যে জায়গা যোগ করেন তা প্রকাশ্য।',
  'Your internet address is kept in memory only, for at most a day, to limit sign-ups and searches. The hosting company may keep connection logs of its own. The servers are in {country}.':
    'সাইন আপ ও খোঁজার সংখ্যা সীমিত রাখতে আপনার ইন্টারনেট ঠিকানা শুধু মেমরিতে রাখা হয়, সর্বোচ্চ এক দিন। হোস্টিং কোম্পানি নিজেদের মতো করে সংযোগের লগ রাখতে পারে। সার্ভারগুলো আছে এখানে: {country}।',
  'Your name, pictures, bio and area.': 'আপনার নাম, ছবি, পরিচয় ও এলাকা।',
  'Your public posts, threads and comments, from every page of the app.':
    'আপনার প্রকাশ্য পোস্ট, আলোচনা ও মন্তব্য, অ্যাপের প্রতিটি পাতা থেকে।',
  'Your rights': 'আপনার অধিকার',
  '[We remove what we can from our own server and from view in the app, and report it to the authorities as the law requires.]':
    '[আমরা যা পারি তা আমাদের নিজেদের সার্ভার থেকে এবং অ্যাপে দেখা যাওয়া থেকে সরিয়ে দিই, এবং আইন অনুযায়ী কর্তৃপক্ষকে জানাই।]',
  '{done} of {total}': '{total}-এর মধ্যে {done}',
  '{n} couldn’t be taken down: the places they are in aren’t answering now. Once your account is closed, nobody can take them down.':
    '{n}টি সরানো যায়নি: এগুলো যেসব জায়গায় আছে সেগুলো এখন সাড়া দিচ্ছে না। আপনার অ্যাকাউন্ট একবার বন্ধ হয়ে গেলে কেউ এগুলো সরাতে পারবে না।',
  'Choose Child abuse as the reason. Moderators are then told straight away, except about private chats, which they can’t see.':
    'কারণ হিসেবে ‘শিশু নির্যাতন’ বেছে নিন। তাহলে মডারেটররা সঙ্গে সঙ্গে জানতে পারেন, তবে ব্যক্তিগত চ্যাটের ক্ষেত্রে নয়, কারণ তাঁরা সেগুলো দেখতে পান না।',
};
