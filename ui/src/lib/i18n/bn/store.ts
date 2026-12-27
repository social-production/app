import type { Entry } from '../languages.ts';

/** Places looked up only when asked, and what deleting an account leaves (ADR 0185). */
export const store: Record<string, Entry> = {
  'About where you are, for the map’s “Use my location” button. Never used in the background.':
    'আপনি মোটামুটি কোথায় আছেন, মানচিত্রের “আমার অবস্থান নিন” বোতামের জন্য। পেছনে কখনো ব্যবহার হয় না।',
  'Delete your account any time in Settings. Nobody can act as you after that; your public posts stay, under your old name.':
    'সেটিংস থেকে যেকোনো সময় আপনার অ্যাকাউন্ট মুছুন। তারপর কেউ আপনার হয়ে কিছু করতে পারবে না; আপনার প্রকাশ্য পোস্টগুলো পুরোনো নামে থেকে যাবে।',
  'Device location': 'ডিভাইসের অবস্থান',
  'If you also used the website, the seed keeps your private chats and sign-in records from there for {n} days, then deletes them for good.':
    'আপনি যদি ওয়েবসাইটও ব্যবহার করে থাকেন, সিড সেখানকার ব্যক্তিগত চ্যাট ও সাইন-ইনের তথ্য {n} দিন রাখবে, তারপর চিরতরে মুছে ফেলবে।',
  'No places match.': 'কোনো জায়গা মেলেনি।',
  'Old keys that can’t do anything any more: in the app until you uninstall it, and on the seed if you used the website.':
    'পুরোনো চাবি, যেগুলো দিয়ে আর কিছুই করা যায় না: অ্যাপে, যতক্ষণ না আপনি সেটি আনইনস্টল করেন, আর ওয়েবসাইট ব্যবহার করে থাকলে সিডে।',
  'The 30 days are for people who used the website, where the seed holds a copy of their private chats. The phone and desktop apps remove theirs at once. Your other devices sign out when you next open them.':
    '৩০ দিনের কথাটি তাদের জন্য, যারা ওয়েবসাইট ব্যবহার করেছেন; সেখানে সিড তাদের ব্যক্তিগত চ্যাটের একটি কপি রাখে। ফোন ও ডেস্কটপ অ্যাপ নিজেদের কপি সঙ্গে সঙ্গে মুছে ফেলে। আপনার অন্য ডিভাইসগুলো পরের বার খুললে সাইন আউট হয়ে যাবে।',
  'The seed keeps the private chats and sign-in records it holds for you for {n} days, then deletes them for good.':
    'সিড আপনার জন্য যে ব্যক্তিগত চ্যাট ও সাইন-ইনের তথ্য রাখে, সেগুলো {n} দিন রাখবে, তারপর চিরতরে মুছে ফেলবে।',
  'This device removes its copy of your account and your private chats.':
    'এই ডিভাইস আপনার অ্যাকাউন্ট ও ব্যক্তিগত চ্যাটের নিজের কপি মুছে ফেলবে।',
};
