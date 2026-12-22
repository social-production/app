import type { Entry } from '../languages.ts';

export const part9: Record<string, Entry> = {
  'Seated straight away': 'तुरंत सीट मिलती है',
  'Seated at the next count': 'अगली गिनती पर सीट मिलेगी',
  '{yes} of {n} yes': '{n} में से {yes} हाँ',
  'needs {n} more votes': { one: '{n} और वोट चाहिए', other: '{n} और वोट चाहिए' },
  'Members asked for a bot review of your account': 'सदस्यों ने आपके अकाउंट की बॉट जाँच माँगी है',
  'People are voting on whether this account belongs to a real person. You can keep posting while the review is open.':
    'लोग इस पर वोट दे रहे हैं कि यह अकाउंट किसी असली व्यक्ति का है या नहीं। जाँच के दौरान पोस्ट करना जारी रखा जा सकता है।',
  'A review found this account is a bot': 'जाँच में यह अकाउंट बॉट पाया गया',
  'The account is now read-only. You can ask for one re-review from {from}.':
    'यह अकाउंट अब सिर्फ़ पढ़ सकता है। {from} से एक बार दोबारा जाँच माँगी जा सकती है।',
  'The bot review cleared your account': 'बॉट जाँच में आपका अकाउंट सही पाया गया',
  'Members agreed this account belongs to a real person.':
    'सदस्य सहमत हुए कि यह अकाउंट एक असली व्यक्ति का है।',
  'Is {name} a real person?': 'क्या {name} असली व्यक्ति हैं?',
  '{name} is in a bot review, and you share a space with them. If you know them, vote Real person or Bot on their profile.':
    '{name} की बॉट जाँच चल रही है, और आप दोनों एक स्पेस में साथ हैं। अगर उनसे आपकी पहचान है, तो उनकी प्रोफ़ाइल पर “असली व्यक्ति” या “बॉट” का वोट दें।',
  'A bot review of {name} is open': '{name} की बॉट जाँच चल रही है',
  'Three full members marked {name}, so anyone can now vote Real person or Bot on their profile for up to 7 days.':
    'तीन पूर्ण सदस्यों ने {name} पर निशान लगाया, इसलिए अब 7 दिनों तक कोई भी उनकी प्रोफ़ाइल पर “असली व्यक्ति” या “बॉट” का वोट दे सकता है।',
  'The review found {name} is a bot': 'जाँच में पाया गया कि {name} बॉट है',
  '{name} is now read-only, and their votes no longer count.':
    '{name} का अकाउंट अब सिर्फ़ पढ़ सकता है, और उनके वोट अब नहीं गिने जाते।',
  'The review cleared {name}': 'जाँच में {name} का अकाउंट सही पाया गया',
  'Members agreed {name} is a real person. Bot marks on them were cleared.':
    'सदस्य सहमत हुए कि {name} असली व्यक्ति हैं। उन पर लगे बॉट के निशान हटा दिए गए।',
  'Connecting…': 'कनेक्ट हो रहा है…',
  'Ringing…': 'घंटी बज रही है…',
  'Incoming voice call': 'वॉइस कॉल आ रही है',
  'Not available right now': 'अभी उपलब्ध नहीं',
  'On another call': 'दूसरी कॉल पर',
  'Call ended': 'कॉल खत्म हुई',
  'This update was posted.': 'यह अपडेट पोस्ट हुआ।',
  'This member was removed.': 'इस सदस्य को हटा दिया गया।',
  'The request settings changed.': 'अनुरोध की सेटिंग बदल गई।',
  'This change was applied.': 'यह बदलाव लागू हुआ।',
  'This moved from {from} to {to}.': 'यह {from} से {to} में गया।',
  'This moved back from {from} to {to}.': 'यह {from} से वापस {to} में गया।',
  'This closed and its work continued as a new proposal.':
    'यह बंद हुआ और इसका काम एक नए प्रस्ताव के रूप में जारी रहा।',
  'The proposed changes were made.': 'प्रस्तावित बदलाव कर दिए गए।',
  "This stayed in {from}; the move to {to} didn't pass.":
    'यह {from} में ही रहा; {to} में जाना पास नहीं हुआ।',
  "This stayed in {from}; going back didn't pass.": 'यह {from} में ही रहा; वापस जाना पास नहीं हुआ।',
  "This didn't pass, so nothing changed.": 'यह पास नहीं हुआ, इसलिए कुछ नहीं बदला।',
  "Nothing changed: only votes from Full members count, and there weren't enough of them.":
    'कुछ नहीं बदला: सिर्फ़ पूर्ण सदस्यों के वोट गिने जाते हैं, और वे काफ़ी नहीं थे।',
  'Current location': 'मौजूदा लोकेशन',
  "Your browser is blocking location for this site. Allow it in the browser's site settings, or search for a place.":
    'आपका ब्राउज़र इस साइट के लिए लोकेशन रोक रहा है। ब्राउज़र की साइट सेटिंग में इसकी अनुमति दें, या कोई जगह खोजें।',
  'Finding your location took too long. Try again, or search for a place.':
    'आपकी लोकेशन ढूँढने में बहुत समय लगा। फिर कोशिश करें, या कोई जगह खोजें।',
  "This browser can't share your location. Search for a place instead.":
    'यह ब्राउज़र आपकी लोकेशन शेयर नहीं कर सकता। इसके बजाय कोई जगह खोजें।',
  'Location is turned off on this device. Turn it on in settings, or search for a place.':
    'इस डिवाइस पर लोकेशन बंद है। इसे सेटिंग में चालू करें, या कोई जगह खोजें।',
  "We couldn't find your location. Search for a place instead.":
    'आपकी लोकेशन नहीं मिली। इसके बजाय कोई जगह खोजें।',
  'Your map app': 'आपका मैप ऐप',
  'First come, first served': 'पहले आओ, पहले पाओ',
  'Each hand-out serves an item’s list in the order people joined it.':
    'हर वितरण सत्र में चीज़ उसी क्रम में दी जाती है जिसमें लोग उसकी सूची में जुड़े।',
  Lottery: 'लॉटरी',
  'When a hand-out starts, a draw anyone can check picks who gets what’s in stock. Later arrivals get any left over.':
    'वितरण सत्र शुरू होने पर एक ड्रॉ तय करता है कि स्टॉक में जो है वह किसे मिलेगा; इस ड्रॉ को कोई भी जाँच सकता है। बाद में आने वालों को बचा हुआ मिलता है।',
  'Equal shares': 'बराबर हिस्से',
  'Everyone on an item’s list when a hand-out starts splits it. Later arrivals get any left over.':
    'वितरण सत्र शुरू होने पर चीज़ की सूची में जितने लोग हों, सब उसे आपस में बाँटते हैं। बाद में आने वालों को बचा हुआ मिलता है।',
  'Open commons': 'खुला साझा भंडार',
  'No list: take what you need, on trust. A pantry, a library, a seed bank.':
    'कोई सूची नहीं: जितनी ज़रूरत हो, भरोसे पर लें। जैसे राशन की अलमारी, पुस्तकालय, बीज बैंक।',
  'Deliver to other projects': 'दूसरे प्रोजेक्ट को पहुँचाना',
  'Each batch names a project it goes to, such as a warehouse, which shares it by its own methods.':
    'हर खेप पर उस प्रोजेक्ट का नाम होता है जहाँ वह जाएगी, जैसे कोई गोदाम, जो उसे अपने तरीकों से बाँटता है।',
  'How can it be shared?': 'इसे कैसे बाँटा जा सकता है?',
  'Tick all that apply. No amounts here: during Activity, whoever makes something adds it from the + menu, picks one of these, and members confirm it.':
    'जो भी लागू हों, सब चुनें। यहाँ मात्रा नहीं: गतिविधि के दौरान, जो कुछ बनाता है वह उसे + मेन्यू से जोड़ता है, इनमें से एक तरीका चुनता है, और सदस्य उसकी पुष्टि करते हैं।',
  'No methods': 'कोई तरीका नहीं',
  'about {n}': 'करीब {n}',
  Basics: 'मुख्य बातें',
  'What is happening?': 'क्या हो रहा है?',
  'Who is it for?': 'यह किसके लिए है?',
  Tags: 'टैग',
  'Where should people find it?': 'लोगों को यह कहाँ मिलना चाहिए?',
  'Where does it happen?': 'यह कहाँ होगा?',
  Overview: 'सारांश',
  'Check and publish': 'जाँचें और प्रकाशित करें',
  'Who can find it?': 'इसे कौन ढूँढ सकता है?',
  'Who is invited?': 'किसे आमंत्रित किया गया है?',
  'Who runs it?': 'इसे कौन चलाता है?',
  'When is it, and what happens?': 'यह कब है, और क्या होगा?',
  'Add a plan title.': 'योजना का नाम जोड़ें।',
  'Add a plan description.': 'योजना का विवरण जोड़ें।',
  'Add a location for the event plan.': 'कार्यक्रम योजना के लिए जगह जोड़ें।',
  'Choose the event date.': 'कार्यक्रम की तारीख चुनें।',
  'Choose both the start date and end date.': 'शुरू और आखिरी, दोनों तारीखें चुनें।',
  'Choose a start time.': 'शुरू का समय चुनें।',
  'Choose a finish time.': 'खत्म होने का समय चुनें।',
  'Event plans cannot start in the past.': 'कार्यक्रम योजना बीते समय में शुरू नहीं हो सकती।',
  'Finish must be after the event start.':
    'खत्म होने का समय कार्यक्रम शुरू होने के बाद होना चाहिए।',
  'Finish every stage you start.': 'जो भी पड़ाव शुरू किया है, उसे पूरा भरें।',
  'Add at least one stage with both a title and details.':
    'कम से कम एक पड़ाव नाम और जानकारी, दोनों के साथ जोड़ें।',
  'Choose a date.': 'तारीख चुनें।',
  'Choose a start and end date.': 'शुरू और आखिरी तारीख चुनें।',
  'Choose a start and finish time.': 'शुरू और खत्म होने का समय चुनें।',
  'The finish must be after the start.': 'खत्म होने का समय शुरू के बाद होना चाहिए।',
  Projects: 'प्रोजेक्ट',
  Events: 'कार्यक्रम',
  Meetups: 'मीटअप',
  Threads: 'चर्चाएँ',
  Posts: 'पोस्ट',
  Trending: 'ट्रेंडिंग',
  'Most recent': 'सबसे नए',
  'All time': 'अब तक का सारा',
  'Spotted a bug or have an idea? Add it here for everyone to vote on.':
    'कोई गड़बड़ी दिखी या कोई विचार है? यहाँ जोड़ें, ताकि सब उस पर वोट दे सकें।',
  'No bugs reported yet': 'अभी किसी गड़बड़ी की रिपोर्ट नहीं',
  'No suggestions yet': 'अभी कोई सुझाव नहीं',
  'No feedback yet': 'अभी कोई फ़ीडबैक नहीं',
  'If this passes, this update is posted.': 'अगर यह पास हुआ, तो यह अपडेट पोस्ट हो जाएगा।',
  'If this passes, this member is removed.': 'अगर यह पास हुआ, तो इस सदस्य को हटा दिया जाएगा।',
  'If this passes, the request settings change.': 'अगर यह पास हुआ, तो अनुरोध की सेटिंग बदल जाएगी।',
  'If this passes, this change is applied.': 'अगर यह पास हुआ, तो यह बदलाव लागू हो जाएगा।',
  'If this passes, this moves from {from} to {to}.':
    'अगर यह पास हुआ, तो यह {from} से {to} में जाएगा।',
  'If this passes, this closes and its work continues as a new proposal.':
    'अगर यह पास हुआ, तो यह बंद हो जाएगा और इसका काम एक नए प्रस्ताव के रूप में जारी रहेगा।',
  'If this passes, the pinned items change.': 'अगर यह पास हुआ, तो पिन की गई चीज़ें बदल जाएँगी।',
  title: 'शीर्षक',
  description: 'विवरण',
  location: 'जगह',
  details: 'जानकारी',
  'If this passes, the {list} changes. Everything else stays as it is.':
    'अगर यह पास हुआ, तो यह बदलेगा: {list}। बाकी सब वैसा ही रहेगा।',
  'If this passes, the {list} change. Everything else stays as it is.':
    'अगर यह पास हुआ, तो ये बदलेंगे: {list}। बाकी सब वैसा ही रहेगा।',
  'Request approved by both': 'दोनों ने अनुरोध मंज़ूर किया',
  'Both sides vote on the request': 'दोनों पक्ष अनुरोध पर वोट देते हैं',
  Sent: 'भेज दी',
  'A member of the group that keeps it signs, with a photo':
    'इसे रखने वाले समूह का एक सदस्य फ़ोटो के साथ दस्तखत करता है',
  Received: 'मिल गई',
  'A member of the borrowing side signs, with a photo':
    'उधार लेने वाले पक्ष का एक सदस्य फ़ोटो के साथ दस्तखत करता है',
  'Back with its group': 'अपने समूह के पास वापस',
  'Only the group that keeps it signs a return':
    'वापसी पर सिर्फ़ इसे रखने वाला समूह दस्तखत करता है',
  "Use 2–32 characters: letters in any alphabet, numbers, single spaces, and - _ ' . between words. Start and end with a letter or number.":
    "2–32 अक्षर इस्तेमाल करें: किसी भी लिपि के अक्षर, अंक, एक-एक स्पेस, और शब्दों के बीच - _ ' . । शुरू और अंत में अक्षर या अंक हो।",
  'Username is required': 'यूज़रनेम ज़रूरी है',
  'Username must be {min}–{max} characters': 'यूज़रनेम {min}–{max} अक्षरों का होना चाहिए',
  'Your request': 'आपका अनुरोध',
  'Time TBD': 'समय तय नहीं',
  'Update decision': 'अपडेट पर फ़ैसला',
  'Edit decision': 'बदलाव पर फ़ैसला',
  'Return to {phase}': '{phase} चरण में वापस जाएँ',
  'Convert to a new proposal': 'नए प्रस्ताव में बदलें',
  'Close project': 'प्रोजेक्ट बंद करें',
  '{percent}% approval needed': '{percent}% मंज़ूरी चाहिए',
  'Enough yes votes so far': 'अब तक हाँ के काफ़ी वोट हैं',
  'Needs {n} more yes': '{n} और हाँ चाहिए',
};
