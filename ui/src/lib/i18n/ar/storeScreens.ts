import type { Entry } from '../languages.ts';

/** Privacy policy, child safety rules, joining at 18 and deleting an account (docs/mockups/store-ready.html). */
export const storeScreens: Record<string, Entry> = {
  'A copy of everything public. For people who use the website also: their private chats, when they signed up and were last active, their passkeys (the public half), and what each browser says it is. For people who allow notifications: an address for each device.':
    'نسخة من كل ما هو عام. ولمن يستخدمون الموقع أيضًا: دردشاتهم الخاصة، ووقت إنشاء حساباتهم وآخر نشاط لهم، ومفاتيح المرور الخاصة بهم (الجزء العام منها)، وما يعرّف به كل متصفح نفسه. ولمن يسمحون بالإشعارات: عنوان لكل جهاز.',
  'A place you search for, or the spot to be named, goes to OpenStreetMap’s Nominatim service. The map’s pictures come from CARTO or MapLibre, who see your internet address and which part of the map you look at.':
    'المكان الذي تبحث عنه، أو الموضع المطلوب معرفة اسمه، يُرسل إلى خدمة Nominatim التابعة لـ OpenStreetMap. وتأتي صور الخريطة من CARTO أو MapLibre، ويمكنهما رؤية عنوان الإنترنت الخاص بك والجزء الذي تعرضه من الخريطة.',
  Age: 'العمر',
  'Any sexual content involving someone under 18, also when it is drawn or made by a computer. Approaching a child sexually, or asking a child for pictures. Threatening a child with pictures. Sharing where to find such material.':
    'أي محتوى جنسي يتعلق بشخص دون 18 عامًا، حتى إن كان مرسومًا أو من صنع الحاسوب. التقرّب من طفل لغرض جنسي، أو طلب صور من طفل. تهديد طفل بصور. نشر أماكن وجود مثل هذه المواد.',
  'Anyone can read these, also without an account, with your username on them: your profile; public projects, events, requests, posts, comments and project chats, with their photos, files and places; your votes, ratings and roles; who you follow and vouch for; reports you make about public posts; what you borrow or give in the commons; and donations, unless you give privately.':
    'يمكن لأي شخص قراءة ما يلي، حتى من دون حساب، ومعه اسم المستخدم الخاص بك: ملفك الشخصي؛ والمشاريع والفعاليات والطلبات والمنشورات والتعليقات ودردشات المشاريع العامة، بما فيها من صور وملفات وأماكن؛ وأصواتك وتقييماتك وأدوارك؛ ومن تتابعهم ومن تزكّيهم؛ وبلاغاتك عن المنشورات العامة؛ وما تستعيره أو تقدّمه في الموارد المشتركة؛ والتبرعات، إلا إذا كان تبرعك خاصًا.',
  'Anyone on the network can see that one account invited another, but not to what. Anyone in a chat can save a copy of it.':
    'يمكن لأي شخص على الشبكة أن يرى أن حسابًا دعا حسابًا آخر، لكن ليس إلى ماذا دعاه. ويمكن لأي شخص في الدردشة حفظ نسخة منها.',
  'Block them. You can also report a message in the chat.':
    'يمكنك حظر هذا الشخص. ويمكنك أيضًا الإبلاغ عن رسالة في الدردشة.',
  'Call the police first. In Australia the number is 000.':
    'يجب الاتصال بالشرطة أولًا. الرقم في أستراليا هو 000.',
  'Camera, microphone and files': 'الكاميرا والميكروفون والملفات',
  'Changes to this policy are posted here.': 'تُنشر التغييرات على هذه السياسة هنا.',
  'Child safety rules': 'قواعد سلامة الأطفال',
  'Choose it below on their profile, tap ⋮, then Report.':
    'يمكنك اختياره أدناه في الملف الشخصي لصاحبه، ثم الضغط على ⋮، ثم «إبلاغ».',
  'Close my account anyway': 'إغلاق حسابي على أي حال',
  'Closing your account': 'إغلاق حسابك',
  'Computers in the network connect to each other, so the ones yours connects to can see your internet address. When you open the feed, search or look at the map, computers of other members or the seed answer, and get your search words or the place you are looking at.':
    'تتصل الحواسيب في الشبكة بعضها ببعض، لذلك يمكن للحواسيب التي يتصل بها حاسوبك رؤية عنوان الإنترنت الخاص بك. وعند فتح الخلاصة أو البحث أو تصفّح الخريطة، تجيبك حواسيب أعضاء آخرين أو عقدة البذرة، وتصلها كلمات بحثك أو المكان الذي تعرضه.',
  'Copies on other people’s devices can’t be called back, so telling the police matters.':
    'لا يمكن استرجاع النسخ الموجودة على أجهزة الآخرين، ولهذا فإن إبلاغ الشرطة مهم.',
  'Copies on other people’s devices. Nobody can call those back.':
    'النسخ الموجودة على أجهزة الآخرين. لا أحد يستطيع استرجاعها.',
  'Could not delete this account.': 'تعذّر حذف هذا الحساب.',
  'Delete your account any time in Settings. Your profile and your own posts go with it.':
    'يمكنك حذف حسابك في أي وقت من الإعدادات. ويُحذف معه ملفك الشخصي ومنشوراتك.',
  'Deleted account': 'حساب محذوف',
  'Deleting your account': 'جارٍ حذف حسابك',
  'Direct messages, groups, private communities and private events are held only by their members’ devices, and are encrypted while they travel.':
    'الرسائل المباشرة والمجموعات والمجتمعات الخاصة والفعاليات الخاصة لا تُحفظ إلا على أجهزة أعضائها، وتكون مشفّرة أثناء انتقالها.',
  'Donations go to a legal organisation that the network approved, through its own payment page or bank account. We never receive the money or see your card. The amount is public, and so is your name unless you give privately.':
    'تذهب التبرعات إلى مؤسسة ذات صفة قانونية وافقت عليها الشبكة، عبر صفحة الدفع أو الحساب المصرفي الخاصين بها. نحن لا نستلم المال أبدًا ولا نرى بطاقتك. المبلغ علني، وكذلك اسمك إلا إذا كان تبرعك خاصًا.',
  'Don’t share it, not even to warn others. Tap ⋮ on it, then Report. Then write to {contact} and say where it is, without sending the material itself.':
    'لا تجوز مشاركته، ولا حتى لتحذير الآخرين. اضغط على ⋮ بجانبه، ثم «إبلاغ». وبعد ذلك اكتب إلى {contact} واذكر مكان وجوده، من دون إرسال المادة نفسها.',
  'Emptying your profile': 'جارٍ إفراغ ملفك الشخصي',
  'For good. Here is exactly what goes and what stays.': 'نهائيًا. إليك بالضبط ما يُحذف وما يبقى.',
  'I am 18 or older': 'عمري 18 عامًا أو أكثر',
  'If a child is in danger now': 'إذا كان هناك طفل في خطر الآن',
  'If you have lost your 24 words and are signed in nowhere, nobody can delete the account for you, because nobody else has the key.':
    'إذا فقدت كلماتك الـ24 ولم تكن قد سجّلت الدخول في أي مكان، فلا أحد يستطيع حذف الحساب نيابةً عنك، لأن المفتاح ليس لدى أحد غيرك.',
  'If you see it': 'إذا رأيت ذلك',
  'In Settings, under Account, choose Delete account. Your profile is emptied, your posts, threads and comments are taken down, and the account is closed for good. If you used the website, the seed deletes your private chats and sign-in records 30 days later.':
    'في الإعدادات، ضمن «الحساب»، اختر «حذف الحساب». يُفرَّغ ملفك الشخصي، وتُزال منشوراتك ونقاشاتك وتعليقاتك، ويُغلق الحساب نهائيًا. وإذا كنت قد استخدمت الموقع، فستحذف عقدة البذرة دردشاتك الخاصة وسجلات تسجيل الدخول بعد 30 يومًا من ذلك.',
  'In a call, the other person’s device can see your internet address, and a Google server helps the two devices find each other.':
    'أثناء المكالمة، يمكن لجهاز الطرف الآخر رؤية عنوان الإنترنت الخاص بك، ويساعد خادم من Google الجهازين على العثور أحدهما على الآخر.',
  'Calls use a relay, a computer in the network that passes the sound on. It sees the internet addresses of both devices but can’t hear the call. “Only call directly” in Settings keeps your calls away from relays.':
    'تستخدم المكالمات مُرحِّلًا، وهو حاسوب في الشبكة ينقل الصوت. يرى عنوانَي الإنترنت للجهازين، لكنه لا يستطيع سماع المكالمة. مع تفعيل «الاتصال المباشر فقط» في الإعدادات لا تمر مكالماتك عبر أي مُرحِّل.',
  'In the apps, each device makes a key of its own and keeps it. On the website, the seed runs one device of your account for you and holds its key.':
    'في التطبيقات، ينشئ كل جهاز مفتاحًا خاصًا به ويحتفظ به. أما على الموقع، فتشغّل عقدة البذرة جهازًا واحدًا من أجهزة حسابك نيابةً عنك وتحتفظ بمفتاحه.',
  'It isn’t a real person': 'ليس شخصًا حقيقيًا',
  'Its letters (fonts) come from Google, which sees your internet address. Your sign-in, settings and drafts are kept in your browser. There are no advertising or tracking cookies.':
    'تأتي حروفه (الخطوط) من Google، التي ترى عنوان الإنترنت الخاص بك. ويُحفظ تسجيل دخولك وإعداداتك ومسوداتك في متصفحك. ولا توجد ملفات تعريف ارتباط للإعلانات أو التتبّع.',
  'Keep the app open. If it closes, it carries on when you open it again.':
    'يجب إبقاء التطبيق مفتوحًا. إذا أُغلق، فسيُستكمل ذلك عند فتحه مجددًا.',
  'Last updated: {date}. Operator: {name}. Contact: {contact}.':
    'آخر تحديث: {date}. المشغّل: {name}. للتواصل: {contact}.',
  'Mark the account as a bot. Members review it.':
    'يمكنك وضع علامة «بوت» على الحساب. ويراجعه الأعضاء.',
  'Messages or calls to me': 'رسائل أو مكالمات موجّهة إليّ',
  'Never allowed': 'ممنوع دائمًا',
  'Not possible right now.': 'غير ممكن الآن.',
  'Only if you allow them, your device gets an address from Google, your UnifiedPush app or your browser’s maker, and gives it to the seed and up to two other computers that members approved. When you turn notifications off, sign out or delete your account, the address is taken back.':
    'فقط إذا سمحت بها، يحصل جهازك على عنوان من Google أو من تطبيق UnifiedPush لديك أو من الشركة المطوّرة لمتصفحك، ويعطيه لعقدة البذرة ولحاسوبين آخرين على الأكثر وافق عليهما الأعضاء. وعند إيقاف الإشعارات أو تسجيل الخروج أو حذف حسابك، يُسحب العنوان.',
  'Other people’s devices keep copies of all this. You can edit or delete a post, and the app then stops showing it, but the record stays on the network.':
    'تحتفظ أجهزة الآخرين بنسخ من كل هذا. يمكنك تعديل منشور أو حذفه، فيتوقف التطبيق عن عرضه، لكن السجل يبقى على الشبكة.',
  Payments: 'المدفوعات',
  'Privacy policy': 'سياسة الخصوصية',
  'Projects, events and requests you started stay, without your name, and so do your votes and the messages you sent to others. Other people’s devices may keep copies of what was public, and nobody can call those back.':
    'تبقى المشاريع والفعاليات والطلبات التي بدأتها، من دون اسمك، وكذلك أصواتك والرسائل التي أرسلتها إلى الآخرين. وقد تحتفظ أجهزة الآخرين بنسخ مما كان عامًا، ولا أحد يستطيع استرجاعها.',
  'Projects, events and requests you started, and your votes, under the name “Deleted account”. Other people take part in them.':
    'المشاريع والفعاليات والطلبات التي بدأتها، وأصواتك، تحت الاسم «حساب محذوف». فهناك آخرون يشاركون فيها.',
  'Public things are public for good. We don’t sell data, show ads, or use analytics or tracking.':
    'ما هو عام يبقى عامًا إلى الأبد. نحن لا نبيع البيانات، ولا نعرض إعلانات، ولا نستخدم أدوات تحليل أو تتبّع.',
  'Public too are technical records the network needs: your public key and one for each of your devices, that you were active (at most once an hour), and your app’s version and storage setting.':
    'السجلات التقنية التي تحتاجها الشبكة عامة أيضًا: مفتاحك العام ومفتاح عام لكل جهاز من أجهزتك، وأنك كنت نشطًا (مرة واحدة في الساعة على الأكثر)، وإصدار تطبيقك وإعداد التخزين فيه.',
  'Report {name}': 'إبلاغ عن {name}',
  'Rules and privacy': 'القواعد والخصوصية',
  'Sexual content involving children, scams, and anything else that is against the law.':
    'المحتوى الجنسي المتعلق بالأطفال، والاحتيال، وأي شيء آخر مخالف للقانون.',
  'Signing out': 'جارٍ تسجيل الخروج',
  'Social Production is a peer-to-peer network. What you publish is stored by the computers taking part, including yours. The operator runs the website and one server that is always on, the seed.':
    'Social Production شبكة من نظير إلى نظير. ما تنشره يُحفظ على الحواسيب المشاركة فيها، ومنها حاسوبك. ويدير المشغّل الموقع وخادمًا واحدًا يعمل دائمًا، هو عقدة البذرة.',
  'Social Production is for people aged 18 and over. Everyone confirms this when they join.':
    'Social Production مخصّص لمن بلغوا 18 عامًا أو أكثر. ويؤكد الجميع ذلك عند الانضمام.',
  'Something they wrote or posted': 'شيء كتبه هذا الشخص أو نشره',
  'Taking down your posts and comments': 'جارٍ إزالة منشوراتك وتعليقاتك',
  'The app asks where you are only when you tap to use it, and only roughly. It never follows you or asks in the background.':
    'لا يسأل التطبيق عن موقعك إلا عندما تضغط لاستخدامه، وبشكل تقريبي فقط. ولا يتتبّعك أبدًا ولا يسأل في الخلفية.',
  'The camera is used only to scan QR codes, and the microphone only in calls, which are encrypted and never recorded. Only the photos and files you choose are used. Photos are made smaller first, which removes the location a camera may have saved in them. Other files are sent as they are.':
    'لا تُستخدم الكاميرا إلا لمسح رموز QR، ولا الميكروفون إلا في المكالمات، وهي مشفّرة ولا تُسجَّل أبدًا. ولا تُستخدم إلا الصور والملفات التي تختارها. تُصغَّر الصور أولًا، وهذا يزيل الموقع الذي قد تكون الكاميرا حفظته فيها. أما الملفات الأخرى فتُرسل كما هي.',
  'The short version': 'باختصار',
  'Their name, picture or bio, or something illegal':
    'الاسم أو الصورة أو النبذة، أو شيء مخالف للقانون',
  'There is one exception. If a member uses the website, the seed holds that member’s copy, and the operator would technically be able to read it. [We don’t: to be confirmed.]':
    'هناك استثناء واحد. إذا كان أحد الأعضاء يستخدم الموقع، فإن عقدة البذرة تحتفظ بنسخة ذلك العضو، ويمكن للمشغّل من الناحية التقنية قراءتها. [نحن لا نفعل ذلك: بانتظار التأكيد.]',
  'This account was deleted. Its votes, and projects others are in, stay.':
    'حُذف هذا الحساب. وتبقى أصواته والمشاريع التي يشارك فيها آخرون.',
  'What a notification says is sealed so that only your device can open it, and the seed if you use the website. Those in between see that something was sent to your device, and by which account.':
    'يُغلَق محتوى الإشعار بحيث لا يستطيع فتحه إلا جهازك، وكذلك عقدة البذرة إذا كنت تستخدم الموقع. أما الجهات الوسيطة فترى أن شيئًا أُرسل إلى جهازك، والحساب الذي أرسله.',
  'What is it about?': 'ما موضوع البلاغ؟',
  'What is private': 'ما هو خاص',
  'What is public': 'ما هو عام',
  'What other computers can see': 'ما يمكن أن تراه الحواسيب الأخرى',
  'What the seed keeps': 'ما تحتفظ به عقدة البذرة',
  'What we do': 'ما نفعله',
  'Who to contact': 'جهة التواصل',
  'Write to {contact}. If someone is in danger now, call the police first.':
    'للتواصل، اكتب إلى {contact}. وإذا كان هناك من هو في خطر الآن، فيجب الاتصال بالشرطة أولًا.',
  'You blocked them. You can also report a message in the chat.':
    'لقد حظرت هذا الشخص. ويمكنك أيضًا الإبلاغ عن رسالة في الدردشة.',
  'You can see and change what you published in the app, and save a copy of your chats in Settings. For anything the seed holds, or to complain, write to {contact}. We answer within [30 days]. In Australia you can also turn to the Office of the Australian Information Commissioner (oaic.gov.au).':
    'يمكنك رؤية ما نشرته وتغييره في التطبيق، وحفظ نسخة من دردشاتك من الإعدادات. ولأي شيء تحتفظ به عقدة البذرة، أو لتقديم شكوى، اكتب إلى {contact}. نردّ خلال [30 يومًا]. وفي أستراليا يمكنك أيضًا اللجوء إلى مكتب مفوّض المعلومات الأسترالي (oaic.gov.au).',
  'You marked this account as a bot.': 'لقد وضعت علامة «بوت» على هذا الحساب.',
  'Your account': 'حسابك',
  'Your account is made from 24 words. There is no email address, phone number or password, and nobody can reset it for you.':
    'يُنشأ حسابك من 24 كلمة. لا يوجد عنوان بريد إلكتروني ولا رقم هاتف ولا كلمة مرور، ولا أحد يستطيع إعادة تعيينه لك.',
  'Your account, for good: nobody, you included, can sign in or post as you again.':
    'حسابك، نهائيًا: لن يستطيع أحد، ولا حتى أنت، تسجيل الدخول أو النشر باسمك مجددًا.',
  'Your default place stays on your device. A place you add to something public is public.':
    'يبقى مكانك الافتراضي على جهازك. أما المكان الذي تضيفه إلى شيء عام فهو عام.',
  'Your internet address is kept in memory only, for at most a day, to limit sign-ups and searches. The hosting company may keep connection logs of its own. The servers are in {country}.':
    'يُحفظ عنوان الإنترنت الخاص بك في الذاكرة المؤقتة فقط، ليوم واحد على الأكثر، للحد من عمليات إنشاء الحسابات والبحث. وقد تحتفظ شركة الاستضافة بسجلات اتصال خاصة بها. وتوجد الخوادم في {country}.',
  'Your name, pictures, bio and area.': 'اسمك وصورك ونبذتك ومنطقتك.',
  'Your public posts, threads and comments, from every page of the app.':
    'منشوراتك ونقاشاتك وتعليقاتك العامة، من كل صفحات التطبيق.',
  'Your rights': 'حقوقك',
  '[We remove what we can from our own server and from view in the app, and report it to the authorities as the law requires.]':
    '[نزيل ما نستطيع إزالته من خادمنا ومن العرض في التطبيق، ونبلّغ السلطات به وفق ما يقتضيه القانون.]',
  '{done} of {total}': '{done} من {total}',
  '{n} couldn’t be taken down: the places they are in aren’t answering now. Once your account is closed, nobody can take them down.':
    'تعذّرت إزالة {n} منها: الأماكن الموجودة فيها لا تستجيب الآن. وبعد إغلاق حسابك، لن يستطيع أحد إزالتها.',
  'Choose Child abuse as the reason. Moderators are then told straight away, except about private chats, which they can’t see.':
    'اختر «إساءة إلى طفل» سببًا للبلاغ. عندها يُبلَّغ المشرفون فورًا، إلا في الدردشات الخاصة التي لا يستطيعون رؤيتها.',
};
