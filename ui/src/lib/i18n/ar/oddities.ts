import type { Entry } from '../languages.ts';

/** The words of the fixes to what the platform map found odd (PR #631). */
export const oddities: Record<string, Entry> = {
  'A topic people follow and post in': 'موضوع يتابعه الناس وينشرون فيه',
  'Cancel this request?': 'إلغاء هذا الطلب؟',
  'Create the channel “{name}”': 'إنشاء قناة «{name}»',
  'Create the community “{name}”': 'إنشاء مجتمع «{name}»',
  'From the map’s centre. Set a starting place in Settings.':
    'من وسط الخريطة. يمكنك تحديد مكان البداية في الإعدادات.',
  'From {area}, your starting place.': 'من {area}، مكان البداية لديك.',
  'Frozen holding body': 'جهة حائزة مجمَّدة',
  'Hide chat': 'إخفاء المحادثة',
  'Hide this chat?': 'إخفاء هذه المحادثة؟',
  'Holding body': 'الجهة الحائزة',
  'I have these, and I’ll follow the organizer’s safety instructions.':
    'لديّ كل هذا، وسألتزم بتعليمات السلامة من المنظِّم.',
  'It goes from your profile at once. You can add a cover again any time.':
    'يختفي من ملفك فورًا. يمكنك إضافة غلاف من جديد في أي وقت.',
  'It leaves your list until someone writes in it again. Nothing is deleted, and everyone else keeps it.':
    'تغيب عن قائمتك إلى أن يكتب أحد فيها من جديد. لا يُحذف شيء، وتبقى لدى الآخرين.',
  'Make organizer': 'تعيين منظِّمًا',
  'New channel': 'قناة جديدة',
  'New community': 'مجتمع جديد',
  'New private event': 'فعالية خاصة جديدة',
  'New thread': 'نقاش جديد',
  'Open channels and communities': 'فتح القنوات والمجتمعات',
  'Organized by': 'تنظيم',
  Organizer: 'منظِّم',
  Organizers: 'المنظمون',
  'Organizers can invite people and plan activities with you.':
    'يمكن للمنظمين دعوة الناس والتخطيط للأنشطة معك.',
  'People who belong together': 'أناس يجمعهم رابط',
  'Remove as organizer': 'إزالة من المنظمين',
  'Remove your cover?': 'إزالة غلافك؟',
  'Remove your photo?': 'إزالة صورتك؟',
  'Remove {name} from the group?': 'إزالة {name} من المجموعة؟',
  'Search, then pick a place from the list.': 'ابحث، ثم اختر مكانًا من القائمة.',
  'Show first': 'العرض أولًا',
  'Sign in to read the comments': 'سجّل الدخول لقراءة التعليقات',
  'Starting place': 'مكان البداية',
  'The members see that you no longer need it. To ask again, send a new request.':
    'يرى الأعضاء أنك لم تعد بحاجة إليه. للطلب مرة أخرى، أرسل طلبًا جديدًا.',
  'The town you live in, on your profile for everyone to see. The commons uses it to say who looks after things there.':
    'البلدة التي تعيش فيها، تظهر في ملفك للجميع. تستخدمها الموارد المشتركة لتوضيح من يعتني بالأشياء هناك.',
  'They stop getting its messages. Someone in the group can add them back.':
    'لن تصله رسائل المجموعة بعد الآن. يمكن لأحد أعضاء المجموعة إضافته من جديد.',
  'Where the Region feed and the map open. Only this device knows it.':
    'حيث يفتح موجز المنطقة والخريطة. لا يعرفه إلا هذا الجهاز.',
  'Your profile shows your first letter instead. You can add a photo again any time.':
    'سيظهر في ملفك الحرف الأول من اسمك. يمكنك إضافة صورة من جديد في أي وقت.',
  "{n} members who joined before this was proposed aren't counted. Challenge the count in the Take part tab.":
    {
      zero: 'كل الأعضاء الذين انضموا قبل هذا المقترح محسوبون. يمكن الطعن في العد من تبويب المشاركة.',
      one: 'عضو واحد انضم قبل هذا المقترح غير محسوب. يمكن الطعن في العد من تبويب المشاركة.',
      two: 'عضوان انضما قبل هذا المقترح غير محسوبين. يمكن الطعن في العد من تبويب المشاركة.',
      few: '{n} أعضاء انضموا قبل هذا المقترح غير محسوبين. يمكن الطعن في العد من تبويب المشاركة.',
      many: '{n} عضوًا انضموا قبل هذا المقترح غير محسوبين. يمكن الطعن في العد من تبويب المشاركة.',
      other: '{n} عضو انضموا قبل هذا المقترح غير محسوبين. يمكن الطعن في العد من تبويب المشاركة.',
    },
};
