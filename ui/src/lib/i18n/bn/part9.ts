import type { Entry } from '../languages.ts';

export const part9: Record<string, Entry> = {
  'Seated straight away': 'সঙ্গে সঙ্গেই আসন পান',
  'Seated at the next count': 'পরের গণনায় আসন পাবেন',
  '{yes} of {n} yes': '{n}টির মধ্যে {yes}টি হ্যাঁ',
  'needs {n} more votes': { one: 'আরও {n}টি ভোট দরকার', other: 'আরও {n}টি ভোট দরকার' },
  'Members asked for a bot review of your account':
    'সদস্যরা আপনার অ্যাকাউন্টের বট পর্যালোচনা চেয়েছেন',
  'People are voting on whether this account belongs to a real person. You can keep posting while the review is open.':
    'এই অ্যাকাউন্ট একজন আসল মানুষের কি না, তা নিয়ে ভোট চলছে। পর্যালোচনা চলাকালে আপনি পোস্ট করতে পারবেন।',
  'A review found this account is a bot': 'পর্যালোচনায় এই অ্যাকাউন্ট বট বলে জানা গেছে',
  'The account is now read-only. You can ask for one re-review from {from}.':
    'অ্যাকাউন্টটি এখন শুধু পড়তে পারে। {from} থেকে আপনি একবার পুনরায় পর্যালোচনা চাইতে পারেন।',
  'The bot review cleared your account': 'বট পর্যালোচনায় আপনার অ্যাকাউন্ট বট নয় বলে জানা গেছে',
  'Members agreed this account belongs to a real person.':
    'সদস্যরা একমত হয়েছেন যে এই অ্যাকাউন্ট একজন আসল মানুষের।',
  'Is {name} a real person?': '{name} কি আসল মানুষ?',
  '{name} is in a bot review, and you share a space with them. If you know them, vote Real person or Bot on their profile.':
    '{name}-এর বট পর্যালোচনা চলছে, আর আপনারা একই স্পেসে আছেন। তাঁকে চিনলে তাঁর প্রোফাইলে “আসল মানুষ” বা “বট” ভোট দিন।',
  'A bot review of {name} is open': '{name}-এর বট পর্যালোচনা শুরু হয়েছে',
  'Three full members marked {name}, so anyone can now vote Real person or Bot on their profile for up to 7 days.':
    'তিনজন পূর্ণ সদস্য {name}-কে চিহ্নিত করেছেন, তাই এখন সর্বোচ্চ 7 দিন পর্যন্ত যে কেউ তাঁর প্রোফাইলে “আসল মানুষ” বা “বট” ভোট দিতে পারেন।',
  'The review found {name} is a bot': 'পর্যালোচনায় {name} বট বলে জানা গেছে',
  '{name} is now read-only, and their votes no longer count.':
    '{name} এখন শুধু পড়তে পারেন, আর তাঁর ভোট আর গণনা হয় না।',
  'The review cleared {name}': 'পর্যালোচনায় {name} বট নন বলে জানা গেছে',
  'Members agreed {name} is a real person. Bot marks on them were cleared.':
    'সদস্যরা একমত হয়েছেন যে {name} আসল মানুষ। তাঁর ওপর দেওয়া বট চিহ্নগুলো মুছে ফেলা হয়েছে।',
  'Connecting…': 'সংযোগ হচ্ছে…',
  'Ringing…': 'রিং হচ্ছে…',
  'Incoming voice call': 'ভয়েস কল আসছে',
  'Not available right now': 'এখন পাওয়া যাচ্ছে না',
  'On another call': 'অন্য কলে আছেন',
  'Call ended': 'কল শেষ হয়েছে',
  'This update was posted.': 'এই আপডেটটি পোস্ট হয়েছে।',
  'This member was removed.': 'এই সদস্যকে সরানো হয়েছে।',
  'The request settings changed.': 'অনুরোধের সেটিংস বদলেছে।',
  'This change was applied.': 'এই পরিবর্তন কার্যকর হয়েছে।',
  'This moved from {from} to {to}.': 'এটি {from} থেকে {to} ধাপে গেছে।',
  'This moved back from {from} to {to}.': 'এটি {from} থেকে আবার {to} ধাপে ফিরেছে।',
  'This closed and its work continued as a new proposal.':
    'এটি বন্ধ হয়েছে এবং এর কাজ একটি নতুন প্রস্তাব হিসেবে এগিয়েছে।',
  'The proposed changes were made.': 'প্রস্তাবিত পরিবর্তনগুলো করা হয়েছে।',
  "This stayed in {from}; the move to {to} didn't pass.":
    'এটি {from} ধাপেই রয়েছে; {to} ধাপে যাওয়া পাস হয়নি।',
  "This stayed in {from}; going back didn't pass.":
    'এটি {from} ধাপেই রয়েছে; ফিরে যাওয়া পাস হয়নি।',
  "This didn't pass, so nothing changed.": 'এটি পাস হয়নি, তাই কিছু বদলায়নি।',
  "Nothing changed: only votes from Full members count, and there weren't enough of them.":
    'কিছু বদলায়নি: শুধু পূর্ণ সদস্যদের ভোট গণনা হয়, আর তাঁদের যথেষ্ট ভোট ছিল না।',
  'Current location': 'বর্তমান অবস্থান',
  "Your browser is blocking location for this site. Allow it in the browser's site settings, or search for a place.":
    'আপনার ব্রাউজার এই সাইটের জন্য অবস্থান আটকে রেখেছে। ব্রাউজারের সাইট সেটিংসে অনুমতি দিন, অথবা জায়গা খুঁজুন।',
  'Finding your location took too long. Try again, or search for a place.':
    'আপনার অবস্থান খুঁজতে বেশি সময় লেগেছে। আবার চেষ্টা করুন, অথবা জায়গা খুঁজুন।',
  "This browser can't share your location. Search for a place instead.":
    'এই ব্রাউজার আপনার অবস্থান জানাতে পারে না। তার বদলে জায়গা খুঁজুন।',
  'Location is turned off on this device. Turn it on in settings, or search for a place.':
    'এই ডিভাইসে অবস্থান বন্ধ আছে। সেটিংসে চালু করুন, অথবা জায়গা খুঁজুন।',
  "We couldn't find your location. Search for a place instead.":
    'আপনার অবস্থান পাওয়া যায়নি। তার বদলে জায়গা খুঁজুন।',
  'Your map app': 'আপনার মানচিত্র অ্যাপ',
  'First come, first served': 'আগে এলে আগে পাবেন',
  'Each hand-out serves an item’s list in the order people joined it.':
    'প্রতিটি বিলিতে তালিকার লোকজন যে ক্রমে যোগ দিয়েছেন, সেই ক্রমে জিনিস পান।',
  Lottery: 'লটারি',
  'When a hand-out starts, a draw anyone can check picks who gets what’s in stock. Later arrivals get any left over.':
    'বিলি শুরু হলে একটি লটারি ঠিক করে মজুত জিনিস কে কী পাবেন; লটারিটি যে কেউ যাচাই করতে পারেন। পরে যাঁরা আসেন তাঁরা বাকি যা থাকে তা পান।',
  'Equal shares': 'সমান ভাগ',
  'Everyone on an item’s list when a hand-out starts splits it. Later arrivals get any left over.':
    'বিলি শুরুর সময় একটি জিনিসের তালিকায় থাকা সবাই তা ভাগ করে নেন। পরে যাঁরা আসেন তাঁরা বাকি যা থাকে তা পান।',
  'Open commons': 'উন্মুক্ত যৌথ সম্পদ',
  'No list: take what you need, on trust. A pantry, a library, a seed bank.':
    'কোনো তালিকা নেই: বিশ্বাসের ভিত্তিতে যা দরকার নিন। যেমন খাবারের ভাঁড়ার, লাইব্রেরি বা বীজ ব্যাংক।',
  'Deliver to other projects': 'অন্য প্রকল্পে পৌঁছে দেওয়া',
  'Each batch names a project it goes to, such as a warehouse, which shares it by its own methods.':
    'প্রতিটি চালানে লেখা থাকে এটি কোন প্রকল্পে যাবে, যেমন একটি গুদাম, যেটি নিজের উপায়ে তা ভাগ করে।',
  'How can it be shared?': 'এটি কীভাবে ভাগ করা যায়?',
  'Tick all that apply. No amounts here: during Activity, whoever makes something adds it from the + menu, picks one of these, and members confirm it.':
    'যেগুলো প্রযোজ্য সবগুলোতে টিক দিন। এখানে পরিমাণ লাগবে না: কার্যক্রম ধাপে যিনি কিছু তৈরি করেন তিনি + মেনু থেকে তা যোগ করেন, এগুলোর একটি বেছে নেন, আর সদস্যরা তা নিশ্চিত করেন।',
  'No methods': 'কোনো উপায় নেই',
  'about {n}': 'প্রায় {n}',
  Basics: 'মূল তথ্য',
  'What is happening?': 'কী হচ্ছে?',
  'Who is it for?': 'এটি কাদের জন্য?',
  Tags: 'ট্যাগ',
  'Where should people find it?': 'লোকজন এটি কোথায় খুঁজে পাবেন?',
  'Where does it happen?': 'এটি কোথায় হবে?',
  Overview: 'সারসংক্ষেপ',
  'Check and publish': 'দেখে নিয়ে প্রকাশ করুন',
  'Who can find it?': 'কারা এটি খুঁজে পাবেন?',
  'Who is invited?': 'কারা আমন্ত্রিত?',
  'Who runs it?': 'কারা এটি চালান?',
  'When is it, and what happens?': 'এটি কখন, আর কী হবে?',
  'Add a plan title.': 'পরিকল্পনার শিরোনাম যোগ করুন।',
  'Add a plan description.': 'পরিকল্পনার বিবরণ যোগ করুন।',
  'Add a location for the event plan.': 'অনুষ্ঠানের পরিকল্পনার জন্য জায়গা যোগ করুন।',
  'Choose the event date.': 'অনুষ্ঠানের তারিখ বাছুন।',
  'Choose both the start date and end date.': 'শুরু ও শেষ দুটি তারিখই বাছুন।',
  'Choose a start time.': 'শুরুর সময় বাছুন।',
  'Choose a finish time.': 'শেষের সময় বাছুন।',
  'Event plans cannot start in the past.': 'অনুষ্ঠানের পরিকল্পনা অতীতে শুরু হতে পারে না।',
  'Finish must be after the event start.': 'শেষের সময় অনুষ্ঠান শুরুর পরে হতে হবে।',
  'Finish every stage you start.': 'যে পর্বগুলো শুরু করেছেন সেগুলো সম্পূর্ণ করুন।',
  'Add at least one stage with both a title and details.':
    'শিরোনাম ও বিবরণসহ অন্তত একটি পর্ব যোগ করুন।',
  'Choose a date.': 'একটি তারিখ বাছুন।',
  'Choose a start and end date.': 'শুরু ও শেষের তারিখ বাছুন।',
  'Choose a start and finish time.': 'শুরু ও শেষের সময় বাছুন।',
  'The finish must be after the start.': 'শেষ অবশ্যই শুরুর পরে হতে হবে।',
  Projects: 'প্রকল্প',
  Events: 'অনুষ্ঠান',
  Meetups: 'মিটআপ',
  Threads: 'আলোচনা',
  Posts: 'পোস্ট',
  Trending: 'জনপ্রিয়',
  'Most recent': 'সাম্প্রতিক',
  'All time': 'সব সময়ের',
  'Spotted a bug or have an idea? Add it here for everyone to vote on.':
    'কোনো ত্রুটি চোখে পড়েছে বা কোনো ভাবনা আছে? এখানে যোগ করুন, সবাই ভোট দিতে পারবেন।',
  'No bugs reported yet': 'এখনো কোনো ত্রুটি জানানো হয়নি',
  'No suggestions yet': 'এখনো কোনো পরামর্শ নেই',
  'No feedback yet': 'এখনো কোনো মতামত নেই',
  'If this passes, this update is posted.': 'এটি পাস হলে এই আপডেট পোস্ট হবে।',
  'If this passes, this member is removed.': 'এটি পাস হলে এই সদস্যকে সরানো হবে।',
  'If this passes, the request settings change.': 'এটি পাস হলে অনুরোধের সেটিংস বদলাবে।',
  'If this passes, this change is applied.': 'এটি পাস হলে এই পরিবর্তন কার্যকর হবে।',
  'If this passes, this moves from {from} to {to}.': 'এটি পাস হলে এটি {from} থেকে {to} ধাপে যাবে।',
  'If this passes, this closes and its work continues as a new proposal.':
    'এটি পাস হলে এটি বন্ধ হবে এবং এর কাজ একটি নতুন প্রস্তাব হিসেবে চলবে।',
  'If this passes, the pinned items change.': 'এটি পাস হলে পিন করা জিনিসগুলো বদলাবে।',
  title: 'শিরোনাম',
  description: 'বিবরণ',
  location: 'জায়গা',
  details: 'তথ্য',
  'If this passes, the {list} changes. Everything else stays as it is.':
    'এটি পাস হলে {list} বদলাবে। বাকি সব যেমন আছে তেমনই থাকবে।',
  'If this passes, the {list} change. Everything else stays as it is.':
    'এটি পাস হলে {list} বদলাবে। বাকি সব যেমন আছে তেমনই থাকবে।',
  'Request approved by both': 'দুই পক্ষই অনুরোধ অনুমোদন করেছে',
  'Both sides vote on the request': 'দুই পক্ষই অনুরোধে ভোট দেয়',
  Sent: 'পাঠানো হয়েছে',
  'A member of the group that keeps it signs, with a photo':
    'যে গ্রুপ এটি রাখে তার একজন সদস্য ছবিসহ সই করেন',
  Received: 'পাওয়া গেছে',
  'A member of the borrowing side signs, with a photo':
    'যে পক্ষ ধার নিচ্ছে তার একজন সদস্য ছবিসহ সই করেন',
  'Back with its group': 'নিজের গ্রুপে ফিরেছে',
  'Only the group that keeps it signs a return': 'ফেরতের সময় শুধু যে গ্রুপ এটি রাখে তারাই সই করে',
  "Use 2–32 characters: letters in any alphabet, numbers, single spaces, and - _ ' . between words. Start and end with a letter or number.":
    "2–32টি অক্ষর ব্যবহার করুন: যে কোনো বর্ণমালার অক্ষর, সংখ্যা, একটি করে ফাঁকা জায়গা, আর শব্দের মাঝে - _ ' .। শুরু ও শেষ হতে হবে অক্ষর বা সংখ্যা দিয়ে।",
  'Username is required': 'ইউজারনেম আবশ্যক',
  'Username must be {min}–{max} characters': 'ইউজারনেম {min}–{max} অক্ষরের হতে হবে',
  'Your request': 'আপনার অনুরোধ',
  'Time TBD': 'সময় পরে ঠিক হবে',
  'Update decision': 'আপডেট নিয়ে সিদ্ধান্ত',
  'Edit decision': 'সম্পাদনা নিয়ে সিদ্ধান্ত',
  'Return to {phase}': '{phase} ধাপে ফেরা',
  'Convert to a new proposal': 'নতুন প্রস্তাবে রূপান্তর',
  'Close project': 'প্রকল্প বন্ধ করা',
  '{percent}% approval needed': '{percent}% অনুমোদন দরকার',
  'Enough yes votes so far': 'এখন পর্যন্ত যথেষ্ট হ্যাঁ ভোট আছে',
  'Needs {n} more yes': 'আরও {n}টি হ্যাঁ দরকার',
};
