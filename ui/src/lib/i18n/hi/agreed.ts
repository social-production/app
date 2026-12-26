import type { Entry } from '../languages.ts';

/** The words of what the owner agreed to on 26 Dec 2026 (#636): borrowing, requests, follows. */
export const agreed: Record<string, Entry> = {
  'Ask to borrow': 'उधार माँगें',
  'Ask to borrow {n} items': '{n} चीज़ें उधार माँगें',
  'Both sides said yes': 'दोनों पक्षों ने हाँ कहा',
  'Both sides vote on it': 'दोनों पक्ष इस पर वोट देते हैं',
  'Look for what the network already has first. What you ask to borrow is voted on in Take part.':
    'पहले देखें कि नेटवर्क के पास क्या है। आप जो उधार माँगते हैं, उस पर वोट “भाग लें” में होता है।',
  'Nothing here can be borrowed yet.': 'यहाँ अभी उधार लेने के लिए कुछ नहीं है।',
  "Only the person asking adds a request's activity.":
    'अनुरोध की गतिविधि सिर्फ़ माँगने वाला व्यक्ति जोड़ता है।',
  "Requests don't take proposals.": 'अनुरोधों में प्रस्ताव नहीं होते।',
  'Someone else has asked for this for overlapping dates. Both go to a vote; the first to pass gets it.':
    'किसी और ने भी इन्हीं दिनों के लिए यह माँगा है। दोनों पर वोट होगा; जो पहले पास होगा, उसे मिलेगा।',
  'When you ask to borrow again, the others see this as a flag; nothing is blocked.':
    'जब आप फिर उधार माँगेंगे, तो बाकी लोग इसे निशान के रूप में देखेंगे; कुछ भी रोका नहीं जाता।',
  'You borrow it in your name and answer for it until it’s back. The lending group sees only “A private event”.':
    'आप इसे अपने नाम पर उधार लेते हैं और लौटने तक इसकी जवाबदेही आपकी है। उधार देने वाले समूह को सिर्फ़ “एक निजी कार्यक्रम” दिखता है।',
  'You can answer in Notifications or on your profile.':
    'आप सूचनाओं में या अपनी प्रोफ़ाइल पर जवाब दे सकते हैं।',
  '{n} people want to follow you.': {
    one: '{n} व्यक्ति आपको फ़ॉलो करना चाहता है।',
    other: '{n} लोग आपको फ़ॉलो करना चाहते हैं।',
  },
  'Your profile': 'आपकी प्रोफ़ाइल',
};
