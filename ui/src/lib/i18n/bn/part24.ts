import type { Entry } from '../languages.ts';

export const part24: Record<string, Entry> = {
  'Get the categories above on this phone, even when the app is closed.':
    'অ্যাপ বন্ধ থাকলেও এই ফোনে ওপরের বিভাগগুলোর নোটিফিকেশন পান।',
  'Your computer shows the categories above while the app runs in the background.':
    'অ্যাপ পেছনে চালু থাকলে আপনার কম্পিউটার ওপরের বিভাগগুলোর নোটিফিকেশন দেখায়।',
  'This browser can’t get notifications. On an iPhone or iPad, add Social Production to your Home Screen and open it from there.':
    'এই ব্রাউজারে নোটিফিকেশন আসে না। iPhone বা iPad-এ Social Production হোম স্ক্রিনে যোগ করে সেখান থেকে খুলুন।',
  'On this device': 'এই ডিভাইসে',
  'Push notifications': 'পুশ নোটিফিকেশন',
  'Show what it’s about': 'কী নিয়ে তা দেখান',
  'Off: a notification only says something is new, so your lock screen stays private.':
    'বন্ধ: নোটিফিকেশন শুধু জানায় যে নতুন কিছু আছে, তাই আপনার লক স্ক্রিন গোপন থাকে।',
  'Use UnifiedPush': 'UnifiedPush ব্যবহার করুন',
  'Wake this phone through your UnifiedPush app (ntfy, for one) instead of Google’s service.':
    'Google-এর সেবার বদলে আপনার UnifiedPush অ্যাপ (যেমন ntfy) দিয়ে এই ফোন জাগান।',
  'IP location is unavailable. On localhost use search or device location; on a deployed site this uses your public IP.':
    'IP থেকে অবস্থান পাওয়া যাচ্ছে না। localhost-এ খোঁজা বা ডিভাইসের অবস্থান ব্যবহার করুন; চালু সাইটে এটি আপনার প্রকাশ্য IP ব্যবহার করে।',
  Regional: 'আঞ্চলিক',
  'Default location': 'ডিফল্ট অবস্থান',
  'Used for the Region feed and the map.': 'অঞ্চল ফিড ও মানচিত্রের জন্য ব্যবহৃত হয়।',
  'Use {place}': '{place} ব্যবহার করুন',
  'How far the Region feed looks from your place.':
    'অঞ্চল ফিড আপনার জায়গা থেকে কত দূর পর্যন্ত দেখে।',
  'Device location (GPS)': 'ডিভাইসের অবস্থান (GPS)',
  'For the map’s “Use my location” button. Never used in the background.':
    'মানচিত্রের “আমার অবস্থান নিন” বোতামের জন্য। পেছনে কখনো ব্যবহার হয় না।',
  'Network location': 'নেটওয়ার্কের অবস্থান',
  'A one-time set of your default place from your public IP, for when GPS isn’t available or you don’t want it. Coarser than GPS, and it only runs when you press the button.':
    'আপনার প্রকাশ্য IP থেকে একবার আপনার ডিফল্ট জায়গা ঠিক করে, যখন GPS নেই বা আপনি তা চান না। এটি GPS-এর চেয়ে কম নিখুঁত, আর শুধু আপনি বোতাম চাপলেই চলে।',
  'Set from network': 'নেটওয়ার্ক থেকে ঠিক করুন',
  'No default location yet.': 'এখনো কোনো ডিফল্ট অবস্থান নেই।',
  'Your profile, appearance, notifications, devices, privacy and sign-in.':
    'আপনার প্রোফাইল, চেহারা, নোটিফিকেশন, ডিভাইস, গোপনীয়তা ও সাইন ইন।',
  'Display timezone': 'প্রদর্শনের টাইমজোন',
  'Activity, event and request times show in it, and you type them in it.':
    'কার্যক্রম, অনুষ্ঠান ও অনুরোধের সময় এতে দেখানো হয়, আর আপনিও এতেই সময় লেখেন।',
  'Filter timezones': 'টাইমজোন ফিল্টার করুন',
  Timezones: 'টাইমজোন',
  "This device's": 'এই ডিভাইসেরটি',
  'No timezone matches “{query}”.': '“{query}”-এর সঙ্গে কোনো টাইমজোন মেলে না।',
  Scan: 'স্ক্যান',
  'Enter a code': 'কোড লিখুন',
  'My code': 'আমার কোড',
  'Point at the code on the other device': 'অন্য ডিভাইসের কোডটির দিকে ধরুন',
  'It shows on its log-in screen under Link with a signed-in device.':
    'এটি সেই ডিভাইসের লগ ইন পর্দায় “সাইন ইন করা ডিভাইসের সঙ্গে যুক্ত করুন” অংশে দেখায়।',
  'The three words on the other device': 'অন্য ডিভাইসের তিনটি শব্দ',
  'fern otter lamp': 'fern otter lamp',
  'QR code for linking a device': 'ডিভাইস যুক্ত করার QR কোড',
  'Expires in {time} · works once': 'মেয়াদ শেষ হবে {time} পরে · একবারই কাজ করে',
  '{device} is signed in.': '{device} সাইন ইন হয়েছে।',
  'Request sent. Confirm it on that device, under Settings › Devices.':
    'অনুরোধ পাঠানো হয়েছে। সেই ডিভাইসে সেটিংস › ডিভাইস থেকে এটি নিশ্চিত করুন।',
  'Try another code': 'অন্য কোড দিয়ে দেখুন',
  'Checking the code…': 'কোড যাচাই হচ্ছে…',
  'Sign in on {device}?': '{device}-এ সাইন ইন করবেন?',
  'It will use your account. Only confirm a device you are holding or can see.':
    'এটি আপনার অ্যাকাউন্ট ব্যবহার করবে। শুধু আপনার হাতে থাকা বা চোখের সামনে থাকা ডিভাইসই নিশ্চিত করুন।',
  'That is this device’s own code.': 'এটি এই ডিভাইসেরই নিজের কোড।',
  'Pair {name} with your account?': '{name}-কে আপনার অ্যাকাউন্টের সঙ্গে জোড়া দেবেন?',
  'that device': 'ওই ডিভাইস',
  'People will see both devices as you once it is confirmed there.':
    'সেখানে নিশ্চিত করা হলে লোকজন দুটি ডিভাইসকেই আপনি হিসেবে দেখবেন।',
  'The desktop app can’t sign a browser in. On that device, log in with your 24 words.':
    'ডেস্কটপ অ্যাপ কোনো ব্রাউজারকে সাইন ইন করাতে পারে না। ওই ডিভাইসে আপনার 24টি শব্দ দিয়ে লগ ইন করুন।',
  'Link it': 'যুক্ত করুন',
  Pair: 'জোড়া দিন',
  'This code is for a device that is already signed in. Open it there, or sign in here with a code of your own:':
    'এই কোড আগে থেকেই সাইন ইন করা ডিভাইসের জন্য। সেখানে এটি খুলুন, অথবা নিজের একটি কোড দিয়ে এখানে সাইন ইন করুন:',
  'On your phone or computer that is signed in, open Settings › Devices.':
    'আপনার সাইন ইন করা ফোন বা কম্পিউটারে সেটিংস › ডিভাইস খুলুন।',
  'Tap Link a device, then scan this code or type the three words.':
    '“ডিভাইস যুক্ত করুন” ট্যাপ করুন, তারপর এই কোড স্ক্যান করুন বা তিনটি শব্দ লিখুন।',
  'Confirm there, and this device signs in.': 'সেখানে নিশ্চিত করলেই এই ডিভাইস সাইন ইন হবে।',
  'Waiting for your other device…': 'আপনার অন্য ডিভাইসের অপেক্ষা…',
  'That code expired.': 'কোডটির মেয়াদ শেষ।',
  'Show a new code': 'নতুন কোড দেখান',
  'Getting a code…': 'কোড আনা হচ্ছে…',
  'On your main device, open Settings › Devices › Link a device and scan this, or type the words. Then confirm the request here.':
    'আপনার মূল ডিভাইসে সেটিংস › ডিভাইস › ডিভাইস যুক্ত করুন খুলে এটি স্ক্যান করুন, অথবা শব্দগুলো লিখুন। তারপর এখানে অনুরোধটি নিশ্চিত করুন।',
  'Your code could not be drawn.': 'আপনার কোড আঁকা যায়নি।',
  'The image could not be saved. Try again.': 'ছবিটি সেভ করা যায়নি। আবার চেষ্টা করুন।',
  'Link copied.': 'লিংক কপি হয়েছে।',
  "QR code for {name}'s profile": '{name}-এর প্রোফাইলের QR কোড',
  'Drawing your code…': 'আপনার কোড আঁকা হচ্ছে…',
  'Anyone with a phone camera can scan it. Without the app, it opens your profile on the website.':
    'ফোনের ক্যামেরা দিয়ে যে কেউ এটি স্ক্যান করতে পারেন। অ্যাপ না থাকলে ওয়েবসাইটে আপনার প্রোফাইল খুলবে।',
  'Save image': 'ছবি সেভ করুন',
  'QR code': 'QR কোড',
  "Camera access was refused. Allow it in your browser's settings, or read a code from a photo.":
    'ক্যামেরার অনুমতি দেওয়া হয়নি। ব্রাউজারের সেটিংসে অনুমতি দিন, অথবা ছবি থেকে কোড পড়ুন।',
  'No camera here. Read a code from a photo instead.':
    'এখানে ক্যামেরা নেই। তার বদলে ছবি থেকে কোড পড়ুন।',
  "The camera didn't start. Try again, or read a code from a photo.":
    'ক্যামেরা চালু হয়নি। আবার চেষ্টা করুন, অথবা ছবি থেকে কোড পড়ুন।',
  'No QR code was found in that photo.': 'ছবিটিতে কোনো QR কোড পাওয়া যায়নি।',
  Torch: 'টর্চ',
  'Point at a Social Production code': 'Social Production-এর একটি কোডের দিকে ধরুন',
  "A profile, project, event or channel opens when it's read.":
    'কোড পড়া হলে একটি প্রোফাইল, প্রকল্প, অনুষ্ঠান বা চ্যানেল খুলবে।',
  'From photo': 'ছবি থেকে',
  Scanned: 'স্ক্যান হয়েছে',
  'This code links outside Social Production.': 'এই কোডের লিংক Social Production-এর বাইরের।',
  'Open link': 'লিংক খুলুন',
  'Scan another': 'আরেকটি স্ক্যান করুন',
  'This profile could not be found.': 'এই প্রোফাইল পাওয়া যায়নি।',
  '{n} followers': '{n} জন অনুসারী',
  '{n} following': '{n} জনকে অনুসরণ করছেন',
  "That's you": 'এটি আপনিই',
  'Open profile': 'প্রোফাইল খুলুন',
  'Scan to open my profile': 'আমার প্রোফাইল খুলতে স্ক্যান করুন',
  'Close side panels': 'পাশের প্যানেল বন্ধ করুন',
  Dismiss: 'সরিয়ে দিন',
  'Open calendar': 'ক্যালেন্ডার খুলুন',
  'Coming up': 'সামনে যা আছে',
  'My activity': 'আমার কার্যক্রম',
  'Dismiss activity card': 'কার্যক্রমের কার্ড সরিয়ে দিন',
  'No activity yet': 'এখনো কোনো কার্যক্রম নেই',
  'Activities and events you join show up here.':
    'আপনি যেসব কার্যক্রম ও অনুষ্ঠানে যোগ দেন সেগুলো এখানে দেখাবে।',
  'Waiting for your vote': 'আপনার ভোটের অপেক্ষায়',
  'Dismiss vote card': 'ভোটের কার্ড সরিয়ে দিন',
  'No votes waiting': 'কোনো ভোট অপেক্ষায় নেই',
  'Decisions that need your vote show up here. Once you vote, they move to History.':
    'যেসব সিদ্ধান্তে আপনার ভোট দরকার সেগুলো এখানে দেখাবে। ভোট দিলে সেগুলো ইতিহাসে চলে যাবে।',
  'Dismiss request card': 'অনুরোধের কার্ড সরিয়ে দিন',
  'No requests to answer': 'উত্তর দেওয়ার মতো অনুরোধ নেই',
  'Requests in your projects and channels show up here.':
    'আপনার প্রকল্প ও চ্যানেলের অনুরোধ এখানে দেখাবে।',
  'Could not load channels and communities.': 'চ্যানেল ও কমিউনিটি লোড করা যায়নি।',
  'channels or communities': 'চ্যানেল বা কমিউনিটি',
  'Search {things}': '{things} খুঁজুন',
  'Filter channels and communities': 'চ্যানেল ও কমিউনিটি ফিল্টার করুন',
  'No {things} yet.': 'এখনো কোনো {things} নেই।',
  'Most members': 'সবচেয়ে বেশি সদস্য',
  '· Private': '· ব্যক্তিগত',
  'Joined {name}': '{name}-এ যোগ দিয়েছেন',
  'Joining…': 'যোগ দেওয়া হচ্ছে…',
  'Start "{name}" yourself': 'নিজেই “{name}” শুরু করুন',
  'Create a channel or a community': 'চ্যানেল বা কমিউনিটি তৈরি করুন',
  Comment: 'মন্তব্য',
  'Sign in to send it to people here.': 'এখানকার কাউকে পাঠাতে সাইন ইন করুন।',
  'Share to your personal feed': 'আপনার ব্যক্তিগত ফিডে শেয়ার করুন',
  'Start a discussion thread': 'একটি আলোচনা শুরু করুন',
  'Ask for help with roles and schedule': 'ভূমিকা ও সময়সূচিসহ সাহায্য চান',
  'Propose a project, a service or a public event':
    'একটি প্রকল্প, সেবা বা প্রকাশ্য অনুষ্ঠানের প্রস্তাব দিন',
  'Invite people to a gathering': 'লোকজনকে একটি আয়োজনে আমন্ত্রণ জানান',
  'Coordination space around shared activity': 'মিলিত কাজের সমন্বয়ের জায়গা',
  'Topic-based discovery surface': 'বিষয় ধরে খুঁজে দেখার জায়গা',
  'No account with this recovery phrase on this network. Check the words.':
    'এই নেটওয়ার্কে এই পুনরুদ্ধার বাক্যাংশের কোনো অ্যাকাউন্ট নেই। শব্দগুলো দেখুন।',
  'Please sign in again first.': 'আগে আবার সাইন ইন করুন।',
  'No node configured (VITE_SP_GATEWAYS).': 'কোনো নোড ঠিক করা নেই (VITE_SP_GATEWAYS)।',
  'This account has no project cell.': 'এই অ্যাকাউন্টের কোনো প্রকল্প সেল নেই।',
  'This chat needs an invitation. Ask someone in it to invite you.':
    'এই চ্যাটে ঢুকতে আমন্ত্রণ লাগে। এতে আছেন এমন কাউকে আমন্ত্রণ জানাতে বলুন।',
  'this device': 'এই ডিভাইস',
  'Not signed in.': 'সাইন ইন করা নেই।',
  'Not running in the app.': 'অ্যাপের ভেতরে চলছে না।',
  'The app did not open the account.': 'অ্যাপ অ্যাকাউন্টটি খোলেনি।',
  'The server answered {status}.': 'সার্ভার উত্তর দিয়েছে {status}।',
};
