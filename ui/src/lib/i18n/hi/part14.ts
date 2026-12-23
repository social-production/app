import type { Entry } from '../languages.ts';

export const part14: Record<string, Entry> = {
  'Join Social Production': 'Social Production से जुड़ें',
  'Organise useful work with the people around you.':
    'अपने आस-पास के लोगों के साथ मिलकर उपयोगी काम करें।',
  'Account mode': 'अकाउंट का तरीका',
  'Waiting for your passkey…': 'आपकी पासकी का इंतज़ार है…',
  'Log in with a passkey': 'पासकी से लॉग इन करें',
  'Link with a signed-in device': 'साइन इन किए हुए डिवाइस से लिंक करें',
  'Just looking?': 'बस देखना है?',
  'Keep browsing without an account': 'अकाउंट के बिना देखते रहें',
  Mine: 'मेरी',
  Managers: 'मैनेजर',
  'Holding bodies': 'धारक संस्थाएँ',
  Holders: 'धारक',
  Funds: 'कोष',
  'Everything the network holds. Nothing here is ever sold.':
    'नेटवर्क के पास जो कुछ है, सब यहाँ है। यहाँ कुछ भी कभी बेचा नहीं जाता।',
  'Add your home area to see whether a holding body covers it.':
    'अपने घर का इलाका जोड़ें और देखें कि वहाँ कोई धारक संस्था है या नहीं।',
  'The commons and its funds are held by a non-profit for the place they’re in.':
    'साझा संपत्ति और उसके कोष, जिस जगह के हों वहाँ की एक गैर-लाभकारी संस्था के पास रहते हैं।',
  'Add your home area': 'अपने घर का इलाका जोड़ें',
  'No holding body covers {place} yet.': '{place} के लिए अभी कोई धारक संस्था नहीं है।',
  'No holding body covers your area yet.': 'आपके इलाके के लिए अभी कोई धारक संस्था नहीं है।',
  'The commons and its funds need a non-profit that holds them for the network, so nothing can be added here until one is approved. You can start one: the guide walks you through it.':
    'साझा संपत्ति और उसके कोषों को नेटवर्क की ओर से रखने के लिए एक गैर-लाभकारी संस्था चाहिए, इसलिए जब तक कोई मंज़ूर नहीं होती, यहाँ कुछ जोड़ा नहीं जा सकता। चाहें तो आप खुद एक शुरू करें: गाइड हर कदम पर साथ देगी।',
  'Set up a holding body': 'धारक संस्था बनाएँ',
  'Legal name': 'कानूनी नाम',
  'Legal form': 'कानूनी रूप',
  'Registration number': 'पंजीकरण संख्या',
  'Where it may hold the commons': 'कहाँ की साझा संपत्ति रख सकती है',
  'Country or region codes, comma separated: "AU" for all of Australia, "AU-VIC" for Victoria.':
    'देश या क्षेत्र के कोड, कॉमा से अलग करके: पूरे ऑस्ट्रेलिया के लिए “AU”, विक्टोरिया के लिए “AU-VIC”।',
  'Constitution (link)': 'संविधान (लिंक)',
  'All optional. Shown once the network approves the body. You and any purchaser can change them later on its page.':
    'सब वैकल्पिक हैं। नेटवर्क की मंज़ूरी के बाद दिखेंगे। आप और कोई भी खरीदार इन्हें बाद में संस्था के पेज पर बदल सकते हैं।',
  'You become its founder and first purchaser: shown publicly on its page, and told when a fund is full and the item needs buying.':
    'इसके संस्थापक और पहले खरीदार की भूमिका आपकी होगी: यह इसके पेज पर सबको दिखेगा, और कोष पूरा होने और चीज़ खरीदने की बारी आने पर आपको बताया जाएगा।',
  'On behalf of this body, I sign holding agreement v1 and confirm its clauses are in our constitution.':
    'इस संस्था की ओर से धारक समझौता v1 पर मेरे हस्ताक्षर हैं, और मेरी पुष्टि है कि इसकी धाराएँ हमारे संविधान में हैं।',
  'Send for a network vote': 'नेटवर्क के वोट के लिए भेजें',
  'No holding bodies have applied yet.': 'अभी किसी धारक संस्था ने आवेदन नहीं किया है।',
  'At least 66% of the network supports it. Funds and commons items can be tied to it.':
    'नेटवर्क का कम से कम 66% इसका समर्थन करता है। कोष और साझा चीज़ें इससे जोड़ी जा सकती हैं।',
  'A new application. The whole network votes, like a Platform decision.':
    'नया आवेदन। प्लेटफ़ॉर्म के फ़ैसले की तरह, इस पर पूरा नेटवर्क वोट देता है।',
  'Support fell below 66% for too long. Its commons items stay listed and must move to another approved body in the same jurisdiction.':
    'समर्थन बहुत लंबे समय तक 66% से नीचे रहा। इसकी साझा चीज़ें सूची में बनी रहती हैं और उन्हें उसी अधिकार क्षेत्र की किसी दूसरी मंज़ूर संस्था के पास जाना होगा।',
  'This holding body isn’t listed (yet).': 'यह धारक संस्था सूची में (अभी) नहीं है।',
  '{n}% support · {votes} votes': '{n}% समर्थन · {votes} वोट',
  '{n}% support · {votes} of {q} votes': '{n}% समर्थन · {q} में से {votes} वोट',
  'needs 66%': '66% चाहिए',
  'needs 66% and {q} votes': '66% और {q} वोट चाहिए',
  'Short of support: frozen on {date} unless it gets back to 66%.':
    'समर्थन कम है: अगर यह वापस 66% तक नहीं पहुँचा, तो {date} को फ़्रीज़ हो जाएगी।',
  'Your vote': 'आपका वोट',
  Registration: 'पंजीकरण',
  'May hold in': 'कहाँ रख सकती है',
  Agreement: 'समझौता',
  'v{n} · applied {date}': 'v{n} · {date} को आवेदन',
  Constitution: 'संविधान',
  'Open the commons management project': 'साझा संपत्ति प्रबंधन प्रोजेक्ट खोलें',
  'The network approved this body. Open its project to start recording the commons.':
    'नेटवर्क ने इस संस्था को मंज़ूरी दी। साझा चीज़ें दर्ज करना शुरू करने के लिए इसका प्रोजेक्ट खोलें।',
  'Once the network approves it, a purchaser opens its commons management project.':
    'नेटवर्क की मंज़ूरी के बाद कोई खरीदार इसका साझा संपत्ति प्रबंधन प्रोजेक्ट खोलता है।',
  'Showing {country}, from where you are.': 'आपकी जगह के हिसाब से {country} दिखाया जा रहा है।',
  'No guide for your country yet, so this shows the United States.':
    'आपके देश के लिए अभी गाइड नहीं है, इसलिए यहाँ अमेरिका दिखाया गया है।',
  Country: 'देश',
  'Steps in {country}': '{country} में कदम',
  'General guidance, not legal advice. Have a lawyer check your constitution.':
    'यह सामान्य मार्गदर्शन है, कानूनी सलाह नहीं। अपना संविधान किसी वकील से जँचवाएँ।',
  'The holding agreement, v1': 'धारक समझौता, v1',
  Apply: 'आवेदन करें',
  Insurance: 'बीमा',
  'e.g. Public liability and tools, paid by a fund, renews March':
    'जैसे सार्वजनिक दायित्व और औज़ार, एक कोष से भुगतान, मार्च में नवीनीकरण',
  'None recorded': 'कुछ दर्ज नहीं',
  Change: 'बदलें',
  'Sealed to {n} purchasers.': '{n} खरीदारों के लिए सीलबंद।',
  'Payment key': 'भुगतान कुंजी',
  'A read-only key is sealed to you, so this app can confirm Stripe payments.':
    'सिर्फ़ पढ़ने वाली एक कुंजी आपके लिए सीलबंद है, ताकि यह ऐप Stripe भुगतानों की पुष्टि कर सके।',
  'Paste a restricted key from the body’s Stripe account with one permission, Checkout Sessions: Read. It is sealed to each purchaser; nobody else can read it. Opening a project’s Assets tab on this app then records the paid Stripe donations to its funds.':
    'संस्था के Stripe खाते से एक सीमित कुंजी (restricted key) पेस्ट करें, जिसमें सिर्फ़ एक अनुमति हो, Checkout Sessions: Read। यह हर खरीदार के लिए सीलबंद होती है; और कोई इसे नहीं पढ़ सकता। इसके बाद इस ऐप में किसी प्रोजेक्ट का “साझा संपत्ति” टैब खोलने पर उसके कोषों में आए Stripe दान दर्ज हो जाते हैं।',
  'Restricted key': 'सीमित कुंजी',
  'rk_live_…': 'rk_live_…',
  'Replace the key': 'कुंजी बदलें',
  'Seal the key': 'कुंजी सील करें',
  'Commons management project': 'साझा संपत्ति प्रबंधन प्रोजेक्ट',
  Items: 'चीज़ें',
  'Open the project': 'प्रोजेक्ट खोलें',
  Money: 'पैसा',
  'Every dollar belongs to one fund. No balance is kept.':
    'हर डॉलर किसी एक कोष का है। कोई बैलेंस नहीं रखा जाता।',
  'No funds yet.': 'अभी कोई कोष नहीं।',
  'How to pay': 'भुगतान कैसे करें',
  'No payment details yet.': 'अभी भुगतान की कोई जानकारी नहीं।',
  'Donors see these once the network approves this body.':
    'नेटवर्क की मंज़ूरी के बाद दाताओं को यह दिखेगी।',
  'Money goes straight to the body’s own account. Its purchasers record each payment.':
    'पैसा सीधे संस्था के अपने खाते में जाता है। हर भुगतान इसके खरीदार दर्ज करते हैं।',
  'Change payment options': 'भुगतान के तरीके बदलें',
  'Add payment options': 'भुगतान के तरीके जोड़ें',
  'Purchasers · {n}': 'खरीदार · {n}',
  'They can spend from its bank account. They’re told when a fund is full and buy the item. Any purchaser can add others.':
    'वे इसके बैंक खाते से खर्च कर सकते हैं। कोष पूरा होने पर उन्हें बताया जाता है और वे चीज़ खरीदते हैं। कोई भी खरीदार दूसरों को जोड़ सकता है।',
  founder: 'संस्थापक',
  '{n} purchases': '{n} खरीद',
  'Make founder': 'संस्थापक बनाएँ',
  'Add a purchaser': 'खरीदार जोड़ें',
  '+ Add a purchaser': '+ खरीदार जोड़ें',
  'Remove {name} as a purchaser?': '{name} को खरीदार के काम से हटाएँ?',
  'Make {name} the founder?': '{name} को संस्थापक बनाएँ?',
  'They can no longer spend from the body’s account. The change shows in its history.':
    'अब संस्था के खाते से खर्च करने का अधिकार उनके पास नहीं रहेगा। यह बदलाव इसके इतिहास में दिखेगा।',
  'Only the founder removes purchasers. You stay a purchaser.':
    'खरीदारों को सिर्फ़ संस्थापक हटाते हैं। आपकी खरीदार की भूमिका बनी रहेगी।',
  'You buy for · {n}': 'इनके लिए आप खरीदार हैं · {n}',
  '{n} funds are full and waiting for you': {
    one: '{n} कोष पूरा हो चुका है और आपके इंतज़ार में है',
    other: '{n} कोष पूरे हो चुके हैं और आपके इंतज़ार में हैं',
  },
  'Nothing to buy right now': 'अभी कुछ खरीदना नहीं है',
  'Payment options': 'भुगतान के तरीके',
  '{n} to buy': '{n} खरीदने हैं',
  'Your donations · {n}': 'आपके दान · {n}',
  '{group} · you gave {amount} on {date}': '{group} · आपने {date} को {amount} दिए',
  '{amount} back': '{amount} वापस',
  'Only donations you made with your name show here. A private donation’s donor is sealed so only the holding body can read it, for refunds.':
    'यहाँ सिर्फ़ वे दान दिखते हैं जो आपने अपने नाम से दिए। निजी दान में दाता का नाम सीलबंद रहता है, ताकि रिफ़ंड के लिए सिर्फ़ धारक संस्था उसे पढ़ सके।',
  'for {space}': '{space} के लिए',
  'for me': 'मेरे लिए',
  '{n} days late': '{n} दिन की देरी',
  'Waiting for a vote': 'वोट का इंतज़ार',
  'Only you see this tab. Groups see what they borrowed only on their own Commons tab.':
    'यह टैब सिर्फ़ आपको दिखता है। समूहों को उनकी उधार ली चीज़ें सिर्फ़ उनके अपने “साझा संपत्ति” टैब में दिखती हैं।',
  'Nothing borrowed, bought or given yet. Borrow from the network before buying.':
    'अभी न कुछ उधार लिया, न खरीदा, न दिया। खरीदने से पहले नेटवर्क से उधार लें।',
  '{n} overdue · {name}': '{n} लौटाने में देर · {name}',
  'Your next requests show this as a flag; nothing is blocked.':
    'आपके अगले अनुरोधों पर यह चेतावनी दिखेगी; कुछ रोका नहीं जाता।',
  'Open its hand-over': 'इसका हैंडओवर खोलें',
  'With me · {n}': 'मेरे पास · {n}',
  'Hide past': 'पुराने छिपाएँ',
  'Show past ({n})': 'पुराने दिखाएँ ({n})',
  'Nothing borrowed right now.': 'अभी कुछ उधार नहीं लिया है।',
  'Waiting for a vote · {n}': 'वोट का इंतज़ार · {n}',
  'Search the commons': 'साझा संपत्ति में खोजें',
  'Search {n} items': '{n} चीज़ों में खोजें',
  'All types': 'सभी प्रकार',
  Status: 'स्थिति',
  'Any group': 'कोई भी समूह',
  'Nothing held yet. Things join the commons as gifts or through funds, kept by commons management projects.':
    'अभी यहाँ कुछ नहीं है। चीज़ें दान या कोष के ज़रिए साझा संपत्ति में आती हैं, और साझा संपत्ति प्रबंधन प्रोजेक्ट उनकी देखभाल करते हैं।',
  'Nothing matches. Try another word or filter.':
    'कुछ मेल नहीं खाता। कोई और शब्द या फ़िल्टर आज़माएँ।',
  '{from}–{to} of {n}': '{n} में से {from}–{to}',
  Previous: 'पिछला',
  'No funds under way. Any project can start one from its Commons tab.':
    'अभी कोई कोष नहीं चल रहा। कोई भी प्रोजेक्ट अपने “साझा संपत्ति” टैब से एक शुरू कर सकता है।',
  'Where are its things kept?': 'इसकी चीज़ें कहाँ रखी हैं?',
  'Search the storage place': 'रखने की जगह खोजें',
  'It puts the project on the map, with lines to what it lends and gives.':
    'इससे प्रोजेक्ट मैप पर आता है, और वह जो उधार देता या बाँटता है, उस तक रेखाएँ दिखती हैं।',
  'Where is it shared?': 'इसे कहाँ शेयर किया गया है?',
  today: 'आज',
};
