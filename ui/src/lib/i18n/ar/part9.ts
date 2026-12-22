import type { Entry } from '../languages.ts';

export const part9: Record<string, Entry> = {
  'Seated straight away': 'يحصل على المقعد فورًا',
  'Seated at the next count': 'يحصل على المقعد في العد التالي',
  '{yes} of {n} yes': 'نعم: {yes} من {n}',
  'needs {n} more votes': {
    zero: 'لا يلزم أي صوت آخر',
    one: 'يلزم صوت آخر',
    two: 'يلزم صوتان آخران',
    few: 'تلزم {n} أصوات أخرى',
    many: 'يلزم {n} صوتًا آخر',
    other: 'يلزم {n} صوت آخر',
  },
  'Members asked for a bot review of your account':
    'طلب الأعضاء مراجعة حسابك للتحقق من أنه ليس بوتًا',
  'People are voting on whether this account belongs to a real person. You can keep posting while the review is open.':
    'يصوّت الناس على ما إذا كان هذا الحساب لشخص حقيقي. يمكنك مواصلة النشر ما دامت المراجعة مفتوحة.',
  'A review found this account is a bot': 'وجدت المراجعة أن هذا الحساب بوت',
  'The account is now read-only. You can ask for one re-review from {from}.':
    'أصبح الحساب للقراءة فقط. يمكنك طلب إعادة مراجعة واحدة ابتداءً من {from}.',
  'The bot review cleared your account': 'برّأت مراجعة البوتات حسابك',
  'Members agreed this account belongs to a real person.':
    'اتفق الأعضاء على أن هذا الحساب لشخص حقيقي.',
  'Is {name} a real person?': 'هل {name} شخص حقيقي؟',
  '{name} is in a bot review, and you share a space with them. If you know them, vote Real person or Bot on their profile.':
    'حساب {name} في مراجعة للبوتات، وبينكما مساحة مشتركة. إذا كانت بينكما معرفة، يمكنك التصويت «شخص حقيقي» أو «بوت» في صفحة ملفه الشخصي.',
  'A bot review of {name} is open': 'مراجعة البوتات لحساب {name} مفتوحة',
  'Three full members marked {name}, so anyone can now vote Real person or Bot on their profile for up to 7 days.':
    'وضع ثلاثة أعضاء كاملين علامة على {name}، لذا يمكن لأي شخص الآن التصويت «شخص حقيقي» أو «بوت» في صفحة ملفه الشخصي لمدة تصل إلى 7 أيام.',
  'The review found {name} is a bot': 'وجدت المراجعة أن {name} بوت',
  '{name} is now read-only, and their votes no longer count.':
    'أصبح حساب {name} للقراءة فقط، ولم تعد أصواته تُحتسب.',
  'The review cleared {name}': 'برّأت المراجعة {name}',
  'Members agreed {name} is a real person. Bot marks on them were cleared.':
    'اتفق الأعضاء على أن {name} شخص حقيقي. وأُزيلت علامات البوت عن الحساب.',
  'Connecting…': 'جارٍ الاتصال…',
  'Ringing…': 'يرنّ…',
  'Incoming voice call': 'مكالمة صوتية واردة',
  'Not available right now': 'غير متاح الآن',
  'On another call': 'في مكالمة أخرى',
  'Call ended': 'انتهت المكالمة',
  'This update was posted.': 'نُشر هذا التحديث.',
  'This member was removed.': 'أُزيل هذا العضو.',
  'The request settings changed.': 'تغيّرت إعدادات الطلبات.',
  'This change was applied.': 'طُبّق هذا التغيير.',
  'This moved from {from} to {to}.': 'انتقل هذا من {from} إلى {to}.',
  'This moved back from {from} to {to}.': 'عاد هذا من {from} إلى {to}.',
  'This closed and its work continued as a new proposal.': 'أُغلق هذا واستمر عمله كمقترح جديد.',
  'The proposed changes were made.': 'أُجريت التغييرات المقترحة.',
  "This stayed in {from}; the move to {to} didn't pass.":
    'بقي هذا في {from}؛ لم ينجح الانتقال إلى {to}.',
  "This stayed in {from}; going back didn't pass.": 'بقي هذا في {from}؛ لم تنجح العودة.',
  "This didn't pass, so nothing changed.": 'لم ينجح التصويت، فلم يتغير شيء.',
  "Nothing changed: only votes from Full members count, and there weren't enough of them.":
    'لم يتغير شيء: لا تُحتسب إلا أصوات الأعضاء الكاملين، ولم يكن عددها كافيًا.',
  'Current location': 'الموقع الحالي',
  "Your browser is blocking location for this site. Allow it in the browser's site settings, or search for a place.":
    'يحظر متصفحك الموقع الجغرافي لهذا الموقع. يمكن السماح به في إعدادات الموقع في المتصفح، أو البحث عن مكان.',
  'Finding your location took too long. Try again, or search for a place.':
    'استغرق العثور على موقعك وقتًا طويلًا. يمكن إعادة المحاولة أو البحث عن مكان.',
  "This browser can't share your location. Search for a place instead.":
    'لا يستطيع هذا المتصفح مشاركة موقعك. يمكن البحث عن مكان بدلًا من ذلك.',
  'Location is turned off on this device. Turn it on in settings, or search for a place.':
    'خدمة الموقع متوقفة على هذا الجهاز. يمكن تشغيلها من الإعدادات، أو البحث عن مكان.',
  "We couldn't find your location. Search for a place instead.":
    'تعذر العثور على موقعك. يمكن البحث عن مكان بدلًا من ذلك.',
  'Your map app': 'تطبيق الخرائط لديك',
  'First come, first served': 'الأسبقية بحسب الترتيب',
  'Each hand-out serves an item’s list in the order people joined it.':
    'تلبي كل جلسة توزيع قائمة الغرض بحسب ترتيب الانضمام إليها.',
  Lottery: 'القرعة',
  'When a hand-out starts, a draw anyone can check picks who gets what’s in stock. Later arrivals get any left over.':
    'عند بدء جلسة التوزيع، تحدد قرعة يمكن لأي شخص التحقق منها من يحصل على المتوفر. ومن يصل لاحقًا يأخذ مما يتبقى.',
  'Equal shares': 'حصص متساوية',
  'Everyone on an item’s list when a hand-out starts splits it. Later arrivals get any left over.':
    'كل من في قائمة الغرض عند بدء جلسة التوزيع يتقاسمونه. ومن يصل لاحقًا يأخذ مما يتبقى.',
  'Open commons': 'موارد مشتركة مفتوحة',
  'No list: take what you need, on trust. A pantry, a library, a seed bank.':
    'بلا قائمة: يأخذ كل شخص حاجته، على أساس الثقة. مثل خزانة طعام أو مكتبة أو بنك بذور.',
  'Deliver to other projects': 'التوصيل إلى مشاريع أخرى',
  'Each batch names a project it goes to, such as a warehouse, which shares it by its own methods.':
    'تحدد كل دفعة إنتاج مشروعًا تذهب إليه، كمستودع مثلًا، وهو يوزعها بطرقه الخاصة.',
  'How can it be shared?': 'كيف يمكن مشاركته؟',
  'Tick all that apply. No amounts here: during Activity, whoever makes something adds it from the + menu, picks one of these, and members confirm it.':
    'يمكن تحديد كل ما ينطبق. لا كميات هنا: أثناء مرحلة النشاط، يضيف من ينتج شيئًا ما أنتجه من قائمة +، ويختار إحدى هذه الطرق، ثم يؤكده الأعضاء.',
  'No methods': 'بلا طرق',
  'about {n}': 'نحو {n}',
  Basics: 'الأساسيات',
  'What is happening?': 'ماذا سيحدث؟',
  'Who is it for?': 'لمن هذه الفعالية؟',
  Tags: 'الوسوم',
  'Where should people find it?': 'أين ينبغي أن يعثر الناس عليها؟',
  'Where does it happen?': 'أين تُقام؟',
  Overview: 'نظرة عامة',
  'Check and publish': 'مراجعة ونشر',
  'Who can find it?': 'من يمكنه العثور عليها؟',
  'Who is invited?': 'من المدعوون؟',
  'Who runs it?': 'من يديرها؟',
  'When is it, and what happens?': 'متى تُقام، وماذا يحدث فيها؟',
  'Add a plan title.': 'يلزم إضافة عنوان للخطة.',
  'Add a plan description.': 'يلزم إضافة وصف للخطة.',
  'Add a location for the event plan.': 'يلزم إضافة مكان لخطة الفعالية.',
  'Choose the event date.': 'يلزم اختيار تاريخ الفعالية.',
  'Choose both the start date and end date.': 'يلزم اختيار تاريخي البداية والنهاية.',
  'Choose a start time.': 'يلزم اختيار وقت البداية.',
  'Choose a finish time.': 'يلزم اختيار وقت النهاية.',
  'Event plans cannot start in the past.': 'لا يمكن أن تبدأ خطط الفعاليات في الماضي.',
  'Finish must be after the event start.': 'يجب أن يكون وقت النهاية بعد بداية الفعالية.',
  'Finish every stage you start.': 'يلزم إكمال كل خطوة تم البدء بها.',
  'Add at least one stage with both a title and details.':
    'يلزم إضافة خطوة واحدة على الأقل لها عنوان وتفاصيل.',
  'Choose a date.': 'يلزم اختيار تاريخ.',
  'Choose a start and end date.': 'يلزم اختيار تاريخي بداية ونهاية.',
  'Choose a start and finish time.': 'يلزم اختيار وقتي بداية ونهاية.',
  'The finish must be after the start.': 'يجب أن تكون النهاية بعد البداية.',
  Projects: 'المشاريع',
  Events: 'الفعاليات',
  Meetups: 'اللقاءات',
  Threads: 'النقاشات',
  Posts: 'المنشورات',
  Trending: 'الرائج',
  'Most recent': 'الأحدث',
  'All time': 'كل الأوقات',
  'Spotted a bug or have an idea? Add it here for everyone to vote on.':
    'هل لاحظت خللًا أو لديك فكرة؟ يمكنك إضافتها هنا ليصوّت عليها الجميع.',
  'No bugs reported yet': 'لا بلاغات عن أي خلل بعد',
  'No suggestions yet': 'لا اقتراحات بعد',
  'No feedback yet': 'لا ملاحظات بعد',
  'If this passes, this update is posted.': 'إذا نجح التصويت، يُنشر هذا التحديث.',
  'If this passes, this member is removed.': 'إذا نجح التصويت، يُزال هذا العضو.',
  'If this passes, the request settings change.': 'إذا نجح التصويت، تتغير إعدادات الطلبات.',
  'If this passes, this change is applied.': 'إذا نجح التصويت، يُطبَّق هذا التغيير.',
  'If this passes, this moves from {from} to {to}.':
    'إذا نجح التصويت، ينتقل هذا من {from} إلى {to}.',
  'If this passes, this closes and its work continues as a new proposal.':
    'إذا نجح التصويت، يُغلق هذا ويستمر عمله كمقترح جديد.',
  'If this passes, the pinned items change.': 'إذا نجح التصويت، تتغير العناصر المثبَّتة.',
  title: 'العنوان',
  description: 'الوصف',
  location: 'المكان',
  details: 'التفاصيل',
  'If this passes, the {list} changes. Everything else stays as it is.':
    'إذا نجح التصويت، يتغير ما يلي: {list}. ويبقى كل ما عدا ذلك كما هو.',
  'If this passes, the {list} change. Everything else stays as it is.':
    'إذا نجح التصويت، يتغير ما يلي: {list}. ويبقى كل ما عدا ذلك كما هو.',
  'Request approved by both': 'وافق الطرفان على الطلب',
  'Both sides vote on the request': 'يصوّت الطرفان على الطلب',
  Sent: 'أُرسل',
  'A member of the group that keeps it signs, with a photo':
    'يوقّع عضو من المجموعة التي تحفظه، مع صورة',
  Received: 'استُلم',
  'A member of the borrowing side signs, with a photo': 'يوقّع عضو من الطرف المستعير، مع صورة',
  'Back with its group': 'عاد إلى مجموعته',
  'Only the group that keeps it signs a return': 'لا يوقّع على الإعادة إلا المجموعة التي تحفظه',
  "Use 2–32 characters: letters in any alphabet, numbers, single spaces, and - _ ' . between words. Start and end with a letter or number.":
    "من 2 إلى 32 حرفًا: حروف من أي أبجدية، وأرقام، ومسافات مفردة، و - _ ' . بين الكلمات. يجب أن يبدأ وينتهي بحرف أو رقم.",
  'Username is required': 'اسم المستخدم مطلوب',
  'Username must be {min}–{max} characters':
    'يجب أن يكون طول اسم المستخدم من {min} إلى {max} من الأحرف',
  'Your request': 'طلبك',
  'Time TBD': 'الوقت يُحدَّد لاحقًا',
  'Update decision': 'قرار بشأن تحديث',
  'Edit decision': 'قرار بشأن تعديل',
  'Return to {phase}': 'العودة إلى {phase}',
  'Convert to a new proposal': 'التحويل إلى مقترح جديد',
  'Close project': 'إغلاق المشروع',
  '{percent}% approval needed': 'تلزم موافقة {percent}%',
  'Enough yes votes so far': 'أصوات «نعم» كافية حتى الآن',
  'Needs {n} more yes': 'ما زال يلزم من أصوات «نعم»: {n}',
};
