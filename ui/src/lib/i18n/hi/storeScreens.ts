import type { Entry } from '../languages.ts';

/** Privacy policy, child safety rules, joining at 18 and deleting an account (docs/mockups/store-ready.html). */
export const storeScreens: Record<string, Entry> = {
  'A copy of everything public. For people who use the website also: their private chats, when they signed up and were last active, their passkeys (the public half), and what each browser says it is. For people who allow notifications: an address for each device.':
    'हर सार्वजनिक चीज़ की एक कॉपी। जो लोग वेबसाइट इस्तेमाल करते हैं, उनके लिए ये भी: उनकी निजी चैट, उन्होंने कब साइन अप किया और आखिरी बार कब सक्रिय थे, उनकी पासकी (सार्वजनिक हिस्सा), और हर ब्राउज़र अपने बारे में जो बताता है। जो लोग सूचनाओं की अनुमति देते हैं, उनके लिए: हर डिवाइस का एक पता।',
  'A place you search for, or the spot to be named, goes to OpenStreetMap’s Nominatim service. The map’s pictures come from CARTO or MapLibre, who see your internet address and which part of the map you look at.':
    'आप जो जगह खोजते हैं, या जिस जगह का नाम पता करना हो, वह OpenStreetMap की Nominatim सेवा को जाती है। मैप की तस्वीरें CARTO या MapLibre से आती हैं, जिन्हें आपका इंटरनेट पता और यह दिखता है कि आप मैप का कौन सा हिस्सा देख रहे हैं।',
  Age: 'उम्र',
  'Any sexual content involving someone under 18, also when it is drawn or made by a computer. Approaching a child sexually, or asking a child for pictures. Threatening a child with pictures. Sharing where to find such material.':
    '18 साल से कम उम्र के किसी व्यक्ति से जुड़ी कोई भी यौन सामग्री, चाहे वह बनाई गई ड्रॉइंग हो या कंप्यूटर से बनी हो। यौन इरादे से किसी बच्चे से संपर्क करना, या किसी बच्चे से तस्वीरें माँगना। तस्वीरों के ज़रिए किसी बच्चे को धमकाना। यह बताना कि ऐसी सामग्री कहाँ मिलती है।',
  'Anyone can read these, also without an account, with your username on them: your profile; public projects, events, requests, posts, comments and project chats, with their photos, files and places; your votes, ratings and roles; who you follow and vouch for; reports you make about public posts; what you borrow or give in the commons; and donations, unless you give privately.':
    'इन्हें कोई भी पढ़ सकता है, बिना अकाउंट के भी, और इनके साथ आपका यूज़रनेम होता है: आपकी प्रोफ़ाइल; सार्वजनिक प्रोजेक्ट, कार्यक्रम, अनुरोध, पोस्ट, कमेंट और प्रोजेक्ट की चैट, उनकी फ़ोटो, फ़ाइलों और जगहों समेत; आपके वोट, रेटिंग और भूमिकाएँ; आप किसे फ़ॉलो करते हैं और किस पर भरोसा जताते हैं; सार्वजनिक पोस्ट के बारे में आपकी रिपोर्ट; साझा संपत्ति से आप जो उधार लेते हैं या उसमें जो देते हैं; और दान, जब तक आप निजी तौर पर न दें।',
  'Anyone on the network can see that one account invited another, but not to what. Anyone in a chat can save a copy of it.':
    'नेटवर्क पर कोई भी देख सकता है कि एक अकाउंट ने दूसरे को न्योता दिया, पर यह नहीं कि किस चीज़ का। चैट में शामिल कोई भी व्यक्ति उसकी कॉपी सेव कर सकता है।',
  'Block them. You can also report a message in the chat.':
    'उन्हें ब्लॉक करें। आप चैट में किसी मैसेज की रिपोर्ट भी कर सकते हैं।',
  'Call the police first. In Australia the number is 000.':
    'पहले पुलिस को फ़ोन करें। ऑस्ट्रेलिया में नंबर 000 है।',
  'Camera, microphone and files': 'कैमरा, माइक्रोफ़ोन और फ़ाइलें',
  'Changes to this policy are posted here.': 'इस नीति में होने वाले बदलाव यहाँ पोस्ट किए जाते हैं।',
  'Child safety rules': 'बच्चों की सुरक्षा के नियम',
  'Choose it below on their profile, tap ⋮, then Report.':
    'नीचे उनकी प्रोफ़ाइल पर उसे चुनें, ⋮ पर टैप करें, फिर “रिपोर्ट करें”।',
  'Close my account anyway': 'फिर भी मेरा अकाउंट बंद करें',
  'Closing your account': 'आपका अकाउंट बंद हो रहा है',
  'Computers in the network connect to each other, so the ones yours connects to can see your internet address. When you open the feed, search or look at the map, computers of other members or the seed answer, and get your search words or the place you are looking at.':
    'नेटवर्क के कंप्यूटर एक-दूसरे से जुड़ते हैं, इसलिए आपका कंप्यूटर जिनसे जुड़ता है, वे आपका इंटरनेट पता देख सकते हैं। जब आप फ़ीड खोलते हैं, कुछ खोजते हैं या मैप देखते हैं, तो दूसरे सदस्यों के कंप्यूटर या सीड जवाब देते हैं, और उन्हें आपके खोज के शब्द या वह जगह मिलती है जिसे आप देख रहे हैं।',
  'Copies on other people’s devices can’t be called back, so telling the police matters.':
    'दूसरे लोगों के डिवाइस पर मौजूद कॉपी वापस नहीं ली जा सकतीं, इसलिए पुलिस को बताना ज़रूरी है।',
  'Copies on other people’s devices. Nobody can call those back.':
    'दूसरे लोगों के डिवाइस पर मौजूद कॉपी। उन्हें कोई वापस नहीं ले सकता।',
  'Could not delete this account.': 'यह अकाउंट डिलीट नहीं हो सका।',
  'Delete your account any time in Settings. Your profile and your own posts go with it.':
    'सेटिंग में कभी भी अपना अकाउंट डिलीट करें। उसके साथ आपकी प्रोफ़ाइल और आपकी अपनी पोस्ट भी हट जाती हैं।',
  'Deleted account': 'डिलीट किया गया अकाउंट',
  'Deleting your account': 'आपका अकाउंट डिलीट हो रहा है',
  'Direct messages, groups, private communities and private events are held only by their members’ devices, and are encrypted while they travel.':
    'सीधे मैसेज, ग्रुप, निजी समुदाय और निजी कार्यक्रम सिर्फ़ उनके सदस्यों के डिवाइस पर रहते हैं, और भेजे जाते समय एन्क्रिप्ट रहते हैं।',
  'Donations go to a legal organisation that the network approved, through its own payment page or bank account. We never receive the money or see your card. The amount is public, and so is your name unless you give privately.':
    'दान एक कानूनी संस्था को जाता है जिसे नेटवर्क ने मंज़ूरी दी है, उसके अपने पेमेंट पेज या बैंक खाते के ज़रिए। हमें कभी पैसा नहीं मिलता और हम आपका कार्ड नहीं देखते। रकम सार्वजनिक है, और आपका नाम भी, जब तक आप निजी तौर पर न दें।',
  'Don’t share it, not even to warn others. Tap ⋮ on it, then Report. Then write to {contact} and say where it is, without sending the material itself.':
    'इसे शेयर न करें, दूसरों को चेतावनी देने के लिए भी नहीं। इसके ⋮ पर टैप करें, फिर “रिपोर्ट करें”। उसके बाद {contact} को लिखकर बताएँ कि यह कहाँ है, पर वह सामग्री खुद न भेजें।',
  'Emptying your profile': 'आपकी प्रोफ़ाइल खाली हो रही है',
  'For good. Here is exactly what goes and what stays.':
    'हमेशा के लिए। यहाँ ठीक-ठीक देखें कि क्या हटता है और क्या रहता है।',
  'I am 18 or older': 'मेरी उम्र 18 साल या उससे ज़्यादा है',
  'If a child is in danger now': 'अगर कोई बच्चा अभी खतरे में है',
  'If you have lost your 24 words and are signed in nowhere, nobody can delete the account for you, because nobody else has the key.':
    'अगर आपके 24 शब्द खो गए हैं और आप कहीं भी साइन इन नहीं हैं, तो आपके लिए कोई भी अकाउंट डिलीट नहीं कर सकता, क्योंकि कुंजी किसी और के पास नहीं है।',
  'If you see it': 'अगर आपको यह दिखे',
  'In Settings, under Account, choose Delete account. Your profile is emptied, your posts, threads and comments are taken down, and the account is closed for good. If you used the website, the seed deletes your private chats and sign-in records 30 days later.':
    'सेटिंग में, “अकाउंट” के तहत, “अकाउंट डिलीट करें” चुनें। आपकी प्रोफ़ाइल खाली कर दी जाती है, आपकी पोस्ट, चर्चाएँ और कमेंट हटा दिए जाते हैं, और अकाउंट हमेशा के लिए बंद हो जाता है। अगर आपने वेबसाइट इस्तेमाल की है, तो इसके 30 दिन बाद सीड आपकी निजी चैट और साइन इन के रिकॉर्ड डिलीट कर देता है।',
  'In a call, the other person’s device can see your internet address, and a Google server helps the two devices find each other.':
    'कॉल में दूसरे व्यक्ति का डिवाइस आपका इंटरनेट पता देख सकता है, और Google का एक सर्वर दोनों डिवाइस को एक-दूसरे को ढूँढने में मदद करता है।',
  'Calls use a relay, a computer in the network that passes the sound on. It sees the internet addresses of both devices but can’t hear the call. “Only call directly” in Settings keeps your calls away from relays.':
    'कॉल में रिले का इस्तेमाल होता है। रिले नेटवर्क का वह कंप्यूटर है जो आवाज़ आगे भेजता है। वह दोनों डिवाइस के इंटरनेट पते देखता है, लेकिन कॉल नहीं सुन सकता। सेटिंग में “सिर्फ़ सीधे कॉल करें” चालू करने पर आपकी कॉल रिले से होकर नहीं जातीं।',
  'In the apps, each device makes a key of its own and keeps it. On the website, the seed runs one device of your account for you and holds its key.':
    'ऐप में हर डिवाइस अपनी एक कुंजी बनाता है और उसे अपने पास रखता है। वेबसाइट पर सीड आपके लिए आपके अकाउंट का एक डिवाइस चलाता है और उसकी कुंजी रखता है।',
  'It isn’t a real person': 'यह असली व्यक्ति नहीं है',
  'Its letters (fonts) come from Google, which sees your internet address. Your sign-in, settings and drafts are kept in your browser. There are no advertising or tracking cookies.':
    'इसके अक्षर (फ़ॉन्ट) Google से आते हैं, जिसे आपका इंटरनेट पता दिखता है। आपका साइन इन, सेटिंग और ड्राफ़्ट आपके ब्राउज़र में रखे जाते हैं। विज्ञापन या ट्रैकिंग की कोई कुकी नहीं है।',
  'Keep the app open. If it closes, it carries on when you open it again.':
    'ऐप खुला रखें। अगर यह बंद हो जाए, तो दोबारा खोलने पर काम आगे जारी रहता है।',
  'Last updated: {date}. Operator: {name}. Contact: {contact}.':
    'आखिरी अपडेट: {date}। संचालक: {name}। संपर्क: {contact}।',
  'Mark the account as a bot. Members review it.':
    'अकाउंट पर बॉट का निशान लगाएँ। सदस्य इसकी जाँच करते हैं।',
  'Messages or calls to me': 'मुझे भेजे गए मैसेज या की गई कॉल',
  'Never allowed': 'इनकी अनुमति कभी नहीं है',
  'Not possible right now.': 'अभी संभव नहीं है।',
  'Only if you allow them, your device gets an address from Google, your UnifiedPush app or your browser’s maker, and gives it to the seed and up to two other computers that members approved. When you turn notifications off, sign out or delete your account, the address is taken back.':
    'सिर्फ़ आपकी अनुमति मिलने पर, आपके डिवाइस को Google, आपके UnifiedPush ऐप या आपके ब्राउज़र बनाने वाली कंपनी से एक पता मिलता है, और वह उसे सीड को और सदस्यों के मंज़ूर किए हुए ज़्यादा से ज़्यादा दो और कंप्यूटरों को देता है। जब आप सूचनाएँ बंद करते हैं, साइन आउट करते हैं या अपना अकाउंट डिलीट करते हैं, तो वह पता वापस ले लिया जाता है।',
  'Other people’s devices keep copies of all this. You can edit or delete a post, and the app then stops showing it, but the record stays on the network.':
    'इन सबकी कॉपी दूसरे लोगों के डिवाइस पर रहती हैं। आप किसी पोस्ट को बदल या डिलीट कर सकते हैं, और तब ऐप उसे दिखाना बंद कर देता है, पर रिकॉर्ड नेटवर्क पर रहता है।',
  Payments: 'पेमेंट',
  'Privacy policy': 'प्राइवेसी नीति',
  'Projects, events and requests you started stay, without your name, and so do your votes and the messages you sent to others. Other people’s devices may keep copies of what was public, and nobody can call those back.':
    'आपके शुरू किए हुए प्रोजेक्ट, कार्यक्रम और अनुरोध आपके नाम के बिना बने रहते हैं, और आपके वोट और दूसरों को भेजे गए आपके मैसेज भी। जो सार्वजनिक था, उसकी कॉपी दूसरे लोगों के डिवाइस पर रह सकती हैं, और उन्हें कोई वापस नहीं ले सकता।',
  'Projects, events and requests you started, and your votes, under the name “Deleted account”. Other people take part in them.':
    'आपके शुरू किए हुए प्रोजेक्ट, कार्यक्रम और अनुरोध, और आपके वोट, “डिलीट किया गया अकाउंट” नाम से। दूसरे लोग इनमें हिस्सा ले रहे हैं।',
  'Public things are public for good. We don’t sell data, show ads, or use analytics or tracking.':
    'सार्वजनिक चीज़ें हमेशा के लिए सार्वजनिक हैं। हम डेटा नहीं बेचते, विज्ञापन नहीं दिखाते, और एनालिटिक्स या ट्रैकिंग इस्तेमाल नहीं करते।',
  'Public too are technical records the network needs: your public key and one for each of your devices, that you were active (at most once an hour), and your app’s version and storage setting.':
    'नेटवर्क के लिए ज़रूरी तकनीकी रिकॉर्ड भी सार्वजनिक हैं: आपकी सार्वजनिक कुंजी और आपके हर डिवाइस की एक सार्वजनिक कुंजी, यह कि आप सक्रिय थे (घंटे में ज़्यादा से ज़्यादा एक बार), और आपके ऐप का वर्शन और स्टोरेज सेटिंग।',
  'Report {name}': '{name} की रिपोर्ट करें',
  'Rules and privacy': 'नियम और प्राइवेसी',
  'Sexual content involving children, scams, and anything else that is against the law.':
    'बच्चों से जुड़ी यौन सामग्री, धोखाधड़ी, और कानून के खिलाफ़ कोई भी दूसरी चीज़।',
  'Signing out': 'साइन आउट हो रहा है',
  'Social Production is a peer-to-peer network. What you publish is stored by the computers taking part, including yours. The operator runs the website and one server that is always on, the seed.':
    'Social Production एक पीयर टू पीयर नेटवर्क है। आप जो प्रकाशित करते हैं, वह इसमें शामिल कंप्यूटरों पर रखा जाता है, आपके कंप्यूटर पर भी। संचालक वेबसाइट और हमेशा चालू रहने वाला एक सर्वर चलाता है, जिसे सीड कहते हैं।',
  'Social Production is for people aged 18 and over. Everyone confirms this when they join.':
    'Social Production 18 साल और उससे ज़्यादा उम्र के लोगों के लिए है। शामिल होते समय हर कोई इसकी पुष्टि करता है।',
  'Something they wrote or posted': 'उनका लिखा या पोस्ट किया हुआ कुछ',
  'Taking down your posts and comments': 'आपकी पोस्ट और कमेंट हटाए जा रहे हैं',
  'The app asks where you are only when you tap to use it, and only roughly. It never follows you or asks in the background.':
    'ऐप आपकी लोकेशन तभी पूछता है जब आप उसे इस्तेमाल करने के लिए टैप करते हैं, और वह भी सिर्फ़ मोटे तौर पर। यह कभी आपका पीछा नहीं करता और न बैकग्राउंड में पूछता है।',
  'The camera is used only to scan QR codes, and the microphone only in calls, which are encrypted and never recorded. Only the photos and files you choose are used. Photos are made smaller first, which removes the location a camera may have saved in them. Other files are sent as they are.':
    'कैमरा सिर्फ़ QR कोड स्कैन करने के लिए इस्तेमाल होता है, और माइक्रोफ़ोन सिर्फ़ कॉल में, जो एन्क्रिप्ट रहती हैं और कभी रिकॉर्ड नहीं होतीं। सिर्फ़ आपकी चुनी हुई फ़ोटो और फ़ाइलें इस्तेमाल होती हैं। फ़ोटो पहले छोटी की जाती हैं, जिससे कैमरे ने उनमें जो लोकेशन सेव की हो, वह हट जाती है। बाकी फ़ाइलें जैसी हैं वैसी ही भेजी जाती हैं।',
  'The short version': 'संक्षेप में',
  'Their name, picture or bio, or something illegal': 'उनका नाम, तस्वीर या परिचय, या कुछ गैरकानूनी',
  'There is one exception. If a member uses the website, the seed holds that member’s copy, and the operator would technically be able to read it. [We don’t: to be confirmed.]':
    'एक अपवाद है। अगर कोई सदस्य वेबसाइट इस्तेमाल करता है, तो उस सदस्य की कॉपी सीड के पास रहती है, और तकनीकी रूप से संचालक उसे पढ़ सकता है। [हम ऐसा नहीं करते: पुष्टि बाकी है।]',
  'This account was deleted. Its votes, and projects others are in, stay.':
    'यह अकाउंट डिलीट कर दिया गया है। इसके वोट, और वे प्रोजेक्ट जिनमें दूसरे लोग शामिल हैं, बने रहते हैं।',
  'What a notification says is sealed so that only your device can open it, and the seed if you use the website. Those in between see that something was sent to your device, and by which account.':
    'सूचना में जो लिखा होता है, वह इस तरह सील रहता है कि उसे सिर्फ़ आपका डिवाइस खोल सके, और अगर आप वेबसाइट इस्तेमाल करते हैं तो सीड भी। बीच में आने वालों को दिखता है कि आपके डिवाइस को कुछ भेजा गया, और किस अकाउंट ने भेजा।',
  'What is it about?': 'यह किस बारे में है?',
  'What is private': 'क्या निजी है',
  'What is public': 'क्या सार्वजनिक है',
  'What other computers can see': 'दूसरे कंप्यूटर क्या देख सकते हैं',
  'What the seed keeps': 'सीड क्या रखता है',
  'What we do': 'हम क्या करते हैं',
  'Who to contact': 'किससे संपर्क करें',
  'Write to {contact}. If someone is in danger now, call the police first.':
    '{contact} को लिखें। अगर कोई अभी खतरे में है, तो पहले पुलिस को फ़ोन करें।',
  'You blocked them. You can also report a message in the chat.':
    'आपने उन्हें ब्लॉक किया है। आप चैट में किसी मैसेज की रिपोर्ट भी कर सकते हैं।',
  'You can see and change what you published in the app, and save a copy of your chats in Settings. For anything the seed holds, or to complain, write to {contact}. We answer within [30 days]. In Australia you can also turn to the Office of the Australian Information Commissioner (oaic.gov.au).':
    'आपने जो प्रकाशित किया है, उसे आप ऐप में देख और बदल सकते हैं, और सेटिंग में अपनी चैट की कॉपी सेव कर सकते हैं। सीड के पास रखी किसी भी चीज़ के लिए, या शिकायत करने के लिए, {contact} को लिखें। हम [30 दिन] के अंदर जवाब देते हैं। ऑस्ट्रेलिया में आप ऑस्ट्रेलियाई सूचना आयुक्त के कार्यालय (Office of the Australian Information Commissioner, oaic.gov.au) से भी संपर्क कर सकते हैं।',
  'You marked this account as a bot.': 'आपने इस अकाउंट पर बॉट का निशान लगाया है।',
  'Your account': 'आपका अकाउंट',
  'Your account is made from 24 words. There is no email address, phone number or password, and nobody can reset it for you.':
    'आपका अकाउंट 24 शब्दों से बना है। कोई ईमेल पता, फ़ोन नंबर या पासवर्ड नहीं है, और कोई इसे आपके लिए रीसेट नहीं कर सकता।',
  'Your account, for good: nobody, you included, can sign in or post as you again.':
    'आपका अकाउंट, हमेशा के लिए: कोई भी, आप भी नहीं, फिर कभी आपके नाम से साइन इन या पोस्ट नहीं कर सकता।',
  'Your default place stays on your device. A place you add to something public is public.':
    'आपकी डिफ़ॉल्ट जगह आपके डिवाइस पर रहती है। किसी सार्वजनिक चीज़ में आप जो जगह जोड़ते हैं, वह सार्वजनिक है।',
  'Your internet address is kept in memory only, for at most a day, to limit sign-ups and searches. The hosting company may keep connection logs of its own. The servers are in {country}.':
    'आपका इंटरनेट पता सिर्फ़ मेमोरी में, ज़्यादा से ज़्यादा एक दिन के लिए रखा जाता है, ताकि साइन अप और खोजों की संख्या सीमित रहे। होस्टिंग कंपनी अपने कनेक्शन लॉग रख सकती है। सर्वर यहाँ हैं: {country}।',
  'Your name, pictures, bio and area.': 'आपका नाम, तस्वीरें, परिचय और इलाका।',
  'Your public posts, threads and comments, from every page of the app.':
    'आपकी सार्वजनिक पोस्ट, चर्चाएँ और कमेंट, ऐप के हर पेज से।',
  'Your rights': 'आपके अधिकार',
  '[We remove what we can from our own server and from view in the app, and report it to the authorities as the law requires.]':
    '[हम जो हटा सकते हैं, उसे अपने सर्वर से और ऐप में दिखने से हटा देते हैं, और कानून के मुताबिक अधिकारियों को इसकी रिपोर्ट करते हैं।]',
  '{done} of {total}': '{total} में से {done}',
  '{n} couldn’t be taken down: the places they are in aren’t answering now. Once your account is closed, nobody can take them down.':
    '{n} को हटाया नहीं जा सका: वे जिन जगहों में हैं, वे अभी जवाब नहीं दे रहीं। आपका अकाउंट बंद हो जाने के बाद उन्हें कोई नहीं हटा सकता।',
  'Choose Child abuse as the reason. Moderators are then told straight away, except about private chats, which they can’t see.':
    'कारण में “बाल शोषण” चुनें। तब मॉडरेटरों को तुरंत बताया जाता है, सिवाय निजी चैट के, जिन्हें वे देख नहीं सकते।',
};
