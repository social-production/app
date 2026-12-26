import type { Entry } from '../languages.ts';

/** Deleting a private chat for yourself (ADR 0197). */
export const deleteChat: Record<string, Entry> = {
  'Chat deleted': 'चैट डिलीट हो गई',
  'A request in this chat still waits for an answer. Settle or cancel it first.':
    'इस चैट में एक अनुरोध अब भी जवाब का इंतज़ार कर रहा है। पहले उसे निपटाएँ या रद्द करें।',
  'Also delete its messages': 'इसके मैसेज भी डिलीट करें',
  'Checking…': 'जाँच हो रही है…',
  'Could not delete the chat.': 'चैट डिलीट नहीं हो सकी।',
  'Delete anyway': 'फिर भी डिलीट करें',
  'Delete this chat?': 'यह चैट डिलीट करें?',
  'From all your devices': 'आपके सभी डिवाइस से',
  'From all your devices. You can’t come back to this group afterwards.':
    'आपके सभी डिवाइस से। इसके बाद आप इस ग्रुप में वापस नहीं आ सकते।',
  'Its messages and photos go from all your devices, and you can’t bring them back. A device that is off deletes them when you next open the app there.':
    'इसके मैसेज और फ़ोटो आपके सभी डिवाइस से हट जाएँगे और वापस नहीं लाए जा सकते। बंद डिवाइस पर ये तब हटेंगे जब आप वहाँ अगली बार ऐप खोलेंगे।',
  'The rest goes from all your devices, and you can’t bring it back.':
    'बाकी सब आपके सभी डिवाइस से हट जाएगा और वापस नहीं लाया जा सकता।',
  'Until someone writes': 'जब तक कोई कुछ न लिखे',
  'You deleted the earlier messages. {name} still has them.':
    'आपने पहले के मैसेज डिलीट कर दिए। {name} के पास वे अब भी हैं।',
  'You deleted this chat.': 'आपने यह चैट डिलीट कर दी।',
  "You'll stop getting its messages. Everyone else keeps theirs.":
    'आपको इसके मैसेज मिलने बंद हो जाएँगे। बाकी सबके पास उनके मैसेज रहेंगे।',
  "You'll stop getting its messages. You started it, so the longest-standing member takes over managing it.":
    'आपको इसके मैसेज मिलने बंद हो जाएँगे। आपने इसे शुरू किया था, इसलिए सबसे पुराना सदस्य इसे संभालेगा।',
  '{name} deleted the messages above. You still have them.':
    '{name} ने ऊपर के मैसेज डिलीट कर दिए। आपके पास वे अब भी हैं।',
  '{name} keeps their copy. Files you saved stay too.':
    '{name} के पास अपनी कॉपी रहेगी। आपकी सेव की हुई फ़ाइलें भी रहेंगी।',
  '{n} messages may not have reached {name} yet. If you delete now, they may never arrive.': {
    one: '{n} मैसेज शायद अभी {name} तक नहीं पहुँचा है। अभी डिलीट करने पर हो सकता है वह कभी न पहुँचे।',
    other:
      '{n} मैसेज शायद अभी {name} तक नहीं पहुँचे हैं। अभी डिलीट करने पर हो सकता है वे कभी न पहुँचें।',
  },
};
