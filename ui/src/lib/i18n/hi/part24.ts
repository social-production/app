import type { Entry } from '../languages.ts';

export const part24: Record<string, Entry> = {
  'Get the categories above on this phone, even when the app is closed.':
    'ऊपर की श्रेणियों की सूचनाएँ इस फ़ोन पर पाएँ, ऐप बंद होने पर भी।',
  'Your computer shows the categories above while the app runs in the background.':
    'ऐप के बैकग्राउंड में चलते रहने पर आपका कंप्यूटर ऊपर की श्रेणियों की सूचनाएँ दिखाता है।',
  'This browser can’t get notifications. On an iPhone or iPad, add Social Production to your Home Screen and open it from there.':
    'इस ब्राउज़र में सूचनाएँ नहीं आ सकतीं। iPhone या iPad पर Social Production को अपनी होम स्क्रीन में जोड़ें और वहीं से खोलें।',
  'On this device': 'इस डिवाइस पर',
  'Push notifications': 'पुश सूचनाएँ',
  'Show what it’s about': 'दिखाएँ कि यह किस बारे में है',
  'Off: a notification only says something is new, so your lock screen stays private.':
    'बंद: सूचना सिर्फ़ बताती है कि कुछ नया है, ताकि आपकी लॉक स्क्रीन निजी रहे।',
  'Use UnifiedPush': 'UnifiedPush इस्तेमाल करें',
  'Wake this phone through your UnifiedPush app (ntfy, for one) instead of Google’s service.':
    'Google की सेवा के बजाय इस फ़ोन को अपने UnifiedPush ऐप (जैसे ntfy) से जगाएँ।',
  'IP location is unavailable. On localhost use search or device location; on a deployed site this uses your public IP.':
    'IP लोकेशन उपलब्ध नहीं है। localhost पर खोज या डिवाइस की लोकेशन इस्तेमाल करें; लाइव साइट पर इसके लिए आपका सार्वजनिक IP इस्तेमाल होता है।',
  Regional: 'क्षेत्रीय',
  'Default location': 'डिफ़ॉल्ट जगह',
  'Used for the Region feed and the map.': '“इलाका” फ़ीड और मैप के लिए इस्तेमाल होती है।',
  'Use {place}': '{place} इस्तेमाल करें',
  'How far the Region feed looks from your place.': '“इलाका” फ़ीड आपकी जगह से कितनी दूर तक देखे।',
  'Device location (GPS)': 'डिवाइस की लोकेशन (GPS)',
  'For the map’s “Use my location” button. Never used in the background.':
    'मैप के “मेरी लोकेशन इस्तेमाल करें” बटन के लिए। बैकग्राउंड में कभी इस्तेमाल नहीं होती।',
  'Network location': 'नेटवर्क की लोकेशन',
  'A one-time set of your default place from your public IP, for when GPS isn’t available or you don’t want it. Coarser than GPS, and it only runs when you press the button.':
    'आपके सार्वजनिक IP से एक बार आपकी डिफ़ॉल्ट जगह तय करती है, जब GPS उपलब्ध न हो या आपको वह न चाहिए। यह GPS से मोटा अंदाज़ा है, और तभी चलता है जब आप बटन दबाते हैं।',
  'Set from network': 'नेटवर्क से तय करें',
  'No default location yet.': 'अभी कोई डिफ़ॉल्ट जगह नहीं।',
  'Your profile, appearance, notifications, devices, privacy and sign-in.':
    'आपकी प्रोफ़ाइल, दिखावट, सूचनाएँ, डिवाइस, प्राइवेसी और साइन इन।',
  'Display timezone': 'दिखाया जाने वाला टाइम ज़ोन',
  'Activity, event and request times show in it, and you type them in it.':
    'गतिविधि, कार्यक्रम और अनुरोध के समय इसी में दिखते हैं, और आप इन्हें इसी में लिखते हैं।',
  'Filter timezones': 'टाइम ज़ोन फ़िल्टर करें',
  Timezones: 'टाइम ज़ोन',
  "This device's": 'इस डिवाइस का',
  'No timezone matches “{query}”.': '“{query}” से मेल खाता कोई टाइम ज़ोन नहीं।',
  Scan: 'स्कैन करें',
  'Enter a code': 'कोड लिखें',
  'My code': 'मेरा कोड',
  'Point at the code on the other device': 'कैमरा दूसरे डिवाइस के कोड पर रखें',
  'It shows on its log-in screen under Link with a signed-in device.':
    'यह उसकी लॉग इन स्क्रीन पर “साइन इन किए हुए डिवाइस से लिंक करें” में दिखता है।',
  'The three words on the other device': 'दूसरे डिवाइस पर दिख रहे तीन शब्द',
  'fern otter lamp': 'fern otter lamp',
  'QR code for linking a device': 'डिवाइस लिंक करने का QR कोड',
  'Expires in {time} · works once': '{time} में खत्म होगा · एक बार काम करता है',
  '{device} is signed in.': '{device} पर साइन इन हो गया।',
  'Request sent. Confirm it on that device, under Settings › Devices.':
    'अनुरोध भेजा गया। उस डिवाइस पर सेटिंग › डिवाइस में इसकी पुष्टि करें।',
  'Try another code': 'दूसरा कोड आज़माएँ',
  'Checking the code…': 'कोड जाँचा जा रहा है…',
  'Sign in on {device}?': '{device} पर साइन इन करें?',
  'It will use your account. Only confirm a device you are holding or can see.':
    'यह आपका अकाउंट इस्तेमाल करेगा। सिर्फ़ उसी डिवाइस की पुष्टि करें जो आपके हाथ में है या आपके सामने है।',
  'That is this device’s own code.': 'वह इसी डिवाइस का अपना कोड है।',
  'Pair {name} with your account?': '{name} को अपने अकाउंट से जोड़ें?',
  'that device': 'उस डिवाइस',
  'People will see both devices as you once it is confirmed there.':
    'वहाँ पुष्टि होने के बाद लोगों को दोनों डिवाइस आपके ही दिखेंगे।',
  'The desktop app can’t sign a browser in. On that device, log in with your 24 words.':
    'डेस्कटॉप ऐप किसी ब्राउज़र को साइन इन नहीं करा सकता। उस डिवाइस पर अपने 24 शब्दों से लॉग इन करें।',
  'Link it': 'लिंक करें',
  Pair: 'जोड़ें',
  'This code is for a device that is already signed in. Open it there, or sign in here with a code of your own:':
    'यह कोड ऐसे डिवाइस के लिए है जिस पर पहले से साइन इन है। इसे वहाँ खोलें, या यहाँ अपने कोड से साइन इन करें:',
  'On your phone or computer that is signed in, open Settings › Devices.':
    'जिस फ़ोन या कंप्यूटर पर आपका साइन इन है, उस पर सेटिंग › डिवाइस खोलें।',
  'Tap Link a device, then scan this code or type the three words.':
    '“डिवाइस लिंक करें” पर टैप करें, फिर यह कोड स्कैन करें या तीनों शब्द लिखें।',
  'Confirm there, and this device signs in.': 'वहाँ पुष्टि करें, और इस डिवाइस पर साइन इन हो जाएगा।',
  'Waiting for your other device…': 'आपके दूसरे डिवाइस का इंतज़ार है…',
  'That code expired.': 'उस कोड का समय खत्म हो गया।',
  'Show a new code': 'नया कोड दिखाएँ',
  'Getting a code…': 'कोड लाया जा रहा है…',
  'On your main device, open Settings › Devices › Link a device and scan this, or type the words. Then confirm the request here.':
    'अपने मुख्य डिवाइस पर सेटिंग › डिवाइस › डिवाइस लिंक करें खोलें और इसे स्कैन करें, या शब्द लिखें। फिर यहाँ अनुरोध की पुष्टि करें।',
  'Your code could not be drawn.': 'आपका कोड नहीं बन पाया।',
  'The image could not be saved. Try again.': 'तस्वीर सेव नहीं हो पाई। फिर से कोशिश करें।',
  'Link copied.': 'लिंक कॉपी हुआ।',
  "QR code for {name}'s profile": '{name} की प्रोफ़ाइल का QR कोड',
  'Drawing your code…': 'आपका कोड बन रहा है…',
  'Anyone with a phone camera can scan it. Without the app, it opens your profile on the website.':
    'फ़ोन के कैमरे से इसे कोई भी स्कैन कर सकता है। ऐप न हो, तो यह वेबसाइट पर आपकी प्रोफ़ाइल खोलता है।',
  'Save image': 'तस्वीर सेव करें',
  'QR code': 'QR कोड',
  "Camera access was refused. Allow it in your browser's settings, or read a code from a photo.":
    'कैमरे की अनुमति नहीं मिली। अपने ब्राउज़र की सेटिंग में इसकी अनुमति दें, या किसी फ़ोटो से कोड पढ़ें।',
  'No camera here. Read a code from a photo instead.':
    'यहाँ कैमरा नहीं है। इसके बजाय किसी फ़ोटो से कोड पढ़ें।',
  "The camera didn't start. Try again, or read a code from a photo.":
    'कैमरा शुरू नहीं हुआ। फिर कोशिश करें, या किसी फ़ोटो से कोड पढ़ें।',
  'No QR code was found in that photo.': 'उस फ़ोटो में कोई QR कोड नहीं मिला।',
  Torch: 'टॉर्च',
  'Point at a Social Production code': 'कैमरा Social Production के कोड पर रखें',
  "A profile, project, event or channel opens when it's read.":
    'कोड पढ़ते ही प्रोफ़ाइल, प्रोजेक्ट, कार्यक्रम या चैनल खुल जाता है।',
  'From photo': 'फ़ोटो से',
  Scanned: 'स्कैन किया गया',
  'This code links outside Social Production.': 'यह कोड Social Production से बाहर ले जाता है।',
  'Open link': 'लिंक खोलें',
  'Scan another': 'दूसरा स्कैन करें',
  'This profile could not be found.': 'यह प्रोफ़ाइल नहीं मिली।',
  '{n} followers': '{n} फ़ॉलोअर',
  '{n} following': '{n} फ़ॉलोइंग',
  "That's you": 'यह आप ही हैं',
  'Open profile': 'प्रोफ़ाइल खोलें',
  'Scan to open my profile': 'मेरी प्रोफ़ाइल खोलने के लिए स्कैन करें',
  'Close side panels': 'साइड पैनल बंद करें',
  Dismiss: 'हटाएँ',
  'Open calendar': 'कैलेंडर खोलें',
  'Coming up': 'आगे क्या है',
  'My activity': 'मेरी गतिविधि',
  'Dismiss activity card': 'गतिविधि कार्ड हटाएँ',
  'No activity yet': 'अभी कोई गतिविधि नहीं',
  'Activities and events you join show up here.':
    'जिन गतिविधियों और कार्यक्रमों से आप जुड़ेंगे, वे यहाँ दिखेंगे।',
  'Waiting for your vote': 'आपके वोट के इंतज़ार में',
  'Dismiss vote card': 'वोट कार्ड हटाएँ',
  'No votes waiting': 'कोई वोट बाकी नहीं',
  'Decisions that need your vote show up here. Once you vote, they move to History.':
    'जिन फ़ैसलों में आपका वोट चाहिए, वे यहाँ दिखते हैं। वोट देने के बाद वे इतिहास में चले जाते हैं।',
  'Dismiss request card': 'अनुरोध कार्ड हटाएँ',
  'No requests to answer': 'जवाब देने के लिए कोई अनुरोध नहीं',
  'Requests in your projects and channels show up here.':
    'आपके प्रोजेक्ट और चैनल के अनुरोध यहाँ दिखते हैं।',
  'Could not load channels and communities.': 'चैनल और समुदाय लोड नहीं हो पाए।',
  'channels or communities': 'चैनल या समुदाय',
  'Search {things}': '{things} खोजें',
  'Filter channels and communities': 'चैनल और समुदाय फ़िल्टर करें',
  'No {things} yet.': 'अभी कोई {things} नहीं।',
  'Most members': 'सबसे ज़्यादा सदस्य',
  '· Private': '· निजी',
  'Joined {name}': '{name} से जुड़े हैं',
  'Joining…': 'जुड़ रहा है…',
  'Start "{name}" yourself': '“{name}” खुद शुरू करें',
  'Create a channel or a community': 'चैनल या समुदाय बनाएँ',
  Comment: 'कमेंट',
  'Sign in to send it to people here.': 'इसे यहाँ के लोगों को भेजने के लिए साइन इन करें।',
  'Share to your personal feed': 'अपने निजी फ़ीड पर शेयर करें',
  'Start a discussion thread': 'नई चर्चा शुरू करें',
  'Ask for help with roles and schedule': 'भूमिकाओं और समय के साथ मदद माँगें',
  'Propose a project, a service or a public event':
    'प्रोजेक्ट, सेवा या सार्वजनिक कार्यक्रम का प्रस्ताव दें',
  'Invite people to a gathering': 'लोगों को किसी मेल-मुलाकात में आमंत्रित करें',
  'Coordination space around shared activity': 'साझा गतिविधि के लिए तालमेल की जगह',
  'Topic-based discovery surface': 'विषय के हिसाब से खोजने की जगह',
  'No account with this recovery phrase on this network. Check the words.':
    'इस नेटवर्क पर इस रिकवरी वाक्यांश का कोई अकाउंट नहीं है। शब्द जाँचें।',
  'Please sign in again first.': 'पहले फिर से साइन इन करें।',
  'No node configured (VITE_SP_GATEWAYS).': 'कोई नोड सेट नहीं है (VITE_SP_GATEWAYS)।',
  'This account has no project cell.': 'इस अकाउंट में प्रोजेक्ट सेल नहीं है।',
  'This chat needs an invitation. Ask someone in it to invite you.':
    'इस चैट के लिए आमंत्रण चाहिए। इसमें शामिल किसी व्यक्ति से आमंत्रण माँगें।',
  'this device': 'यह डिवाइस',
  'Not signed in.': 'साइन इन नहीं है।',
  'Not running in the app.': 'ऐप में नहीं चल रहा।',
  'The app did not open the account.': 'ऐप ने अकाउंट नहीं खोला।',
  'The server answered {status}.': 'सर्वर ने {status} जवाब दिया।',
};
