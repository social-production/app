import type { Entry } from '../languages.ts';

/** Moderators removing child abuse material (ADR 0184). */
export const moderators: Record<string, Entry> = {
  '1 of {n}': '{n} में से 1',
  'Activity [log]': 'इतिहास',
  'Adverts, scams, or the same thing again and again.': 'विज्ञापन, धोखाधड़ी, या बार-बार वही चीज़।',
  'Child abuse': 'बाल शोषण',
  'Child abuse reported': 'बाल शोषण की रिपोर्ट',
  'Comment by {name}': '{name} की टिप्पणी',
  'Cover it again': 'फिर से ढकें',
  'Event by {name}': '{name} का कार्यक्रम',
  'Hidden: reported for child abuse': 'छिपाया गया: बाल शोषण की रिपोर्ट',
  'If a child is in danger now, call the police first.':
    'अगर कोई बच्चा अभी खतरे में है, तो पहले पुलिस को फ़ोन करें।',
  'It isn’t child abuse': 'यह बाल शोषण नहीं है',
  'It’s gone for everyone. If it was a mistake, more than half of the moderators can put it back.':
    'यह सबके लिए हट गया है। अगर यह गलती थी, तो आधे से ज़्यादा मॉडरेटर इसे वापस ला सकते हैं।',
  'Keep it removed': 'हटा ही रहने दें',
  'Members can see who removed it and when under Platform › Moderators › Activity.':
    'सदस्य देख सकते हैं कि इसे किसने और कब हटाया: प्लेटफ़ॉर्म › मॉडरेटर › इतिहास।',
  'Members voted {yes} yes, {no} no': 'सदस्यों के वोट: {yes} हाँ, {no} नहीं',
  'Merge the changes members approved on platform software projects. Members’ votes decide everything else, with one exception.':
    'प्लेटफ़ॉर्म के सॉफ़्टवेयर प्रोजेक्ट में सदस्यों के मंज़ूर किए बदलाव मिलाना। बाकी सब सदस्यों के वोट तय करते हैं, एक अपवाद के साथ।',
  'Message by {name}': '{name} का संदेश',
  'Moderators have been told': 'मॉडरेटर को बता दिया गया है',
  'Moderators put a comment back': 'मॉडरेटर एक टिप्पणी वापस लाए',
  'Moderators put a message back': 'मॉडरेटर एक संदेश वापस लाए',
  'Moderators put a post back': 'मॉडरेटर एक पोस्ट वापस लाए',
  'Moderators put a project back': 'मॉडरेटर एक प्रोजेक्ट वापस लाए',
  'Moderators put a request back': 'मॉडरेटर एक अनुरोध वापस लाए',
  'Moderators put a thread back': 'मॉडरेटर एक चर्चा वापस लाए',
  'Moderators put an event back': 'मॉडरेटर एक कार्यक्रम वापस लाए',
  'Moderators put it back: {yes} of {n} agreed it was a mistake.':
    'मॉडरेटर इसे वापस लाए: {n} में से {yes} ने माना कि यह गलती थी।',
  'Nothing urgent': 'कुछ ज़रूरी नहीं',
  'Nothing yet': 'अभी कुछ नहीं',
  'Post by {name}': '{name} की पोस्ट',
  'Project by {name}': '{name} का प्रोजेक्ट',
  'Put it back': 'वापस लाएँ',
  'Reason: child abuse': 'कारण: बाल शोषण',
  'Remove now': 'अभी हटाएँ',
  'Removed by a moderator': 'मॉडरेटर ने हटाया',
  'Removed for child abuse': 'बाल शोषण के लिए हटाया गया',
  'Removed for everyone. It’s listed under Moderators › Activity.':
    'सबके लिए हटा दिया गया। यह मॉडरेटर › इतिहास में दर्ज है।',
  'Reports of child abuse come here straight away for moderators.':
    'बाल शोषण की रिपोर्ट मॉडरेटर के लिए तुरंत यहाँ आती हैं।',
  'Request by {name}': '{name} का अनुरोध',
  'See the decision': 'फ़ैसला देखें',
  'See the vote': 'वोट देखें',
  'See what moderators did': 'देखें मॉडरेटर ने क्या किया',
  'See who and when': 'देखें किसने और कब',
  'Sexual or abusive material involving a child. A moderator is told straight away.':
    'बच्चे से जुड़ी यौन या शोषण वाली सामग्री। मॉडरेटर को तुरंत बताया जाता है।',
  'Something needs a moderator now.': 'किसी चीज़ को अभी मॉडरेटर की ज़रूरत है।',
  'The activity couldn’t load.': 'इतिहास लोड नहीं हो सका।',
  'The one exception': 'एकमात्र अपवाद',
  'The words and pictures stay covered. You can decide from the report, or uncover them yourself.':
    'शब्द और तस्वीरें ढकी रहती हैं। आप रिपोर्ट से तय कर सकते हैं, या खुद उन्हें खोल सकते हैं।',
  'There is nothing left to show.': 'दिखाने के लिए कुछ नहीं बचा।',
  'Thread by {name}': '{name} की चर्चा',
  'Threats, harassment, or anything that puts someone in danger.':
    'धमकी, उत्पीड़न, या ऐसा कुछ जो किसी को खतरे में डाले।',
  'Today, {time}': 'आज, {time}',
  'Uncover the message': 'संदेश खोलें',
  'Uncover the post': 'पोस्ट खोलें',
  'Urgent report': 'ज़रूरी रिपोर्ट',
  'What did you see? (optional)': 'आपने क्या देखा? (वैकल्पिक)',
  'What moderators remove, put back and merge is listed here for everyone.':
    'मॉडरेटर जो हटाते, वापस लाते और मिलाते हैं, वह यहाँ सबके लिए दर्ज होता है।',
  'What they said': 'उन्होंने क्या कहा',
  'Your answer is recorded. The report ends once more than half of the moderators agree.':
    'आपका जवाब दर्ज हो गया। आधे से ज़्यादा मॉडरेटर सहमत होने पर रिपोर्ट खत्म होती है।',
  'child abuse': 'बाल शोषण',
  '{name} merged “{title}”': '{name} ने “{title}” मिलाया',
  '{name} removed a comment': '{name} ने एक टिप्पणी हटाई',
  '{name} removed a message': '{name} ने एक संदेश हटाया',
  '{name} removed a post': '{name} ने एक पोस्ट हटाई',
  '{name} removed a project': '{name} ने एक प्रोजेक्ट हटाया',
  '{name} removed a request': '{name} ने एक अनुरोध हटाया',
  '{name} removed a thread': '{name} ने एक चर्चा हटाई',
  '{name} removed an event': '{name} ने एक कार्यक्रम हटाया',
  '{yes} of {n} agreed it was a mistake': '{n} में से {yes} ने माना कि यह गलती थी',
  '{yes} of {n} moderators want it back · {needed} needed':
    '{n} में से {yes} मॉडरेटर इसे वापस चाहते हैं · {needed} चाहिए',
  "Members' votes decide this report.": 'यह रिपोर्ट सदस्यों के वोट से तय होती है।',
  "Moderators can't act in private spaces.": 'मॉडरेटर निजी जगहों में कुछ नहीं कर सकते।',
  'Only founders and moderators people have voted for can remove this.':
    'केवल संस्थापक और लोगों के वोट से चुने गए मॉडरेटर इसे हटा सकते हैं।',
  'Only founders and moderators people have voted for decide this.':
    'केवल संस्थापक और लोगों के वोट से चुने गए मॉडरेटर यह तय करते हैं।',
  "That isn't removed.": 'वह हटाया नहीं गया है।',
  "That removal isn't here yet. Try again in a moment.":
    'वह हटाने का रिकॉर्ड अभी यहाँ नहीं पहुँचा। थोड़ी देर में फिर कोशिश करें।',
  "This isn't here yet. Try again in a moment.":
    'यह अभी यहाँ नहीं पहुँचा। थोड़ी देर में फिर कोशिश करें।',
  'This report is too long to send.': 'यह रिपोर्ट भेजने के लिए बहुत लंबी है।',
  'Reported by {n} people': {
    one: '{n} व्यक्ति ने रिपोर्ट किया',
    other: '{n} लोगों ने रिपोर्ट किया',
  },
  'Moderators already answered this report.': 'मॉडरेटर इस रिपोर्ट का जवाब दे चुके हैं।',
  'You removed this before and it was put back, so another moderator decides now.':
    'आपने इसे पहले हटाया था और यह वापस लाया गया, इसलिए अब कोई दूसरा मॉडरेटर तय करेगा।',
  'Sexual or abusive material involving a child. Moderators can’t see private chats: enough reports hide it here, and the people here decide.':
    'बच्चे से जुड़ी यौन या दुर्व्यवहार की सामग्री। मॉडरेटर निजी चैट नहीं देख सकते: पर्याप्त रिपोर्ट होने पर यह यहाँ छिप जाती है, और फ़ैसला यहाँ के लोग करते हैं।',
  'Once enough people here report it, it’s hidden. The people here decide whether it goes.':
    'जब यहाँ के पर्याप्त लोग इसकी रिपोर्ट करेंगे, तो यह छिप जाएगी। इसे हटाना है या नहीं, यह यहाँ के लोग तय करते हैं।',
  'One of them can remove it at once. Until then, enough reports hide it.':
    'उनमें से कोई भी इसे तुरंत हटा सकता है। तब तक, पर्याप्त रिपोर्ट इसे छिपा देती हैं।',
  'Founders, and moderators with enough votes (at least three), can remove reported child abuse material alone, at once. Anyone can read what they removed under Activity, and more than half of them can put it back.':
    'संस्थापक, और पर्याप्त वोट (कम से कम तीन) पाने वाले मॉडरेटर, रिपोर्ट की गई बाल दुर्व्यवहार सामग्री को अकेले और तुरंत हटा सकते हैं। उन्होंने क्या हटाया, यह कोई भी इतिहास में पढ़ सकता है, और उनमें से आधे से ज़्यादा उसे वापस ला सकते हैं।',
  'Enough people reported it, so its words and pictures are hidden. You can vote on the report without seeing them.':
    'पर्याप्त लोगों ने इसकी रिपोर्ट की है, इसलिए इसके शब्द और तस्वीरें छिपी हैं। आप उन्हें देखे बिना रिपोर्ट पर वोट कर सकते हैं।',
  'Hidden once {n} people say yes': '{n} लोगों के हाँ कहने पर छिपता है',
  'Voted out': 'वोट से हटाना',
  'Once as many people have voted as a seat needs, and at least three, less than 66% yes ends it at once. This goes for founders too.':
    'जब उतने लोग वोट कर दें जितने एक सीट के लिए चाहिए, और कम से कम तीन, तो 66% से कम हाँ होने पर सीट तुरंत ख़त्म हो जाती है। यह संस्थापकों पर भी लागू है।',
};
