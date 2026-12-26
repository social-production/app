import type { Entry } from '../languages.ts';

/** Places looked up only when asked, and what deleting an account leaves (ADR 0185). */
export const store: Record<string, Entry> = {
  'About where you are, for the map’s “Use my location” button. Never used in the background.':
    'आपकी अनुमानित लोकेशन, मैप के “मेरी लोकेशन इस्तेमाल करें” बटन के लिए। बैकग्राउंड में कभी इस्तेमाल नहीं होती।',
  'Delete your account any time in Settings. Nobody can act as you after that; your public posts stay, under your old name.':
    'सेटिंग्स में कभी भी अपना अकाउंट डिलीट करें। उसके बाद कोई आपकी जगह कुछ नहीं कर सकता; आपके सार्वजनिक पोस्ट आपके पुराने नाम के साथ रहते हैं।',
  'Device location': 'डिवाइस की लोकेशन',
  'If you also used the website, the seed keeps your private chats and sign-in records from there for {n} days, then deletes them for good.':
    'अगर आपने वेबसाइट भी इस्तेमाल की है, तो सीड वहाँ की आपकी निजी चैट और साइन-इन रिकॉर्ड {n} दिन तक रखेगा, फिर हमेशा के लिए डिलीट कर देगा।',
  'No places match.': 'कोई जगह नहीं मिली।',
  'Old keys that can’t do anything any more: in the app until you uninstall it, and on the seed if you used the website.':
    'पुरानी कुंजियाँ, जिनसे अब कुछ नहीं हो सकता: ऐप में, जब तक आप उसे अनइंस्टॉल न करें, और अगर आपने वेबसाइट इस्तेमाल की है तो सीड पर।',
  'The 30 days are for people who used the website, where the seed holds a copy of their private chats. The phone and desktop apps remove theirs at once. Your other devices sign out when you next open them.':
    '30 दिन उन लोगों के लिए हैं जिन्होंने वेबसाइट इस्तेमाल की है, जहाँ सीड उनकी निजी चैट की एक कॉपी रखता है। फ़ोन और डेस्कटॉप ऐप अपनी कॉपी तुरंत हटा देते हैं। आपके दूसरे डिवाइस अगली बार खोलने पर साइन आउट हो जाते हैं।',
  'The seed keeps the private chats and sign-in records it holds for you for {n} days, then deletes them for good.':
    'सीड के पास आपकी जो निजी चैट और साइन-इन रिकॉर्ड रखे हैं, वे {n} दिन तक रहेंगे, फिर हमेशा के लिए डिलीट हो जाएँगे।',
  'This device removes its copy of your account and your private chats.':
    'यह डिवाइस आपके अकाउंट और निजी चैट की अपनी कॉपी हटा देगा।',
};
