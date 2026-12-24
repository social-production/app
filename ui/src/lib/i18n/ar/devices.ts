import type { Entry } from '../languages.ts';

/** Your devices and the safety steps before joining (ADR 0170, 0175). */
export const devices: Record<string, Entry> = {
  '(optional)': '(اختياري)',
  'A device': 'جهاز',
  'A hard hat': 'خوذة واقية',
  'Add a device': 'إضافة جهاز',
  'Add device': 'إضافة الجهاز',
  'Add this device to your account': 'إضافة هذا الجهاز إلى حسابك',
  'Add “{device}” to your account?': 'إضافة «{device}» إلى حسابك؟',
  'Adding…': 'جارٍ الإضافة…',
  'Adults only': 'للبالغين فقط',
  'Android app': 'تطبيق أندرويد',
  'Anything else?': 'شيء آخر؟',
  'Before you join, you’ll need': 'قبل الانضمام، ستحتاج إلى',
  'Eye protection': 'واقٍ للعينين',
  'Finding your devices…': 'جارٍ البحث عن أجهزتك…',
  'Gear, training or a licence people must have': 'معدات أو تدريب أو رخصة لا بد أن تكون لدى الناس',
  Gloves: 'قفازات',
  'Hard hat': 'خوذة واقية',
  'I have these, and I’ll follow the organiser’s safety instructions.':
    'لديّ كل هذا، وسألتزم بتعليمات السلامة من المنظِّم.',
  'In use now': 'قيد الاستخدام الآن',
  'It can’t post, vote or act as you any more.': 'لم يعد بإمكانه النشر أو التصويت أو التصرف باسمك.',
  'It keeps what it already downloaded, and may still get new messages in private chats it was in. If it was stolen, tell the people in those chats.':
    'يحتفظ بما نزّله من قبل، وقد تصله رسائل جديدة في المحادثات الخاصة التي كان فيها. إن سُرق، فمن الأفضل إخبار الناس في تلك المحادثات.',
  'It shows on its log-in screen, under Use a device that is signed in.':
    'يظهر على شاشة تسجيل الدخول فيه، ضمن «استخدام جهاز مسجَّل الدخول».',
  'It was added with the one you are removing.': 'أُضيف عن طريق الجهاز الذي تزيله.',
  'It will act as you: post, vote and read your private chats. Only add a device that’s yours.':
    'سيتصرف باسمك: ينشر ويصوّت ويقرأ محادثاتك الخاصة. لا تنبغي إضافة جهاز إلا إن كان لك.',
  'It will be signed out of your account.': 'سيُسجَّل خروجه من حسابك.',
  'Keep {device}': 'الاحتفاظ بـ {device}',
  'Licence or ticket': 'رخصة أو شهادة',
  'Linux app': 'تطبيق لينكس',
  'Mac app': 'تطبيق ماك',
  'Missing something? Ask in the chat before you come.':
    'ينقصك شيء؟ يمكنك السؤال في المحادثة قبل المجيء.',
  'Not opened yet': 'لم يُفتح بعد',
  'Others paste it to vouch for you.': 'يلصقه الآخرون لتزكيتك.',
  'People tick these before they join': 'يؤشّر الناس على هذه قبل الانضمام',
  'Remove device': 'إزالة الجهاز',
  'Remove {device}': 'إزالة {device}',
  'Remove “{device}”?': 'إزالة «{device}»؟',
  'Safety boots': 'حذاء سلامة',
  'Safety steps': 'خطوات السلامة',
  'Save a copy of your chats first': 'حفظ نسخة من محادثاتك أولًا',
  'Sign out on this device. Sign back in with your 24 words, or from another device.':
    'تسجيل الخروج من هذا الجهاز. يمكنك الدخول مجددًا بكلماتك الـ24 أو من جهاز آخر.',
  'Some private chats may not come back when you sign in again.':
    'قد لا تعود بعض المحادثات الخاصة عند تسجيل الدخول مجددًا.',
  'Tap Add a device, then scan this code or type the three words.':
    'الضغط على «إضافة جهاز»، ثم مسح هذا الرمز أو كتابة الكلمات الثلاث.',
  'The website': 'الموقع',
  'This device was removed from your account, so it was signed out.':
    'أُزيل هذا الجهاز من حسابك، لذلك سُجِّل خروجه.',
  'This needs safety steps': 'هذا يحتاج إلى خطوات سلامة',
  'This one': 'هذا الجهاز',
  'This one stays signed in too.': 'يبقى هذا الجهاز مسجَّل الدخول أيضًا.',
  'Those are another account’s words. Use the 24 words of this one.':
    'هذه كلمات حساب آخر. المطلوب الكلمات الـ24 لهذا الحساب.',
  'To be an adult': 'بلوغ سن الرشد',
  'To do the training before you start': 'إتمام التدريب قبل البدء',
  'Training first': 'التدريب أولًا',
  'Type or paste them': 'كتابتها أو لصقها',
  'Use a device that is signed in': 'استخدام جهاز مسجَّل الدخول',
  'Used today': 'استُخدم اليوم',
  'Used yesterday': 'استُخدم أمس',
  'Used {n} days ago': 'استُخدم قبل {n} يوم',
  'What must people have?': 'ما الذي يجب أن يكون لدى الناس؟',
  'Which licence or ticket?': 'أي رخصة أو شهادة؟',
  'Windows app': 'تطبيق ويندوز',
  'You are responsible for following the safety laws where you are.':
    'تقع عليك مسؤولية اتباع قوانين السلامة في مكانك.',
  'You can be signed in on several devices at once. This one stays signed in until you sign out.':
    'يمكنك تسجيل الدخول على عدة أجهزة في الوقت نفسه. يبقى هذا الجهاز مسجَّلًا حتى تسجيل خروجك.',
  'You can use all of these at once. People see one of you, and you have one vote.':
    'يمكنك استخدامها كلها في الوقت نفسه. يراك الناس شخصًا واحدًا، ولك صوت واحد.',
  'Your 24 words': 'كلماتك الـ24',
  'iPhone app': 'تطبيق آيفون',
  '{device} was removed.': 'أُزيل {device}.',
  '{licence}. Bring it with you.': '{licence}. يجب إحضارها معك.',
  'That code didn’t work. Try again.': 'لم ينجح هذا الرمز. يمكنك المحاولة مجددًا.',
  'Those aren’t this account’s 24 words.': 'هذه ليست الكلمات الـ24 لهذا الحساب.',
  'Tick the safety steps before you join.': 'يجب التأشير على خطوات السلامة قبل الانضمام.',
  "This server doesn't have your account yet. Log in with your recovery phrase.":
    'ليس لدى هذا الخادم حسابك بعد. يمكنك الدخول بعبارة الاسترداد.',
  "You can't block yourself.": 'لا يمكنك حظر نفسك.',
  'Answered on another device': 'تم الرد على جهاز آخر',
  'Show calls on the lock screen': 'عرض المكالمات على شاشة القفل',
};
