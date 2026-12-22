import type { Entry } from '../languages.ts';

export const part21: Record<string, Entry> = {
  'Nobody is waiting: everyone invited has joined.': 'لا أحد ينتظر: انضم كل المدعوين.',
  Organisers: 'المنظمون',
  'Nobody else has joined yet.': 'لم ينضم أحد آخر بعد.',
  Code: 'الشيفرة',
  'Software governance': 'إدارة البرمجيات',
  'Pull request tools appear here once a leading software plan is approved for this project.':
    'تظهر هنا أدوات طلبات السحب بعد الموافقة على خطة برمجيات متصدرة لهذا المشروع.',
  'No activities scheduled yet.': 'لا أنشطة مجدولة بعد.',
  'No session yet. Tap a marked day to add the next one.':
    'لا جلسة بعد. النقر على يوم محدد يضيف الجلسة التالية.',
  'No activity scheduled yet. Tap a marked plan day to add the first activity.':
    'لا نشاط مجدول بعد. النقر على يوم محدد في الخطة يضيف النشاط الأول.',
  Closed: 'مغلق',
  'This event has finished': 'انتهت هذه الفعالية',
  'This project has finished': 'انتهى هذا المشروع',
  'passed {yes} to {no}': 'نجح بـ{yes} مقابل {no}',
  'people took part': 'من المشاركين',
  decisions: 'من القرارات',
  updates: 'من التحديثات',
  'Where the work continues': 'أين يستمر العمل',
  'Its new proposal': 'مقترحه الجديد',
  Converted: 'محوَّل',
  'Start the new proposal': 'بدء المقترح الجديد',
  'Past activity': 'النشاط السابق',
  'Its activities and roles': 'أنشطته وأدواره',
  '{n} votes in History': {
    zero: 'لا تصويتات في السجل',
    one: 'تصويت واحد في السجل',
    two: 'تصويتان في السجل',
    few: '{n} تصويتات في السجل',
    many: '{n} تصويتًا في السجل',
    other: '{n} تصويت في السجل',
  },
  'Join {name} first?': 'الانضمام إلى {name} أولًا؟',
  'this project': 'هذا المشروع',
  'Only members take roles. You can leave any time.':
    'لا يتولى الأدوار إلا الأعضاء. يمكنك المغادرة في أي وقت.',
  'Join and take the role': 'الانضمام وتولي الدور',
  'Past sessions': 'الجلسات السابقة',
  'Organizers decide; members are notified.': 'يقرر المنظمون؛ ويُبلَّغ الأعضاء.',
  'Members vote. Proposing counts as your Yes.':
    'يصوّت الأعضاء. ويُحسب تقديم الاقتراح صوتًا منك بنعم.',
  'A phase vote is already open. Vote on it in Pending votes first.':
    'يوجد تصويت مفتوح على المرحلة. يلزم التصويت عليه أولًا في التصويتات المعلقة.',
  'Unlocks after this project gets a Support signal.':
    'يُفتح بعد أن يتلقى هذا المشروع إشارة تأييد.',
  'Close event': 'إغلاق الفعالية',
  'Ends the event and keeps its record.': 'ينهي الفعالية ويحتفظ بسجلها.',
  'Ends the work here. Members vote on it.': 'ينهي العمل هنا. ويصوّت الأعضاء عليه.',
  'Members vote to move on. Proposing counts as your Yes.':
    'يصوّت الأعضاء على الانتقال. ويُحسب تقديم الاقتراح صوتًا منك بنعم.',
  'Closes this and continues its work as a new proposal with the same title, place and tags. Members vote on it.':
    'يغلق هذا ويواصل عمله كمقترح جديد بالعنوان والمكان والوسوم نفسها. ويصوّت الأعضاء عليه.',
  'Go back and rework the plan.': 'العودة وإعادة العمل على الخطة.',
  'Members vote to go back and rework the plans.':
    'يصوّت الأعضاء على العودة وإعادة العمل على الخطط.',
  'Replace repository': 'استبدال المستودع',
  'Members vote to move the project to a different repository.':
    'يصوّت الأعضاء على نقل المشروع إلى مستودع مختلف.',
  'Grant or revoke merge capability': 'منح صلاحية الدمج أو سحبها',
  'Members vote on who can merge approved pull requests.':
    'يصوّت الأعضاء على من يمكنه دمج طلبات السحب الموافَق عليها.',
  'Advance unlocks after this project gets a Support signal.':
    'يُفتح التقدم بعد أن يتلقى هذا المشروع إشارة تأييد.',
  'Add a plan': 'إضافة خطة',
  'What kind of thing should this become?': 'ما الذي ينبغي أن يصبح عليه هذا؟',
  'Plan kind': 'نوع الخطة',
  'No plans yet': 'لا خطط بعد',
  'Add a plan when you are ready to propose how this should work.':
    'يمكنك إضافة خطة عندما يكون لديك اقتراح لكيفية العمل.',
  'Add plan': 'إضافة خطة',
  'No values yet': 'لا قيم بعد',
  'Add the first value this phase should be judged against.':
    'يمكن إضافة أول قيمة ينبغي الحكم على هذه المرحلة بحسبها.',
  'Add value proposal': 'إضافة قيمة مقترحة',
  'Service lead': 'مسؤول الخدمة',
  Production: 'الإنتاج',
  Operations: 'التشغيل',
  Distribution: 'التوزيع',
  'Something that was made, ready to share. Members confirm it.':
    'شيء صُنع وجاهز للمشاركة. ويؤكده الأعضاء.',
  'Propose a change to the code for members to vote on.':
    'اقتراح تغيير في الشيفرة ليصوّت عليه الأعضاء.',
  'The card could not be drawn.': 'تعذر رسم البطاقة.',
  'The card could not be saved. Try again.': 'تعذر حفظ البطاقة. يُرجى إعادة المحاولة.',
  'Download a QR card': 'تنزيل بطاقة QR',
  '{format} for {title}': '{format} لـ{title}',
  'Drawing the card…': 'جارٍ رسم البطاقة…',
  Format: 'التنسيق',
  Shape: 'الشكل',
  Round: 'دائري',
  Square: 'مربع',
  Background: 'الخلفية',
  White: 'أبيض',
  'Download as SVG instead': 'تنزيل بصيغة SVG بدلًا من ذلك',
  'Download {file}': 'تنزيل {file}',
  'Scan to see it and join': 'المسح لمشاهدته والانضمام',
  'Support it, ask questions and help plan it. Free, and run by its members.':
    'للتأييد وطرح الأسئلة والمساعدة في التخطيط. مجاني، ويديره أعضاؤه.',
  'Scan to join': 'المسح للانضمام',
  'Square post': 'منشور مربع',
  'PNG · 1080 × 1080': 'PNG · 1080 × 1080',
  Story: 'قصة',
  'PNG · 1080 × 1920': 'PNG · 1080 × 1920',
  Sticker: 'ملصق',
  'PDF · round or square': 'PDF · دائري أو مربع',
  'A6 flyer': 'منشور ورقي A6',
  'PDF · four on A4': 'PDF · أربعة على A4',
  'QR code only': 'رمز QR فقط',
  'PNG · or SVG': 'PNG · أو SVG',
  'QR with title': 'رمز QR مع العنوان',
  'PNG · for slides, menus': 'PNG · للشرائح والقوائم',
  'Could not make the image.': 'تعذر إنشاء الصورة.',
  'Turn requests on or off, and change how people ask for this service.':
    'تفعيل الطلبات أو إيقافها، وتغيير طريقة طلب الناس لهذه الخدمة.',
  'Ask the members for something; whoever plans it starts a chat with you.':
    'طلب شيء من الأعضاء؛ ومن يخطط له يبدأ دردشة معك.',
  'Request service': 'طلب الخدمة',
  'Every member of the service sees your request; whoever plans it starts a chat with you.':
    'يرى كل أعضاء الخدمة طلبك؛ ومن يخطط له يبدأ دردشة معك.',
  'Start from the selected available time and add the details.':
    'يبدأ الطلب من الوقت المتاح المختار، ثم تُضاف التفاصيل.',
  'Describe what you need so they can review the request and reply.':
    'وصف ما يلزمك ليتمكنوا من مراجعة الطلب والرد.',
  'Request title': 'عنوان الطلب',
  '+ Add a preferred time (optional)': '+ إضافة وقت مفضل (اختياري)',
  'What do you need help with? (required)': 'ما المساعدة التي تلزمك؟ (مطلوب)',
  'What do you need, and what should they expect? (required)':
    'ما الذي يلزمك، وما الذي ينبغي أن يتوقعوه؟ (مطلوب)',
  'Not taking requests right now': 'لا تستقبل الطلبات الآن',
  'Members can turn requests on in Request settings.':
    'يمكن للأعضاء تفعيل الطلبات من إعدادات الطلبات.',
  'No requests yet': 'لا طلبات بعد',
  'You haven’t asked yet': 'لم تطلب شيئًا بعد',
  'When someone asks this service for help, it shows here.':
    'عندما يطلب أحد المساعدة من هذه الخدمة، يظهر ذلك هنا.',
  'Plan request': 'التخطيط للطلب',
  'Cancel request': 'إلغاء الطلب',
  'Open conversation': 'فتح المحادثة',
  'Each vote runs on its own and applies automatically once it reaches 66% approval and the required vote count.':
    'يسير كل تصويت بمفرده ويُطبَّق تلقائيًا عند بلوغ موافقة 66% وعدد الأصوات المطلوب.',
  'These settings apply immediately because the project creator is the only person running this service.':
    'تُطبَّق هذه الإعدادات فورًا لأن منشئ المشروع هو الشخص الوحيد الذي يدير هذه الخدمة.',
  'Enable requests': 'تفعيل الطلبات',
  'Request mode': 'نمط الطلبات',
  'Scheduled slots only': 'المواعيد المجدولة فقط',
  'Message requests only': 'الطلبات برسالة فقط',
  'Scheduled slots and message requests': 'المواعيد المجدولة والطلبات برسالة',
  'Allow message requests when no slot is listed': 'السماح بالطلبات برسالة عندما لا يوجد موعد مدرج',
  'Allow off-schedule requests': 'السماح بالطلبات خارج الجدول',
  'Scheduled slots start from listed times. Message requests let people write in without choosing a listed slot.':
    'تبدأ المواعيد المجدولة من الأوقات المدرجة. وتتيح الطلبات برسالة للناس الكتابة من دون اختيار موعد مدرج.',
  'Off-schedule requests can ask for a time that is not already listed.':
    'يمكن أن تطلب الطلبات خارج الجدول وقتًا غير مدرج.',
  'Choose a different request setup before adding a reason or starting a vote.':
    'يلزم اختيار إعداد مختلف للطلبات قبل إضافة سبب أو بدء تصويت.',
  'Explain why the request flow should change right now.': 'لماذا ينبغي تغيير طريقة الطلبات الآن.',
  'Choose a different request setup to unlock the reason field.':
    'يلزم اختيار إعداد مختلف للطلبات لفتح خانة السبب.',
  'Start vote': 'بدء التصويت',
  'Save settings': 'حفظ الإعدادات',
  'Add a title and details before sending the request.':
    'يلزم إضافة عنوان وتفاصيل قبل إرسال الطلب.',
  'Add both a start and a finish time, or neither.':
    'يلزم إضافة وقتي البداية والنهاية معًا، أو تركهما معًا.',
  'Copy the value manually from the field below.': 'يُرجى نسخ القيمة يدويًا من الحقل أدناه.',
  'Invite link': 'رابط الدعوة',
  'Invite link: {name}': 'رابط الدعوة: {name}',
  'Invite link copied.': 'تم نسخ رابط الدعوة.',
  'Invite code': 'رمز الدعوة',
  'Invite code: {name}': 'رمز الدعوة: {name}',
};
