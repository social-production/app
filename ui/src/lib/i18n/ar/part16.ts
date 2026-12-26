import type { Entry } from '../languages.ts';

export const part16: Record<string, Entry> = {
  'Chat menu': 'قائمة الدردشة',
  'Could not update the chat': 'تعذر تحديث الدردشة',
  'Chat info': 'معلومات الدردشة',
  'Delete chat': 'حذف المحادثة',
  'Could not leave the group.': 'تعذرت مغادرة المجموعة.',
  'Leave this group?': 'مغادرة هذه المجموعة؟',
  "You'll stop getting its messages. You started it, so the longest-standing member takes over managing it. Someone in the group can add you back.":
    'لن تصلك رسائلها بعد الآن. أنت من بدأها، لذا يتولى أقدم عضو فيها إدارتها. ويمكن لأحد أفراد المجموعة إضافتك مرة أخرى.',
  "You'll stop getting its messages. Someone in the group can add you back.":
    'لن تصلك رسائلها بعد الآن. ويمكن لأحد أفراد المجموعة إضافتك مرة أخرى.',
  'Write a message...': 'كتابة رسالة...',
  'No messages yet.': 'لا رسائل بعد.',
  'The message could not be sent.': 'تعذر إرسال الرسالة.',
  'No messages here yet.': 'لا رسائل هنا بعد.',
  'Not sent yet.': 'لم تُرسل بعد.',
  'Direct messages, group chats, and the same project or event chat rooms you already use elsewhere.':
    'الرسائل المباشرة والدردشات الجماعية ودردشات المشاريع والفعاليات نفسها الموجودة في أماكن أخرى من التطبيق.',
  'Messages tabs': 'تبويبات الرسائل',
  Personal: 'شخصية',
  Public: 'عامة',
  "Your chats didn't load": 'لم تُحمَّل دردشاتك',
  'No messages yet': 'لا رسائل بعد',
  'Start a chat with someone you work with.': 'يمكنك بدء دردشة مع شخص تتعاون معه.',
  'New message': 'رسالة جديدة',
  '{n} unread': 'غير مقروءة: {n}',
  'Give the group a name.': 'يلزم إعطاء المجموعة اسمًا.',
  'The group could not be created.': 'تعذر إنشاء المجموعة.',
  'New group': 'مجموعة جديدة',
  'Creating the group…': 'جارٍ إنشاء المجموعة…',
  'Create group': 'إنشاء مجموعة',
  '{n} selected': 'المختارون: {n}',
  'Selected people': 'الأشخاص المختارون',
  'Who would you like to add?': 'من المراد إضافته؟',
  'People could not be loaded.': 'تعذر تحميل الأشخاص.',
  'Nobody else is here yet.': 'لا أحد غيرك هنا بعد.',
  'No public chats yet': 'لا دردشات عامة بعد',
  'Join a project, event or request and its chat shows here, next to everyone taking part.':
    'بعد الانضمام إلى مشروع أو فعالية أو طلب، تظهر دردشته هنا مع كل المشاركين فيه.',
  'Event chat ·': 'دردشة فعالية ·',
  'Meetup chat ·': 'دردشة لقاء ·',
  'Request chat ·': 'دردشة طلب ·',
  'Proposal chat ·': 'دردشة مقترح ·',
  'This project is still loading. Try again in a moment.':
    'لا يزال هذا المشروع قيد التحميل. يُرجى إعادة المحاولة بعد قليل.',
  'Project chat ·': 'دردشة مشروع ·',
  'Message members...': 'رسالة إلى الأعضاء...',
  'Message the project...': 'رسالة إلى المشروع...',
  'No event chat yet.': 'لا دردشة للفعالية بعد.',
  'No project chat yet.': 'لا دردشة للمشروع بعد.',
  'Direct message': 'رسالة مباشرة',
  'Group chat': 'دردشة جماعية',
  'A slice': 'حصة',
  'Light: only your own data. This desktop asks other nodes for the rest.':
    'خفيف: بياناتك فقط. يطلب هذا الحاسوب البقية من عُقد أخرى.',
  'A slice: your own data and a share of every public space, sized automatically.':
    'حصة: بياناتك وجزء من كل مساحة عامة، ويُحدَّد حجمه تلقائيًا.',
  'Everything: a whole copy of every public space and the feed index, so phones nearby can use this desktop.':
    'كل شيء: نسخة كاملة من كل مساحة عامة ومن فهرس الخلاصة، لتستطيع الهواتف القريبة استخدام هذا الحاسوب.',
  'This desktop': 'هذا الحاسوب',
  'Version {v}': 'الإصدار {v}',
  'up to date': 'محدَّث',
  'Updating…': 'جارٍ التحديث…',
  'Update to {v} and restart': 'التحديث إلى {v} وإعادة التشغيل',
  '{used} of {limit} limit': '{used} من الحد {limit}',
  'How much this desktop holds': 'كم يحفظ هذا الحاسوب',
  'Set when the app was started; it can’t be changed here.':
    'تم تحديده عند تشغيل التطبيق؛ ولا يمكن تغييره هنا.',
  'Use at most': 'الحد الأقصى للاستخدام',
  'Your own data and spaces you joined are always kept, whatever the limit.':
    'تُحفظ دائمًا بياناتك والمساحات التي انضممت إليها، مهما كان الحد.',
  'This desktop holds more than your limit. While the network is small, every always-on node keeps a full copy; once there are about 30, each keeps a share inside its limit.':
    'يحفظ هذا الحاسوب أكثر من الحد الذي وضعته. ما دامت الشبكة صغيرة، تحتفظ كل عقدة دائمة التشغيل بنسخة كاملة؛ وعندما يصل عددها إلى نحو 30، تحتفظ كل منها بحصة ضمن حدها.',
  'While the network is small, every always-on node keeps a full copy. Once there are about 30, each keeps a share inside its limit and they spread the rest between them.':
    'ما دامت الشبكة صغيرة، تحتفظ كل عقدة دائمة التشغيل بنسخة كاملة. وعندما يصل عددها إلى نحو 30، تحتفظ كل منها بحصة ضمن حدها وتتوزع البقية فيما بينها.',
  'Restarting…': 'جارٍ إعادة التشغيل…',
  'Save and restart': 'حفظ وإعادة التشغيل',
  'Help the network': 'مساعدة الشبكة',
  'Not running': 'لا يعمل',
  'Run a bootstrap server on this computer, so new people can find the network even if the built-in servers stop. Others must be able to reach it: forward the port on your router (or use a server with its own address), and keep the app open.':
    'يمكن تشغيل خادم بدء على هذا الحاسوب، ليتمكن أشخاص جدد من العثور على الشبكة حتى لو توقفت الخوادم المدمجة. يجب أن يستطيع الآخرون الوصول إليه: يلزم توجيه المنفذ في جهاز الراوتر (أو استخدام خادم له عنوانه الخاص)، وإبقاء التطبيق مفتوحًا.',
  'Running and announced at {url}': 'يعمل ومُعلَن على {url}',
  'Port on this computer': 'المنفذ على هذا الحاسوب',
  'Address other people use': 'العنوان الذي يستخدمه الآخرون',
  'Address other people use, e.g. http://203.0.113.5:8787':
    'العنوان الذي يستخدمه الآخرون، مثال: ⁦http://203.0.113.5:8787⁩',
  'How the network is doing, and what this device holds.': 'حال الشبكة، وما يحفظه هذا الجهاز.',
  'Your account lives on a seed node.': 'حسابك موجود على عقدة بذرة.',
  'Its keys and your chats are kept by the seed’s operator. Move to the app to keep them on your own phone or desktop, and to help hold the network.':
    'مفاتيحه ودردشاتك محفوظة لدى مشغّل عقدة البذرة. الانتقال إلى التطبيق يحفظها على هاتفك أو حاسوبك، ويساعد في حمل الشبكة.',
  'The network’s numbers aren’t available right now.': 'أرقام الشبكة غير متاحة الآن.',
  'This app finds other people through a bootstrap server. It tries yours first, then the built-in list, and uses the first that answers.':
    'يعثر هذا التطبيق على الآخرين من خلال خادم بدء. يجرّب خادمك أولًا، ثم القائمة المدمجة، ويستخدم أول خادم يستجيب.',
  'Your server': 'خادمك',
  None: 'لا يوجد',
  'A community copy of the bootstrap server. Saving restarts the app.':
    'نسخة من خادم البدء يشغّلها المجتمع. الحفظ يعيد تشغيل التطبيق.',
  'Server address': 'عنوان الخادم',
  'Use the built-in list': 'استخدام القائمة المدمجة',
  'Applied. The network is voting on this computer.':
    'تم تقديم الطلب. تصوّت الشبكة الآن على هذا الحاسوب.',
  'The keys aren’t valid JSON.': 'المفاتيح ليست بصيغة JSON صالحة.',
  'Saved. This computer relays from its next start.':
    'تم الحفظ. يبدأ هذا الحاسوب بالترحيل عند تشغيله التالي.',
  'Push relay': 'مُرحِّل الإشعارات',
  'Has keys': 'لديه مفاتيح',
  'Wake people’s phones when their app is closed. Apply first; if the network approves this computer, you’ll be given the relay keys to paste here. Keep it on and online.':
    'إيقاظ هواتف الناس عندما يكون تطبيقهم مغلقًا. يُقدَّم الطلب أولًا؛ وإذا وافقت الشبكة على هذا الحاسوب، تصلك مفاتيح الترحيل لتُلصق هنا. يجب إبقاؤه قيد التشغيل ومتصلًا بالإنترنت.',
  'Relay name': 'اسم المُرحِّل',
  'Where it runs': 'مكان تشغيله',
  'Where it runs, e.g. Melbourne': 'مكان تشغيله، مثال: ملبورن',
  'Relay keys': 'مفاتيح الترحيل',
  'Relay keys (after approval)': 'مفاتيح الترحيل (بعد الموافقة)',
  'Save keys': 'حفظ المفاتيح',
  'Push relays': 'مُرحِّلات الإشعارات',
  'Always-on computers that wake your phone when something arrives while the app is closed. They pass on sealed nudges they can’t read; the network votes on which to trust.':
    'حواسيب دائمة التشغيل توقظ هاتفك عندما يصل شيء والتطبيق مغلق. تمرّر تنبيهات مشفَّرة لا تستطيع قراءتها؛ وتصوّت الشبكة على ما يُوثق به منها.',
  'No relays yet.': 'لا مُرحِّلات بعد.',
  '{area} · the first relay': '{area} · المُرحِّل الأول',
  'Project activity and event invites from your network.':
    'أنشطة المشاريع ودعوات الفعاليات من شبكتك.',
  'Mark all read': 'وضع علامة مقروء على الكل',
  'No notifications yet': 'لا إشعارات بعد',
  'Votes, replies, roles and invites from your projects show up here.':
    'تظهر هنا التصويتات والردود والأدوار والدعوات من مشاريعك.',
  Block: 'حظر',
  'Block {name}?': 'حظر {name}؟',
  'They won’t be told. You can unblock them any time in Settings.':
    'لن يُبلَّغ الشخص بذلك. يمكنك إلغاء الحظر في أي وقت من الإعدادات.',
  'You stop seeing their posts, comments and messages. Spaces they’re in still show; their part is folded away.':
    'لن تظهر لك بعد الآن منشورات هذا الشخص وتعليقاته ورسائله. وتظل المساحات التي يشارك فيها ظاهرة، مع طيّ ما يخصه فيها.',
  'They can’t message you or add you to a chat. Your app turns their invitations away.':
    'لا يستطيع هذا الشخص مراسلتك أو إضافتك إلى دردشة. ويرفض تطبيقك دعواته.',
  'No notifications from anything they do.': 'لا إشعارات عن أي شيء يفعله.',
  'Votes don’t change: theirs still count, and so do yours.':
    'لا تتغير الأصوات: صوته يظل محسوبًا، وصوتك كذلك.',
  'On an open network anyone can read what’s public, so they can still see your public posts and spaces. Blocking keeps them out of your feed and your messages.':
    'في شبكة مفتوحة يمكن لأي شخص قراءة ما هو عام، لذا يظل بإمكان هذا الشخص رؤية منشوراتك ومساحاتك العامة. الحظر يُبعده عن خلاصتك ورسائلك.',
  'Harassing people or posting spam? Mark them or report what they post as well.':
    'هل يضايق الناس أو ينشر محتوى مزعجًا؟ يمكن أيضًا وضع علامة على حسابه أو الإبلاغ عما ينشره.',
  'Re-review open': 'إعادة المراجعة مفتوحة',
  'Bot review open': 'مراجعة البوتات مفتوحة',
  'People are voting on whether this account belongs to a real person. You can keep using the site meanwhile.':
    'يصوّت الناس على ما إذا كان هذا الحساب لشخص حقيقي. يمكنك مواصلة استخدام الموقع في هذه الأثناء.',
  'People are voting on whether this account belongs to a real person.':
    'يصوّت الناس على ما إذا كان هذا الحساب لشخص حقيقي.',
  '{bot} bot · {real} real': 'بوت: {bot} · حقيقي: {real}',
  '{n} of {total} votes': 'الأصوات: {n} من {total}',
  'needs {percent}% bot': 'يلزم {percent}% «بوت»',
  'Closes {date}': 'يُغلق في {date}',
  'Real person': 'شخص حقيقي',
  Bot: 'بوت',
  'Tap the other to change your vote.': 'لتغيير صوتك، يكفي النقر على الخيار الآخر.',
  'Found to be a bot': 'تبيّن أنه بوت',
  'A community review decided this account is a bot, so it is read-only.':
    'قررت مراجعة المجتمع أن هذا الحساب بوت، لذا فهو للقراءة فقط.',
  'Ask for a re-review': 'طلب إعادة المراجعة',
  'You can ask for one re-review from {date}.': 'يمكنك طلب إعادة مراجعة واحدة ابتداءً من {date}.',
  'Edit profile': 'تعديل الملف الشخصي',
  'Change cover': 'تغيير الغلاف',
  'Add a cover': 'إضافة غلاف',
  'Cover photo': 'صورة الغلاف',
  'Profile photo': 'صورة الملف الشخصي',
};
