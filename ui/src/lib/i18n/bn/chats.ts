import type { Entry } from '../languages.ts';

/** Reading a chat back to its start, and saved copies of it (ADR 0169, 0171). */
export const chats: Record<string, Entry> = {
  'Older messages': 'পুরোনো বার্তা',
  'Loading older messages…': 'পুরোনো বার্তা লোড হচ্ছে…',
  "Older messages didn't load.": 'পুরোনো বার্তা লোড হয়নি।',
  'This is the start of the chat.': 'চ্যাট এখান থেকেই শুরু।',
  '{n} older messages are on devices that are offline now.': {
    one: '{n}টি পুরোনো বার্তা এমন ডিভাইসে আছে যা এখন অফলাইনে।',
    other: '{n}টি পুরোনো বার্তা এমন ডিভাইসে আছে যেগুলো এখন অফলাইনে।',
  },
  '{n} messages aren’t in it, because nobody who has them is online. Try again later.': {
    one: '{n}টি বার্তা এতে নেই, কারণ যাঁদের কাছে এটি আছে তাঁদের কেউ অনলাইনে নেই। পরে আবার চেষ্টা করুন।',
    other:
      '{n}টি বার্তা এতে নেই, কারণ যাঁদের কাছে এগুলো আছে তাঁদের কেউ অনলাইনে নেই। পরে আবার চেষ্টা করুন।',
  },
  'New posts': 'নতুন পোস্ট',
  'A new version is ready': 'নতুন সংস্করণ এসেছে',
  'Your phone downloads it and asks you to confirm.':
    'আপনার ফোন এটি ডাউনলোড করে ইনস্টল করার অনুমতি চাইবে।',
  'The app restarts to finish.': 'শেষ হলে অ্যাপটি আবার চালু হবে।',
  'Update [app]': 'আপডেট করুন',
  'Not now': 'এখন নয়',
};
