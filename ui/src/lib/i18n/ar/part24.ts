import type { Entry } from '../languages.ts';

export const part24: Record<string, Entry> = {
  'Get the categories above on this phone, even when the app is closed.':
    'تصلك الفئات أعلاه على هذا الهاتف، حتى عندما يكون التطبيق مغلقًا.',
  'Your computer shows the categories above while the app runs in the background.':
    'يعرض حاسوبك الفئات أعلاه أثناء عمل التطبيق في الخلفية.',
  'This browser can’t get notifications. On an iPhone or iPad, add Social Production to your Home Screen and open it from there.':
    'لا يستطيع هذا المتصفح تلقي الإشعارات. على iPhone أو iPad، يلزم إضافة Social Production إلى الشاشة الرئيسية وفتحه منها.',
  'On this device': 'على هذا الجهاز',
  'Push notifications': 'الإشعارات الفورية',
  'Show what it’s about': 'إظهار الموضوع',
  'Off: a notification only says something is new, so your lock screen stays private.':
    'عند الإيقاف: يقول الإشعار فقط إن هناك شيئًا جديدًا، فتبقى شاشة القفل خاصة.',
  'Use UnifiedPush': 'استخدام UnifiedPush',
  'Wake this phone through your UnifiedPush app (ntfy, for one) instead of Google’s service.':
    'إيقاظ هذا الهاتف من خلال تطبيق UnifiedPush لديك (مثل ntfy) بدلًا من خدمة Google.',
  'IP location is unavailable. On localhost use search or device location; on a deployed site this uses your public IP.':
    'الموقع بحسب IP غير متاح. على localhost يمكن استخدام البحث أو موقع الجهاز؛ وعلى موقع منشور يُستخدم عنوان IP العام الخاص بك.',
  Regional: 'المنطقة واللغة',
  'Default location': 'المكان الافتراضي',
  'Used for the Region feed and the map.': 'يُستخدم لخلاصة المنطقة وللخريطة.',
  'Use {place}': 'استخدام {place}',
  'How far the Region feed looks from your place.':
    'المسافة التي تبحث فيها خلاصة المنطقة من مكانك.',
  'Device location (GPS)': 'موقع الجهاز (GPS)',
  'For the map’s “Use my location” button. Never used in the background.':
    'لزر «استخدام موقعي» في الخريطة. لا يُستخدم أبدًا في الخلفية.',
  'Network location': 'الموقع من الشبكة',
  'A one-time set of your default place from your public IP, for when GPS isn’t available or you don’t want it. Coarser than GPS, and it only runs when you press the button.':
    'تحديد مكانك الافتراضي مرة واحدة من عنوان IP العام الخاص بك، عندما لا يكون GPS متاحًا أو مرغوبًا فيه. أقل دقة من GPS، ولا يعمل إلا عند الضغط على الزر.',
  'Set from network': 'التحديد من الشبكة',
  'No default location yet.': 'لا مكان افتراضيًا بعد.',
  'Your profile, appearance, notifications, devices, privacy and sign-in.':
    'ملفك الشخصي والمظهر والإشعارات والأجهزة والخصوصية وتسجيل الدخول.',
  'Display timezone': 'المنطقة الزمنية للعرض',
  'Activity, event and request times show in it, and you type them in it.':
    'تظهر بها أوقات الأنشطة والفعاليات والطلبات، وبها تُكتب الأوقات أيضًا.',
  'Filter timezones': 'تصفية المناطق الزمنية',
  Timezones: 'المناطق الزمنية',
  "This device's": 'الخاصة بهذا الجهاز',
  'No timezone matches “{query}”.': 'لا منطقة زمنية تطابق «{query}».',
  Scan: 'مسح الرمز',
  'Enter a code': 'إدخال رمز',
  'My code': 'رمزي',
  'Point at the code on the other device': 'يلزم توجيه الكاميرا إلى الرمز على الجهاز الآخر',
  'It shows on its log-in screen under Link with a signed-in device.':
    'يظهر في شاشة الدخول لديه تحت «الربط بجهاز مسجَّل الدخول».',
  'The three words on the other device': 'الكلمات الثلاث على الجهاز الآخر',
  'fern otter lamp': 'fern otter lamp',
  'QR code for linking a device': 'رمز QR لربط جهاز',
  'Expires in {time} · works once': 'تنتهي صلاحيته خلال {time} · يعمل مرة واحدة',
  '{device} is signed in.': 'تم تسجيل الدخول على {device}.',
  'Request sent. Confirm it on that device, under Settings › Devices.':
    'أُرسل الطلب. يلزم تأكيده على ذلك الجهاز، من الإعدادات › الأجهزة.',
  'Try another code': 'تجربة رمز آخر',
  'Checking the code…': 'جارٍ التحقق من الرمز…',
  'Sign in on {device}?': 'تسجيل الدخول على {device}؟',
  'It will use your account. Only confirm a device you are holding or can see.':
    'سيستخدم حسابك. يجب ألا يُؤكَّد إلا جهاز في يدك أو أمام عينيك.',
  'That is this device’s own code.': 'هذا رمز هذا الجهاز نفسه.',
  'Pair {name} with your account?': 'إقران {name} بحسابك؟',
  'that device': 'ذلك الجهاز',
  'People will see both devices as you once it is confirmed there.':
    'سيرى الناس الجهازين كشخص واحد هو أنت بعد التأكيد هناك.',
  'The desktop app can’t sign a browser in. On that device, log in with your 24 words.':
    'لا يستطيع تطبيق الحاسوب المكتبي تسجيل دخول متصفح. على ذلك الجهاز، يمكن تسجيل الدخول بكلماتك الـ24.',
  'Link it': 'ربطه',
  Pair: 'إقران',
  'This code is for a device that is already signed in. Open it there, or sign in here with a code of your own:':
    'هذا الرمز لجهاز مسجَّل الدخول بالفعل. يمكن فتحه هناك، أو تسجيل الدخول هنا برمز خاص بك:',
  'On your phone or computer that is signed in, open Settings › Devices.':
    'على هاتفك أو حاسوبك المسجَّل الدخول: فتح الإعدادات › الأجهزة.',
  'Tap Link a device, then scan this code or type the three words.':
    'النقر على «ربط جهاز»، ثم مسح هذا الرمز أو كتابة الكلمات الثلاث.',
  'Confirm there, and this device signs in.': 'بعد التأكيد هناك، يُسجَّل الدخول على هذا الجهاز.',
  'Waiting for your other device…': 'بانتظار جهازك الآخر…',
  'That code expired.': 'انتهت صلاحية هذا الرمز.',
  'Show a new code': 'عرض رمز جديد',
  'Getting a code…': 'جارٍ الحصول على رمز…',
  'On your main device, open Settings › Devices › Link a device and scan this, or type the words. Then confirm the request here.':
    'على جهازك الرئيسي: فتح الإعدادات › الأجهزة › ربط جهاز، ثم مسح هذا الرمز أو كتابة الكلمات. بعد ذلك يلزم تأكيد الطلب هنا.',
  'Your code could not be drawn.': 'تعذر رسم رمزك.',
  'The image could not be saved. Try again.': 'تعذر حفظ الصورة. يُرجى إعادة المحاولة.',
  'Link copied.': 'تم نسخ الرابط.',
  "QR code for {name}'s profile": 'رمز QR للملف الشخصي لـ{name}',
  'Drawing your code…': 'جارٍ رسم رمزك…',
  'Anyone with a phone camera can scan it. Without the app, it opens your profile on the website.':
    'يمكن لأي شخص مسحه بكاميرا الهاتف. ومن دون التطبيق، يفتح ملفك الشخصي على الموقع.',
  'Save image': 'حفظ الصورة',
  'QR code': 'رمز QR',
  "Camera access was refused. Allow it in your browser's settings, or read a code from a photo.":
    'رُفض الوصول إلى الكاميرا. يمكن السماح به في إعدادات متصفحك، أو قراءة رمز من صورة.',
  'No camera here. Read a code from a photo instead.':
    'لا توجد كاميرا هنا. يمكن قراءة رمز من صورة بدلًا من ذلك.',
  "The camera didn't start. Try again, or read a code from a photo.":
    'لم تعمل الكاميرا. يمكن إعادة المحاولة، أو قراءة رمز من صورة.',
  'No QR code was found in that photo.': 'لم يُعثر على رمز QR في هذه الصورة.',
  Torch: 'المصباح',
  'Point at a Social Production code': 'يلزم توجيه الكاميرا إلى رمز Social Production',
  "A profile, project, event or channel opens when it's read.":
    'يُفتح ملف شخصي أو مشروع أو فعالية أو قناة عند قراءته.',
  'From photo': 'من صورة',
  Scanned: 'تم المسح',
  'This code links outside Social Production.': 'يؤدي هذا الرمز إلى خارج Social Production.',
  'Open link': 'فتح الرابط',
  'Scan another': 'مسح رمز آخر',
  'This profile could not be found.': 'لم يُعثر على هذا الملف الشخصي.',
  '{n} followers': 'المتابعون: {n}',
  '{n} following': 'يتابع: {n}',
  "That's you": 'هذا أنت',
  'Open profile': 'فتح الملف الشخصي',
  'Scan to open my profile': 'المسح لفتح ملفي الشخصي',
  'Close side panels': 'إغلاق اللوحات الجانبية',
  Dismiss: 'إغلاق',
  'Open calendar': 'فتح التقويم',
  'Coming up': 'القادم',
  'My activity': 'نشاطي',
  'Dismiss activity card': 'إزالة بطاقة النشاط',
  'No activity yet': 'لا نشاط بعد',
  'Activities and events you join show up here.': 'تظهر هنا الأنشطة والفعاليات التي انضممت إليها.',
  'Waiting for your vote': 'بانتظار صوتك',
  'Dismiss vote card': 'إزالة بطاقة التصويت',
  'No votes waiting': 'لا تصويتات بالانتظار',
  'Decisions that need your vote show up here. Once you vote, they move to History.':
    'تظهر هنا القرارات التي تحتاج إلى صوتك. وبعد التصويت تنتقل إلى السجل.',
  'Dismiss request card': 'إزالة بطاقة الطلب',
  'No requests to answer': 'لا طلبات بانتظار الرد',
  'Requests in your projects and channels show up here.': 'تظهر هنا الطلبات في مشاريعك وقنواتك.',
  'Could not load channels and communities.': 'تعذر تحميل القنوات والمجتمعات.',
  'channels or communities': 'قنوات أو مجتمعات',
  'Search {things}': 'البحث عن {things}',
  'Filter channels and communities': 'تصفية القنوات والمجتمعات',
  'No {things} yet.': 'لا توجد {things} بعد.',
  'Most members': 'الأكثر أعضاءً',
  '· Private': '· خاص',
  'Joined {name}': 'تم الانضمام إلى {name}',
  'Joining…': 'جارٍ الانضمام…',
  'Start "{name}" yourself': 'إنشاء «{name}» بنفسك',
  'Create a channel or a community': 'إنشاء قناة أو مجتمع',
  Comment: 'تعليق',
  'Sign in to send it to people here.': 'يلزم تسجيل الدخول لإرساله إلى أشخاص هنا.',
  'Share to your personal feed': 'مشاركة في خلاصتك الشخصية',
  'Start a discussion thread': 'بدء نقاش',
  'Ask for help with roles and schedule': 'طلب المساعدة مع أدوار وموعد',
  'Propose a project, a service or a public event': 'اقتراح مشروع أو خدمة أو فعالية عامة',
  'Invite people to a gathering': 'دعوة أشخاص إلى لقاء',
  'Coordination space around shared activity': 'مساحة تنسيق حول نشاط مشترك',
  'Topic-based discovery surface': 'مساحة استكشاف بحسب الموضوع',
  'No account with this recovery phrase on this network. Check the words.':
    'لا يوجد حساب بعبارة الاسترداد هذه على هذه الشبكة. يُرجى التحقق من الكلمات.',
  'Please sign in again first.': 'يُرجى تسجيل الدخول مجددًا أولًا.',
  'No node configured (VITE_SP_GATEWAYS).': 'لا توجد عقدة معدَّة (VITE_SP_GATEWAYS).',
  'This account has no project cell.': 'لا توجد في هذا الحساب خلية مشاريع.',
  'This chat needs an invitation. Ask someone in it to invite you.':
    'تحتاج هذه الدردشة إلى دعوة. يمكن طلبها من أحد المشاركين فيها.',
  'this device': 'هذا الجهاز',
  'Not signed in.': 'لم يُسجَّل الدخول.',
  'Not running in the app.': 'لا يعمل داخل التطبيق.',
  'The app did not open the account.': 'لم يفتح التطبيق الحساب.',
  'The server answered {status}.': 'أجاب الخادم بـ{status}.',
};
