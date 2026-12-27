import type { Entry } from '../languages.ts';

/** The words of what the owner agreed to on 26 Dec 2026 (#636): borrowing, requests, follows. */
export const agreed: Record<string, Entry> = {
  'Ask to borrow': 'ধার চান',
  'Ask to borrow {n} items': '{n}টি জিনিস ধার চান',
  'Both sides said yes': 'দুই পক্ষই হ্যাঁ বলেছে',
  'Both sides vote on it': 'দুই পক্ষই এতে ভোট দেয়',
  'Look for what the network already has first. What you ask to borrow is voted on in Take part.':
    'আগে দেখুন নেটওয়ার্কে কী আছে। আপনি যা ধার চান তার ভোট হয় “অংশ নিন”-এ।',
  'Nothing here can be borrowed yet.': 'এখানে এখনও ধার নেওয়ার মতো কিছু নেই।',
  "Only the person asking adds a request's activity.":
    'অনুরোধের কার্যক্রম শুধু যিনি চাইছেন তিনিই যোগ করেন।',
  "Requests don't take proposals.": 'অনুরোধে প্রস্তাব দেওয়া যায় না।',
  'Someone else has asked for this for overlapping dates. Both go to a vote; the first to pass gets it.':
    'অন্য কেউ একই সময়ের জন্য এটি চেয়েছেন। দুটিতেই ভোট হবে; যেটি আগে পাস হবে সেটিই পাবে।',
  'When you ask to borrow again, the others see this as a flag; nothing is blocked.':
    'আপনি আবার ধার চাইলে অন্যরা এটি চিহ্ন হিসেবে দেখবেন; কিছুই আটকানো হয় না।',
  'You borrow it in your name and answer for it until it’s back. The lending group sees only “A private event”.':
    'আপনি নিজের নামে এটি ধার নেন এবং ফেরত না আসা পর্যন্ত এর দায়িত্ব আপনার। ধার দেওয়া গ্রুপ শুধু “একটি ব্যক্তিগত অনুষ্ঠান” দেখে।',
  'You can answer in Notifications or on your profile.':
    'আপনি নোটিফিকেশনে বা আপনার প্রোফাইলে উত্তর দিতে পারেন।',
  '{n} people want to follow you.': {
    one: '{n} জন আপনাকে অনুসরণ করতে চান।',
    other: '{n} জন আপনাকে অনুসরণ করতে চান।',
  },
  'Your profile': 'আপনার প্রোফাইল',
};
