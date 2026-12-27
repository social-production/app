import type { Entry } from '../languages.ts';

/** Deleting a private chat for yourself (ADR 0197). */
export const deleteChat: Record<string, Entry> = {
  'Chat deleted': 'চ্যাট মুছে গেছে',
  'A request in this chat still waits for an answer. Settle or cancel it first.':
    'এই চ্যাটের একটি অনুরোধ এখনও উত্তরের অপেক্ষায় আছে। আগে সেটি মেটান বা বাতিল করুন।',
  'Also delete its messages': 'এর বার্তাগুলোও মুছুন',
  'Checking…': 'দেখা হচ্ছে…',
  'Could not delete the chat.': 'চ্যাটটি মোছা যায়নি।',
  'Delete anyway': 'তবুও মুছুন',
  'Delete this chat?': 'এই চ্যাটটি মুছবেন?',
  'From all your devices': 'আপনার সব ডিভাইস থেকে',
  'From all your devices. You can’t come back to this group afterwards.':
    'আপনার সব ডিভাইস থেকে। এরপর আপনি এই গ্রুপে আর ফিরতে পারবেন না।',
  'Its messages and photos go from all your devices, and you can’t bring them back. A device that is off deletes them when you next open the app there.':
    'এর বার্তা ও ছবি আপনার সব ডিভাইস থেকে মুছে যাবে, আর ফেরানো যাবে না। বন্ধ থাকা ডিভাইসে পরের বার অ্যাপ খুললে সেগুলো মুছবে।',
  'The rest goes from all your devices, and you can’t bring it back.':
    'বাকি সব আপনার সব ডিভাইস থেকে মুছে যাবে, আর ফেরানো যাবে না।',
  'Until someone writes': 'কেউ না লেখা পর্যন্ত',
  'You deleted the earlier messages. {name} still has them.':
    'আপনি আগের বার্তাগুলো মুছেছেন। {name}-এর কাছে সেগুলো এখনও আছে।',
  'You deleted this chat.': 'আপনি এই চ্যাটটি মুছেছেন।',
  "You'll stop getting its messages. Everyone else keeps theirs.":
    'আপনি এর বার্তা আর পাবেন না। অন্যদের কাছে তাদেরগুলো থাকবে।',
  "You'll stop getting its messages. You started it, so the longest-standing member takes over managing it.":
    'আপনি এর বার্তা আর পাবেন না। আপনি এটি শুরু করেছিলেন, তাই সবচেয়ে পুরোনো সদস্য এটি পরিচালনা করবেন।',
  '{name} deleted the messages above. You still have them.':
    '{name} উপরের বার্তাগুলো মুছেছেন। আপনার কাছে সেগুলো এখনও আছে।',
  '{name} keeps their copy. Files you saved stay too.':
    '{name}-এর কাছে নিজের কপি থাকবে। আপনার সংরক্ষিত ফাইলও থাকবে।',
  '{n} messages may not have reached {name} yet. If you delete now, they may never arrive.': {
    one: '{n}টি বার্তা হয়তো এখনও {name}-এর কাছে পৌঁছায়নি। এখন মুছলে হয়তো কখনও পৌঁছাবে না।',
    other: '{n}টি বার্তা হয়তো এখনও {name}-এর কাছে পৌঁছায়নি। এখন মুছলে হয়তো কখনও পৌঁছাবে না।',
  },
};
