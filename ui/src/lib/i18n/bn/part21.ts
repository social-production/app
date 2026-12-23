import type { Entry } from '../languages.ts';

export const part21: Record<string, Entry> = {
  'Nobody is waiting: everyone invited has joined.':
    'কেউ অপেক্ষায় নেই: আমন্ত্রিত সবাই যোগ দিয়েছেন।',
  Organisers: 'আয়োজক',
  'Nobody else has joined yet.': 'এখনো আর কেউ যোগ দেননি।',
  Code: 'কোড',
  'Software governance': 'সফটওয়্যার পরিচালনা',
  'Pull request tools appear here once a leading software plan is approved for this project.':
    'এই প্রকল্পের জন্য এগিয়ে থাকা একটি সফটওয়্যার পরিকল্পনা অনুমোদিত হলে পুল রিকোয়েস্টের টুলগুলো এখানে দেখাবে।',
  'No activities scheduled yet.': 'এখনো কোনো কার্যক্রম নির্ধারিত হয়নি।',
  'No session yet. Tap a marked day to add the next one.':
    'এখনো কোনো সেশন নেই। পরেরটি যোগ করতে চিহ্নিত একটি দিনে ট্যাপ করুন।',
  'No activity scheduled yet. Tap a marked plan day to add the first activity.':
    'এখনো কোনো কার্যক্রম নির্ধারিত হয়নি। প্রথমটি যোগ করতে পরিকল্পনার চিহ্নিত একটি দিনে ট্যাপ করুন।',
  Closed: 'বন্ধ',
  'This event has finished': 'এই অনুষ্ঠান শেষ হয়েছে',
  'This project has finished': 'এই প্রকল্প শেষ হয়েছে',
  'passed {yes} to {no}': '{yes}–{no} ভোটে পাস',
  'people took part': 'জন অংশ নিয়েছেন',
  decisions: 'সিদ্ধান্ত',
  updates: 'আপডেট',
  'Where the work continues': 'কাজ যেখানে এগোচ্ছে',
  'Its new proposal': 'এর নতুন প্রস্তাব',
  Converted: 'রূপান্তরিত',
  'Start the new proposal': 'নতুন প্রস্তাব শুরু করুন',
  'Past activity': 'আগের কার্যক্রম',
  'Its activities and roles': 'এর কার্যক্রম ও ভূমিকা',
  '{n} votes in History': { one: 'ইতিহাসে {n}টি ভোট', other: 'ইতিহাসে {n}টি ভোট' },
  'Join {name} first?': 'আগে {name}-এ যোগ দেবেন?',
  'this project': 'এই প্রকল্প',
  'Only members take roles. You can leave any time.':
    'শুধু সদস্যরাই ভূমিকা নেন। আপনি যে কোনো সময় ছেড়ে যেতে পারেন।',
  'Join and take the role': 'যোগ দিয়ে ভূমিকা নিন',
  'Past sessions': 'আগের সেশন',
  'Organizers decide; members are notified.': 'আয়োজকরা সিদ্ধান্ত নেন; সদস্যদের জানানো হয়।',
  'Members vote. Proposing counts as your Yes.':
    'সদস্যরা ভোট দেন। প্রস্তাব দেওয়া আপনার হ্যাঁ হিসেবে গণ্য হয়।',
  'A phase vote is already open. Vote on it in Pending votes first.':
    'ধাপ নিয়ে একটি ভোট আগে থেকেই চলছে। আগে “চলমান ভোট” থেকে সেটিতে ভোট দিন।',
  'Unlocks after this project gets a Support signal.':
    'এই প্রকল্প একটি সমর্থনের সাড়া পেলে এটি খুলবে।',
  'Close event': 'অনুষ্ঠান বন্ধ করুন',
  'Ends the event and keeps its record.': 'অনুষ্ঠান শেষ করে এবং এর নথি রেখে দেয়।',
  'Ends the work here. Members vote on it.': 'এখানকার কাজ শেষ করে। সদস্যরা এতে ভোট দেন।',
  'Members vote to move on. Proposing counts as your Yes.':
    'সামনে এগোতে সদস্যরা ভোট দেন। প্রস্তাব দেওয়া আপনার হ্যাঁ হিসেবে গণ্য হয়।',
  'Closes this and continues its work as a new proposal with the same title, place and tags. Members vote on it.':
    'এটি বন্ধ করে এবং একই শিরোনাম, জায়গা ও ট্যাগসহ নতুন প্রস্তাব হিসেবে কাজ চালিয়ে যায়। সদস্যরা এতে ভোট দেন।',
  'Go back and rework the plan.': 'ফিরে গিয়ে পরিকল্পনা নতুন করে সাজান।',
  'Members vote to go back and rework the plans.':
    'ফিরে গিয়ে পরিকল্পনাগুলো নতুন করে সাজাতে সদস্যরা ভোট দেন।',
  'Replace repository': 'রিপোজিটরি বদলান',
  'Members vote to move the project to a different repository.':
    'প্রকল্পটি অন্য রিপোজিটরিতে সরাতে সদস্যরা ভোট দেন।',
  'Grant or revoke merge capability': 'মার্জের ক্ষমতা দিন বা প্রত্যাহার করুন',
  'Members vote on who can merge approved pull requests.':
    'অনুমোদিত পুল রিকোয়েস্ট কে মার্জ করতে পারবেন তা নিয়ে সদস্যরা ভোট দেন।',
  'Advance unlocks after this project gets a Support signal.':
    'এই প্রকল্প একটি সমর্থনের সাড়া পেলে এগোনোর সুযোগ খুলবে।',
  'Add a plan': 'পরিকল্পনা যোগ করুন',
  'What kind of thing should this become?': 'এটি কী ধরনের জিনিস হওয়া উচিত?',
  'Plan kind': 'পরিকল্পনার ধরন',
  'No plans yet': 'এখনো কোনো পরিকল্পনা নেই',
  'Add a plan when you are ready to propose how this should work.':
    'এটি কীভাবে চলা উচিত তা প্রস্তাব করতে তৈরি হলে একটি পরিকল্পনা যোগ করুন।',
  'Add plan': 'পরিকল্পনা যোগ করুন',
  'No values yet': 'এখনো কোনো মূল্যবোধ নেই',
  'Add the first value this phase should be judged against.':
    'এই ধাপকে যার নিরিখে বিচার করা হবে তেমন প্রথম মূল্যবোধ যোগ করুন।',
  'Add value proposal': 'মূল্যবোধের প্রস্তাব যোগ করুন',
  'Service lead': 'সেবার প্রধান',
  Production: 'উৎপাদন',
  Operations: 'পরিচালনা',
  Distribution: 'বিতরণ',
  'Something that was made, ready to share. Members confirm it.':
    'তৈরি হয়ে গেছে, ভাগ করার জন্য প্রস্তুত এমন কিছু। সদস্যরা তা নিশ্চিত করেন।',
  'Propose a change to the code for members to vote on.':
    'কোডে একটি পরিবর্তনের প্রস্তাব দিন, সদস্যরা তাতে ভোট দেবেন।',
  'The card could not be drawn.': 'কার্ডটি আঁকা যায়নি।',
  'The card could not be saved. Try again.': 'কার্ডটি সেভ করা যায়নি। আবার চেষ্টা করুন।',
  'Download a QR card': 'একটি QR কার্ড ডাউনলোড করুন',
  '{format} for {title}': '{title}-এর জন্য {format}',
  'Drawing the card…': 'কার্ড আঁকা হচ্ছে…',
  Format: 'ফরম্যাট',
  Shape: 'আকৃতি',
  Round: 'গোল',
  Square: 'বর্গাকার',
  Background: 'পটভূমি',
  White: 'সাদা',
  'Download as SVG instead': 'এর বদলে SVG হিসেবে ডাউনলোড করুন',
  'Download {file}': '{file} ডাউনলোড করুন',
  'Scan to see it and join': 'দেখতে ও যোগ দিতে স্ক্যান করুন',
  'Support it, ask questions and help plan it. Free, and run by its members.':
    'সমর্থন করুন, প্রশ্ন করুন, পরিকল্পনায় সাহায্য করুন। বিনামূল্যে, আর এর সদস্যরাই এটি চালান।',
  'Scan to join': 'যোগ দিতে স্ক্যান করুন',
  'Square post': 'বর্গাকার পোস্ট',
  'PNG · 1080 × 1080': 'PNG · 1080 × 1080',
  Story: 'স্টোরি',
  'PNG · 1080 × 1920': 'PNG · 1080 × 1920',
  Sticker: 'স্টিকার',
  'PDF · round or square': 'PDF · গোল বা বর্গাকার',
  'A6 flyer': 'A6 প্রচারপত্র',
  'PDF · four on A4': 'PDF · এক A4-এ চারটি',
  'QR code only': 'শুধু QR কোড',
  'PNG · or SVG': 'PNG · বা SVG',
  'QR with title': 'শিরোনামসহ QR',
  'PNG · for slides, menus': 'PNG · স্লাইড ও মেনুর জন্য',
  'Could not make the image.': 'ছবিটি তৈরি করা যায়নি।',
  'Turn requests on or off, and change how people ask for this service.':
    'অনুরোধ চালু বা বন্ধ করুন, আর লোকজন কীভাবে এই সেবা চাইবেন তা বদলান।',
  'Ask the members for something; whoever plans it starts a chat with you.':
    'সদস্যদের কাছে কিছু চান; যিনি এর পরিকল্পনা করবেন তিনি আপনার সঙ্গে চ্যাট শুরু করবেন।',
  'Request service': 'সেবার অনুরোধ করুন',
  'Every member of the service sees your request; whoever plans it starts a chat with you.':
    'সেবার প্রত্যেক সদস্য আপনার অনুরোধ দেখেন; যিনি এর পরিকল্পনা করবেন তিনি আপনার সঙ্গে চ্যাট শুরু করবেন।',
  'Start from the selected available time and add the details.':
    'বেছে নেওয়া ফাঁকা সময় থেকে শুরু করুন ও বিস্তারিত যোগ করুন।',
  'Describe what you need so they can review the request and reply.':
    'আপনার কী দরকার তা লিখুন, যাতে তাঁরা অনুরোধটি দেখে উত্তর দিতে পারেন।',
  'Request title': 'অনুরোধের শিরোনাম',
  '+ Add a preferred time (optional)': '+ পছন্দের সময় যোগ করুন (ঐচ্ছিক)',
  'What do you need help with? (required)': 'আপনার কিসে সাহায্য দরকার? (আবশ্যক)',
  'What do you need, and what should they expect? (required)':
    'আপনার কী দরকার, আর তাঁরা কী আশা করবেন? (আবশ্যক)',
  'Not taking requests right now': 'এখন অনুরোধ নেওয়া হচ্ছে না',
  'Members can turn requests on in Request settings.':
    'সদস্যরা অনুরোধের সেটিংস থেকে অনুরোধ চালু করতে পারেন।',
  'No requests yet': 'এখনো কোনো অনুরোধ নেই',
  'You haven’t asked yet': 'আপনি এখনো কিছু চাননি',
  'When someone asks this service for help, it shows here.':
    'কেউ এই সেবার কাছে সাহায্য চাইলে তা এখানে দেখাবে।',
  'Plan request': 'অনুরোধের পরিকল্পনা করুন',
  'Cancel request': 'অনুরোধ বাতিল করুন',
  'Open conversation': 'কথোপকথন খুলুন',
  'Each vote runs on its own and applies automatically once it reaches 66% approval and the required vote count.':
    'প্রতিটি ভোট আলাদাভাবে চলে এবং 66% অনুমোদন ও প্রয়োজনীয় সংখ্যক ভোট পেলে নিজে থেকেই কার্যকর হয়।',
  'These settings apply immediately because the project creator is the only person running this service.':
    'এই সেটিংস সঙ্গে সঙ্গেই কার্যকর হয়, কারণ প্রকল্পের নির্মাতা একাই এই সেবা চালান।',
  'Enable requests': 'অনুরোধ চালু করুন',
  'Request mode': 'অনুরোধের ধরন',
  'Scheduled slots only': 'শুধু নির্ধারিত সময়',
  'Message requests only': 'শুধু লিখিত অনুরোধ',
  'Scheduled slots and message requests': 'নির্ধারিত সময় ও লিখিত অনুরোধ',
  'Allow message requests when no slot is listed': 'তালিকায় ফাঁকা সময় না থাকলেও লিখিত অনুরোধ নিন',
  'Allow off-schedule requests': 'নির্ধারিত সময়ের বাইরের অনুরোধ নিন',
  'Scheduled slots start from listed times. Message requests let people write in without choosing a listed slot.':
    'নির্ধারিত সময় তালিকার সময় থেকে শুরু হয়। লিখিত অনুরোধে তালিকার সময় না বেছেই লোকজন লিখতে পারেন।',
  'Off-schedule requests can ask for a time that is not already listed.':
    'এই অনুরোধে তালিকায় নেই এমন সময়ও চাওয়া যায়।',
  'Choose a different request setup before adding a reason or starting a vote.':
    'কারণ যোগ করা বা ভোট শুরুর আগে অনুরোধের অন্য একটি ব্যবস্থা বাছুন।',
  'Explain why the request flow should change right now.':
    'অনুরোধের ব্যবস্থা এখনই কেন বদলানো উচিত তা লিখুন।',
  'Choose a different request setup to unlock the reason field.':
    'কারণ লেখার ঘরটি খুলতে অনুরোধের অন্য একটি ব্যবস্থা বাছুন।',
  'Start vote': 'ভোট শুরু করুন',
  'Save settings': 'সেটিংস সেভ করুন',
  'Add a title and details before sending the request.':
    'অনুরোধ পাঠানোর আগে শিরোনাম ও বিবরণ যোগ করুন।',
  'Add both a start and a finish time, or neither.':
    'শুরু ও শেষ দুটি সময়ই যোগ করুন, অথবা কোনোটিই নয়।',
  'Copy the value manually from the field below.': 'নিচের ঘর থেকে নিজে কপি করুন।',
  'Invite link': 'আমন্ত্রণ লিংক',
  'Invite link: {name}': 'আমন্ত্রণ লিংক: {name}',
  'Invite link copied.': 'আমন্ত্রণ লিংক কপি হয়েছে।',
  'Invite code': 'আমন্ত্রণ কোড',
  'Invite code: {name}': 'আমন্ত্রণ কোড: {name}',
};
