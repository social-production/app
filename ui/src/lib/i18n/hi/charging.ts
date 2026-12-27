import type { Entry } from '../languages.ts';

/** Help the network while charging (ADR 0183). */
export const charging: Record<string, Entry> = {
  'What this phone keeps': 'यह फ़ोन क्या रखता है',
  'Your posts, projects and private chats, and what you opened.':
    'आपकी पोस्ट, प्रोजेक्ट और निजी चैट, और जो आपने खोला।',
  'Space used': 'इस्तेमाल की गई जगह',
  'Help the network while charging': 'चार्ज होते समय नेटवर्क की मदद करें',
  'Keeps a copy of everyone’s public posts and projects, so they stay available when computers are off. Only while this phone charges on Wi‑Fi.':
    'सबकी सार्वजनिक पोस्ट और प्रोजेक्ट की एक कॉपी रखता है, ताकि कंप्यूटर बंद होने पर भी वे मिलते रहें। सिर्फ़ तब, जब यह फ़ोन Wi‑Fi पर चार्ज हो रहा हो।',
  'Starts when you charge on Wi‑Fi': 'Wi‑Fi पर चार्ज करने पर शुरू होगा',
  'Starts soon': 'जल्द शुरू होगा',
  'Helping now': 'अभी मदद कर रहा है',
  'For the network': 'नेटवर्क के लिए',
  '{n} of {limit} GB': '{limit} GB में से {n}',
  '{used} of {limit}': '{limit} में से {used}',
  'Paused: the copy reached {limit}': 'रुका हुआ: कॉपी {limit} तक पहुँच गई',
  'Paused: this phone is low on space': 'रुका हुआ: इस फ़ोन में जगह कम है',
  'Free up this space': 'यह जगह खाली करें',
  'Remove copy': 'कॉपी हटाएँ',
  'Removing the copy…': 'कॉपी हटाई जा रही है…',
  'suggested [size]': 'सुझाया गया',
  '{free} is free on this phone. Helping also pauses when the phone runs low on space.':
    'इस फ़ोन में {free} खाली है। फ़ोन में जगह कम होने पर भी मदद रुक जाती है।',
  'Remove the copy too?': 'कॉपी भी हटाएँ?',
  'Remove the copy?': 'कॉपी हटाएँ?',
  'It takes {size} on this phone. Your own things are always kept.':
    'यह इस फ़ोन में {size} लेती है। आपकी अपनी चीज़ें हमेशा रखी जाती हैं।',
  'It takes {size} on this phone. Helping turns off as well, or the copy would come straight back. Your own things are always kept.':
    'यह इस फ़ोन में {size} लेती है। मदद भी बंद हो जाएगी, वरना कॉपी तुरंत वापस आ जाएगी। आपकी अपनी चीज़ें हमेशा रखी जाती हैं।',
  'The app is still starting.': 'ऐप अभी शुरू हो रहा है।',
  'Keep it': 'रहने दें',
};
