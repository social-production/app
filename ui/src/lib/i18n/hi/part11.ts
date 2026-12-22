import type { Entry } from '../languages.ts';

export const part11: Record<string, Entry> = {
  '{name} mentioned you in a chat.': '{name} ने एक चैट में आपका ज़िक्र किया।',
  '{name} mentioned you in {title}.': '{name} ने {title} में आपका ज़िक्र किया।',
  'New follower': 'नया फ़ॉलोअर',
  'Follow request': 'फ़ॉलो अनुरोध',
  'started following you.': 'ने आपको फ़ॉलो करना शुरू किया।',
  'requested to follow you.': 'ने आपको फ़ॉलो करने का अनुरोध भेजा।',
  'Follow request accepted': 'फ़ॉलो अनुरोध स्वीकार हुआ',
  'accepted your follow request.': 'ने आपका फ़ॉलो अनुरोध स्वीकार किया।',
  'A Stripe link starts with https://buy.stripe.com/':
    'Stripe लिंक https://buy.stripe.com/ से शुरू होता है',
  'A PayPal link starts with https://paypal.me/ or https://www.paypal.com/':
    'PayPal लिंक https://paypal.me/ या https://www.paypal.com/ से शुरू होता है',
  'A payment page link starts with https://': 'भुगतान पेज का लिंक https:// से शुरू होता है',
  'All payment details together fit in 500 characters.':
    'भुगतान की सारी जानकारी मिलाकर 500 अक्षरों में आनी चाहिए।',
  'Pay by card (Stripe)': 'कार्ड से भुगतान करें (Stripe)',
  'Pay with PayPal': 'PayPal से भुगतान करें',
  'Pay on its payment page': 'इसके भुगतान पेज पर भुगतान करें',
  '{a} and {b}': '{a} और {b}',
  '{names} and {more} more': '{names} और {more} अन्य',
  'Define what this project should achieve and how strongly members care about each value.':
    'तय करें कि इस प्रोजेक्ट से क्या हासिल होना चाहिए और सदस्यों के लिए हर मूल्य कितना मायने रखता है।',
  'Turn agreed values into a concrete production or operations plan.':
    'तय मूल्यों को उत्पादन या संचालन की ठोस योजना में बदलें।',
  'Decide how outputs reach the people who need them.':
    'तय करें कि बनी चीज़ें उन लोगों तक कैसे पहुँचेंगी जिन्हें उनकी ज़रूरत है।',
  'Prepare inventory, materials, and acquisition steps before execution.':
    'काम शुरू करने से पहले सामान, सामग्री और उन्हें जुटाने के कदम तैयार करें।',
  'Make it together, then share what’s made: plan sessions, register what was produced, and hand it out.':
    'साथ मिलकर बनाएँ, फिर जो बना उसे बाँटें: काम के सत्र तय करें, जो बना उसे दर्ज करें और लोगों में बाँटें।',
  'Confirm execution is complete and ready for final closure.':
    'पुष्टि करें कि काम पूरा हो गया है और इसे बंद किया जा सकता है।',
  'The project has finished its lifecycle and is archived for reference.':
    'यह प्रोजेक्ट पूरा हो चुका है और जानकारी के लिए सहेजा गया है।',
  'Define how the service will operate day to day.': 'तय करें कि सेवा रोज़ कैसे चलेगी।',
  'Decide who can access the service and under what conditions.':
    'तय करें कि सेवा कौन ले सकता है और किन शर्तों पर।',
  'Run the service: anyone can ask for help in Requests, and members plan each request into a session.':
    'सेवा चलाएँ: कोई भी “अनुरोध” में मदद माँग सकता है, और सदस्य हर अनुरोध के लिए एक सत्र तय करते हैं।',
  'One person offers this service.': 'यह सेवा एक व्यक्ति देता है।',
  'This personal service is closed and no longer takes requests.':
    'यह व्यक्तिगत सेवा बंद हो चुकी है और अब अनुरोध नहीं लेती।',
  'Gather interest and name the values this should serve.':
    'लोगों की रुचि जानें और वे मूल्य बताएँ जिन पर इसे चलना चाहिए।',
  'The leading plan decides what this becomes: a project, a service or an event.':
    'सबसे आगे चल रही योजना तय करती है कि यह क्या बनेगा: प्रोजेक्ट, सेवा या कार्यक्रम।',
  'Gather interest and define the values this event should optimize for.':
    'लोगों की रुचि जानें और वे मूल्य तय करें जिन पर यह कार्यक्रम खरा उतरना चाहिए।',
  'Propose schedules, locations, and staged plans for the event.':
    'कार्यक्रम के लिए समय-सारणी, जगहें और पड़ावों वाली योजनाएँ प्रस्तावित करें।',
  'Run scheduled event activities and fill roles.':
    'कार्यक्रम की तय गतिविधियाँ चलाएँ और भूमिकाएँ भरें।',
  'The event has ended; outcomes and history remain visible.':
    'कार्यक्रम खत्म हो गया है; नतीजे और इतिहास दिखते रहेंगे।',
  'Meet up: every session is on the calendar, so join one or add the next.':
    'मिलें-जुलें: हर सत्र कैलेंडर में है, तो किसी से जुड़ें या अगला जोड़ें।',
  'Build it together: plan work sessions, open pull requests and merge them.':
    'साथ मिलकर बनाएँ: काम के सत्र तय करें, पुल रिक्वेस्ट खोलें और उन्हें मर्ज करें।',
  'Look after the assets: record gifts, run funds and lend things out.':
    'साझा चीज़ों की देखभाल करें: दान में मिली चीज़ें दर्ज करें, कोष चलाएँ और चीज़ें उधार दें।',
  'Current phase': 'मौजूदा चरण',
  Upcoming: 'आने वाला',
  Complete: 'पूरा',
  'Planning cannot advance until a plan clears quorum and approval.':
    'जब तक किसी योजना को कोरम और मंज़ूरी नहीं मिलती, योजना चरण आगे नहीं बढ़ सकता।',
  'distribution or access plan': 'वितरण या पहुँच योजना',
  'production or operations plan': 'उत्पादन या संचालन योजना',
  'This project needs an approved {kind} before it can advance.':
    'आगे बढ़ने से पहले इस प्रोजेक्ट को एक मंज़ूर {kind} चाहिए।',
  'A {kind} is waiting on quorum before this project can advance.':
    'इस प्रोजेक्ट के आगे बढ़ने से पहले एक {kind} को कोरम का इंतज़ार है।',
  'Check it, then send it to a vote': 'इसे जाँचें, फिर वोट के लिए भेजें',
  'What support does it answer?': 'यह किस समर्थन पर खरी उतरती है?',
  'Say how this plan meets the support people have shown, and what gap remains.':
    'बताएँ कि यह योजना लोगों के दिखाए समर्थन को कैसे पूरा करती है, और क्या कमी रह जाती है।',
  'What are the stages?': 'पड़ाव कौन-से हैं?',
  'Each stage gets a title and what happens in it. Hold ⠿ to reorder.':
    'हर पड़ाव का एक नाम और उसमें क्या होगा, यह लिखें। क्रम बदलने के लिए ⠿ दबाए रखें।',
  'Which date should the event use?': 'कार्यक्रम किस तारीख को होना चाहिए?',
  'What date range should the event cover?': 'कार्यक्रम किन तारीखों तक चलना चाहिए?',
  'What are the start and finish times?': 'शुरू और खत्म होने का समय क्या है?',
  'Marked plan days become the days where activity can be scheduled from the calendar.':
    'योजना में चिह्नित दिनों पर कैलेंडर से गतिविधियाँ तय की जा सकेंगी।',
  'What is this plan called, and what does it do?': 'इस योजना का नाम क्या है, और यह क्या करती है?',
  'A clear title, and what will happen.': 'साफ़ नाम, और क्या होगा।',
  'One day, or several days in a row.': 'एक दिन, या लगातार कई दिन।',
  'Where will this event happen?': 'यह कार्यक्रम कहाँ होगा?',
  'What is this meetup called, and what happens?':
    'इस मीटअप का नाम क्या है, और इसमें क्या होता है?',
  'A clear title, and what people do when they meet.': 'साफ़ नाम, और मिलने पर लोग क्या करते हैं।',
  'Members add each session as an activity, and people sign up to the ones they come to.':
    'सदस्य हर सत्र को गतिविधि के रूप में जोड़ते हैं, और लोग जिनमें आना हो उनमें नाम लिखाते हैं।',
  'Where do you meet?': 'मिलने की जगह कौन-सी है?',
  'What is this plan called, and what does it deliver?':
    'इस योजना का नाम क्या है, और यह क्या पहुँचाती है?',
  'A clear title, and how people will get what is made.':
    'साफ़ नाम, और लोगों को बनी हुई चीज़ें कैसे मिलेंगी।',
  'A clear title, and what will be made and how.': 'साफ़ नाम, और क्या बनेगा और कैसे।',
  'Where will distribution or access happen?': 'वितरण कहाँ होगा या लोग सेवा कहाँ लेंगे?',
  'This can be the same address as the production plan location.':
    'यह उत्पादन योजना वाली जगह का ही पता हो सकता है।',
  'What type of production plan is this?': 'यह किस तरह की उत्पादन योजना है?',
  'Where will production or operations happen?': 'उत्पादन या संचालन कहाँ होगा?',
  'Choose the primary project or production site.': 'प्रोजेक्ट या उत्पादन की मुख्य जगह चुनें।',
  'What is the official repository URL?': 'आधिकारिक रिपॉज़िटरी का URL क्या है?',
  'Link a public repository under AGPL v3. Assessors need a place they can verify, and the license keeps the software in the commons.':
    'AGPL v3 के तहत कोई सार्वजनिक रिपॉज़िटरी लिंक करें। आकलन करने वालों को ऐसी जगह चाहिए जिसे वे जाँच सकें, और यह लाइसेंस सॉफ़्टवेयर को साझा संपत्ति में बनाए रखता है।',
  'Will this service take requests?': 'क्या यह सेवा अनुरोध लेगी?',
  'People outside the service can ask it for something. Members can change this later by a vote.':
    'सेवा से बाहर के लोग इससे कुछ माँग सकते हैं। सदस्य इसे बाद में वोट से बदल सकते हैं।',
  'Plan became leading': 'योजना सबसे आगे पहुँची',
  'A vote passed and your plan is now leading.': 'एक वोट पास हुआ और आपकी योजना अब सबसे आगे है।',
  'A vote passed and your event plan is now leading.':
    'एक वोट पास हुआ और आपकी कार्यक्रम योजना अब सबसे आगे है।',
  'From {day}': '{day} से',
  'Until {day}': '{day} तक',
  '{n} stages': { one: '{n} पड़ाव', other: '{n} पड़ाव' },
  'production plan': 'उत्पादन योजना',
  'distribution plan': 'वितरण योजना',
  'operations plan': 'संचालन योजना',
  'access plan': 'पहुँच योजना',
  'event plan': 'कार्यक्रम योजना',
  Standard: 'सामान्य',
  Software: 'सॉफ़्टवेयर',
  'Commons management': 'साझा संपत्ति प्रबंधन',
  project: 'प्रोजेक्ट',
  service: 'सेवा',
  'Standard {noun}': 'सामान्य {noun}',
  'Software {noun}': 'सॉफ़्टवेयर {noun}',
  'Build or produce something new. Makes this a project.':
    'कुछ नया बनाएँ या उपजाएँ। इससे यह प्रोजेक्ट बनता है।',
  'a project': 'प्रोजेक्ट',
  'Operations plan': 'संचालन योजना',
  'Run or maintain something in use. Makes this a service.':
    'जो चीज़ इस्तेमाल में है उसे चलाएँ या उसका रखरखाव करें। इससे यह सेवा बनती है।',
  'a service': 'सेवा',
  'Event plan': 'कार्यक्रम योजना',
  'Happens on a set date or dates. Makes this a public event.':
    'तय तारीख या तारीखों पर होता है। इससे यह सार्वजनिक कार्यक्रम बनता है।',
  'a public event': 'सार्वजनिक कार्यक्रम',
  'Meetup plan': 'मीटअप योजना',
  'Meets regularly or whenever; members add sessions. Makes this a meetup.':
    'लोग नियमित रूप से या जब चाहें मिलते हैं; सत्र सदस्य जोड़ते हैं। इससे यह मीटअप बनता है।',
  'a meetup': 'मीटअप',
  'makes this {kind}': 'इसे {kind} बनाती है',
  'Not really': 'खास नहीं',
  Unsure: 'पक्का नहीं',
  Mostly: 'ज़्यादातर',
  'Yes, fully': 'हाँ, पूरी तरह',
  Clarity: 'स्पष्टता',
  'Clear what and why?': 'क्या और क्यों, साफ़ है?',
  Achievable: 'संभव',
  'Realistically achievable?': 'क्या यह सच में हो सकता है?',
  Timing: 'समय',
  'Timing realistic?': 'क्या समय व्यावहारिक है?',
  'Place appropriate and accessible?': 'क्या जगह सही है और वहाँ पहुँचना आसान है?',
  Approach: 'तरीका',
  'Production approach appropriate?': 'क्या उत्पादन का तरीका सही है?',
  'Repository clear enough?': 'क्या रिपॉज़िटरी काफ़ी स्पष्ट है?',
  Access: 'पहुँच',
  'Access and requests appropriate?': 'क्या पहुँच और अनुरोध का तरीका सही है?',
  'Shared value': 'साझा मूल्य',
  'How well does it satisfy "{value}"?': 'यह “{value}” पर कितना खरा उतरता है?',
  'Not rated': 'रेट नहीं किया गया',
  Leading: 'सबसे आगे',
  Tied: 'बराबरी पर',
  '{percent}% approved · {yes} yes · {no} no': '{percent}% मंज़ूरी · {yes} हाँ · {no} ना',
  'Activity here is for direct mutual use only. Do not charge fees, sell outputs, gate participation with money, or use this to earn income.':
    'यहाँ की गतिविधि सिर्फ़ सीधे आपसी इस्तेमाल के लिए है। शुल्क न लें, बनी चीज़ें न बेचें, हिस्सा लेने के लिए पैसे की शर्त न रखें, और इससे कमाई न करें।',
  'Projects and services on Social Production are for direct community use. Nothing produced or offered may be sold, and pooled costs cover materials only — not profit.':
    'Social Production पर प्रोजेक्ट और सेवाएँ समुदाय के सीधे इस्तेमाल के लिए हैं। यहाँ बनाई या दी गई कोई भी चीज़ बेची नहीं जा सकती, और मिलकर उठाया गया खर्च सिर्फ़ सामग्री के लिए होता है — मुनाफ़े के लिए नहीं।',
  'Events must stay free to join. Do not plan ticket sales, paid entry, or paid facilitation through this platform.':
    'कार्यक्रमों में जुड़ना हमेशा मुफ़्त होना चाहिए। इस प्लेटफ़ॉर्म से टिकट बेचने, पैसे लेकर प्रवेश देने या पैसे लेकर संचालन करने की योजना न बनाएँ।',
};
