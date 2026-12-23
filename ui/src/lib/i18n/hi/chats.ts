import type { Entry } from '../languages.ts';

/** Reading a chat back to its start, and saved copies of it (ADR 0169, 0171). */
export const chats: Record<string, Entry> = {
  'Older messages': 'पुराने संदेश',
  'Loading older messages…': 'पुराने संदेश लोड हो रहे हैं…',
  "Older messages didn't load.": 'पुराने संदेश लोड नहीं हुए।',
  'This is the start of the chat.': 'चैट यहीं से शुरू होती है।',
  '{n} older messages are on devices that are offline now.': {
    one: '{n} पुराना संदेश ऐसे डिवाइस पर है जो अभी ऑफ़लाइन है।',
    other: '{n} पुराने संदेश ऐसे डिवाइसों पर हैं जो अभी ऑफ़लाइन हैं।',
  },
  '{n} messages aren’t in it, because nobody who has them is online. Try again later.': {
    one: '{n} संदेश इसमें नहीं है, क्योंकि जिनके पास वह है, उनमें से कोई ऑनलाइन नहीं है। बाद में फिर कोशिश करें।',
    other:
      '{n} संदेश इसमें नहीं हैं, क्योंकि जिनके पास वे हैं, उनमें से कोई ऑनलाइन नहीं है। बाद में फिर कोशिश करें।',
  },
  'New posts': 'नई पोस्ट',
};
