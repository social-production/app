import type { Entry } from '../languages.ts';

export const part11: Record<string, Entry> = {
  '{name} mentioned you in a chat.': 'أشار {name} إليك في دردشة.',
  '{name} mentioned you in {title}.': 'أشار {name} إليك في {title}.',
  'New follower': 'متابِع جديد',
  'Follow request': 'طلب متابعة',
  'started following you.': 'بدأ متابعتك.',
  'requested to follow you.': 'طلب متابعتك.',
  'Follow request accepted': 'قُبل طلب المتابعة',
  'accepted your follow request.': 'قَبِل طلب متابعتك.',
  'A Stripe link starts with https://buy.stripe.com/':
    'يبدأ رابط Stripe بـ ⁦https://buy.stripe.com/⁩',
  'A PayPal link starts with https://paypal.me/ or https://www.paypal.com/':
    'يبدأ رابط PayPal بـ ⁦https://paypal.me/⁩ أو ⁦https://www.paypal.com/⁩',
  'A payment page link starts with https://': 'يبدأ رابط صفحة الدفع بـ https://',
  'All payment details together fit in 500 characters.':
    'يجب ألا يتجاوز مجموع تفاصيل الدفع 500 حرف.',
  'Pay by card (Stripe)': 'الدفع بالبطاقة (Stripe)',
  'Pay with PayPal': 'الدفع عبر PayPal',
  'Pay on its payment page': 'الدفع في صفحة الدفع الخاصة بها',
  '{a} and {b}': '{a} و{b}',
  '{names} and {more} more': '{names} وآخرون ({more})',
  'Define what this project should achieve and how strongly members care about each value.':
    'تحديد ما ينبغي أن يحققه هذا المشروع ومدى اهتمام الأعضاء بكل قيمة.',
  'Turn agreed values into a concrete production or operations plan.':
    'تحويل القيم المتفق عليها إلى خطة ملموسة للإنتاج أو التشغيل.',
  'Decide how outputs reach the people who need them.':
    'تحديد كيف تصل المنتجات إلى من يحتاجون إليها.',
  'Prepare inventory, materials, and acquisition steps before execution.':
    'تجهيز المخزون والمواد وخطوات الاقتناء قبل التنفيذ.',
  'Make it together, then share what’s made: plan sessions, register what was produced, and hand it out.':
    'نصنعه معًا ثم نتشارك ما صُنع: التخطيط للجلسات، وتسجيل ما أُنتج، وتوزيعه.',
  'Confirm execution is complete and ready for final closure.':
    'تأكيد اكتمال التنفيذ والاستعداد للإغلاق النهائي.',
  'The project has finished its lifecycle and is archived for reference.':
    'أتم المشروع دورته وحُفظ في الأرشيف للرجوع إليه.',
  'Define how the service will operate day to day.': 'تحديد كيفية عمل الخدمة يوميًا.',
  'Decide who can access the service and under what conditions.':
    'تحديد من يمكنه الوصول إلى الخدمة وبأي شروط.',
  'Run the service: anyone can ask for help in Requests, and members plan each request into a session.':
    'تشغيل الخدمة: يمكن لأي شخص طلب المساعدة في «الطلبات»، ويخطط الأعضاء لكل طلب في جلسة.',
  'One person offers this service.': 'يقدم هذه الخدمة شخص واحد.',
  'This personal service is closed and no longer takes requests.':
    'أُغلقت هذه الخدمة الشخصية ولم تعد تستقبل الطلبات.',
  'Gather interest and name the values this should serve.':
    'جمع الاهتمام وتسمية القيم التي ينبغي أن يخدمها هذا.',
  'The leading plan decides what this becomes: a project, a service or an event.':
    'الخطة المتصدرة تحدد ما سيصبح عليه هذا: مشروعًا أو خدمة أو فعالية.',
  'Gather interest and define the values this event should optimize for.':
    'جمع الاهتمام وتحديد القيم التي ينبغي أن تركز عليها هذه الفعالية.',
  'Propose schedules, locations, and staged plans for the event.':
    'اقتراح مواعيد وأماكن وخطط متعددة الخطوات للفعالية.',
  'Run scheduled event activities and fill roles.': 'تنفيذ أنشطة الفعالية المجدولة وشغل الأدوار.',
  'The event has ended; outcomes and history remain visible.':
    'انتهت الفعالية؛ وتبقى النتائج والسجل ظاهرة.',
  'Meet up: every session is on the calendar, so join one or add the next.':
    'حان وقت اللقاء: كل الجلسات في التقويم، ويمكن الانضمام إلى إحداها أو إضافة التالية.',
  'Build it together: plan work sessions, open pull requests and merge them.':
    'نبنيه معًا: التخطيط لجلسات العمل، وفتح طلبات السحب ودمجها.',
  'Look after the assets: record gifts, run funds and lend things out.':
    'العناية بالموارد: تسجيل الهبات، وإدارة الصناديق، وإعارة الأغراض.',
  'Current phase': 'المرحلة الحالية',
  Upcoming: 'قادمة',
  Complete: 'مكتملة',
  'Planning cannot advance until a plan clears quorum and approval.':
    'لا يمكن أن يتقدم التخطيط قبل أن تبلغ إحدى الخطط النصاب ونسبة الموافقة.',
  'distribution or access plan': 'خطة توزيع أو إتاحة',
  'production or operations plan': 'خطة إنتاج أو تشغيل',
  'This project needs an approved {kind} before it can advance.':
    'يحتاج هذا المشروع إلى {kind} تمت الموافقة عليها قبل أن يتقدم.',
  'A {kind} is waiting on quorum before this project can advance.':
    'لا يمكن لهذا المشروع أن يتقدم بعد: {kind} بانتظار النصاب.',
  'Check it, then send it to a vote': 'مراجعتها ثم إرسالها للتصويت',
  'What support does it answer?': 'ما التأييد الذي تلبيه؟',
  'Say how this plan meets the support people have shown, and what gap remains.':
    'كيف تلبي هذه الخطة التأييد الذي أبداه الناس، وما النقص المتبقي.',
  'What are the stages?': 'ما هي الخطوات؟',
  'Each stage gets a title and what happens in it. Hold ⠿ to reorder.':
    'لكل خطوة عنوان وما يحدث فيها. الضغط المطوّل على ⠿ لتغيير الترتيب.',
  'Which date should the event use?': 'ما تاريخ الفعالية؟',
  'What date range should the event cover?': 'من أي تاريخ إلى أي تاريخ تمتد الفعالية؟',
  'What are the start and finish times?': 'ما وقتا البداية والنهاية؟',
  'Marked plan days become the days where activity can be scheduled from the calendar.':
    'تصبح أيام الخطة المحددة الأيام التي يمكن جدولة الأنشطة فيها من التقويم.',
  'What is this plan called, and what does it do?': 'ما اسم هذه الخطة، وماذا تفعل؟',
  'A clear title, and what will happen.': 'عنوان واضح، وما سيحدث.',
  'One day, or several days in a row.': 'يوم واحد، أو عدة أيام متتالية.',
  'Where will this event happen?': 'أين ستُقام هذه الفعالية؟',
  'What is this meetup called, and what happens?': 'ما اسم هذا اللقاء، وماذا يحدث فيه؟',
  'A clear title, and what people do when they meet.': 'عنوان واضح، وما يفعله الناس عندما يلتقون.',
  'Members add each session as an activity, and people sign up to the ones they come to.':
    'يضيف الأعضاء كل جلسة كنشاط، ويسجّل الناس في الجلسات التي سيحضرونها.',
  'Where do you meet?': 'أين تلتقون؟',
  'What is this plan called, and what does it deliver?': 'ما اسم هذه الخطة، وماذا توفر؟',
  'A clear title, and how people will get what is made.':
    'عنوان واضح، وكيف سيحصل الناس على ما يُصنع.',
  'A clear title, and what will be made and how.': 'عنوان واضح، وما الذي سيُصنع وكيف.',
  'Where will distribution or access happen?': 'أين سيتم التوزيع أو الإتاحة؟',
  'This can be the same address as the production plan location.':
    'يمكن أن يكون العنوان نفسه الوارد في خطة الإنتاج.',
  'What type of production plan is this?': 'ما نوع خطة الإنتاج هذه؟',
  'Where will production or operations happen?': 'أين سيتم الإنتاج أو التشغيل؟',
  'Choose the primary project or production site.':
    'يلزم اختيار الموقع الرئيسي للمشروع أو الإنتاج.',
  'What is the official repository URL?': 'ما رابط المستودع الرسمي؟',
  'Link a public repository under AGPL v3. Assessors need a place they can verify, and the license keeps the software in the commons.':
    'يلزم ربط مستودع عام بترخيص AGPL v3. يحتاج المقيّمون إلى مكان يمكنهم التحقق منه، والترخيص يُبقي البرمجيات ضمن الموارد المشتركة.',
  'Will this service take requests?': 'هل ستستقبل هذه الخدمة الطلبات؟',
  'People outside the service can ask it for something. Members can change this later by a vote.':
    'يمكن لمن هم خارج الخدمة أن يطلبوا منها شيئًا. ويمكن للأعضاء تغيير هذا لاحقًا بالتصويت.',
  'Plan became leading': 'تصدرت الخطة',
  'A vote passed and your plan is now leading.': 'نجح تصويت وأصبحت خطتك المتصدرة الآن.',
  'A vote passed and your event plan is now leading.':
    'نجح تصويت وأصبحت خطة فعاليتك المتصدرة الآن.',
  'From {day}': 'من {day}',
  'Until {day}': 'حتى {day}',
  '{n} stages': {
    zero: 'لا خطوات',
    one: 'خطوة واحدة',
    two: 'خطوتان',
    few: '{n} خطوات',
    many: '{n} خطوة',
    other: '{n} خطوة',
  },
  'production plan': 'خطة إنتاج',
  'distribution plan': 'خطة توزيع',
  'operations plan': 'خطة تشغيل',
  'access plan': 'خطة إتاحة',
  'event plan': 'خطة فعالية',
  Standard: 'عادي',
  Software: 'برمجيات',
  'Commons management': 'إدارة الموارد المشتركة',
  project: 'مشروع',
  service: 'خدمة',
  'Standard {noun}': '{noun} من النوع العادي',
  'Software {noun}': '{noun} برمجيات',
  'Build or produce something new. Makes this a project.':
    'بناء شيء جديد أو إنتاجه. يجعل هذا مشروعًا.',
  'a project': 'مشروع',
  'Operations plan': 'خطة تشغيل',
  'Run or maintain something in use. Makes this a service.':
    'تشغيل شيء مستخدم أو صيانته. يجعل هذا خدمة.',
  'a service': 'خدمة',
  'Event plan': 'خطة فعالية',
  'Happens on a set date or dates. Makes this a public event.':
    'تحدث في تاريخ محدد أو تواريخ محددة. يجعل هذا فعالية عامة.',
  'a public event': 'فعالية عامة',
  'Meetup plan': 'خطة لقاء',
  'Meets regularly or whenever; members add sessions. Makes this a meetup.':
    'يلتقي بانتظام أو في أي وقت؛ ويضيف الأعضاء الجلسات. يجعل هذا لقاءً.',
  'a meetup': 'لقاء',
  'makes this {kind}': 'والنتيجة: {kind}',
  'Not really': 'ليس حقًا',
  Unsure: 'لا أدري',
  Mostly: 'إلى حد كبير',
  'Yes, fully': 'نعم، تمامًا',
  Clarity: 'الوضوح',
  'Clear what and why?': 'هل المضمون والسبب واضحان؟',
  Achievable: 'قابلية التحقيق',
  'Realistically achievable?': 'هل يمكن تحقيقها واقعيًا؟',
  Timing: 'التوقيت',
  'Timing realistic?': 'هل التوقيت واقعي؟',
  'Place appropriate and accessible?': 'هل المكان مناسب ويسهل الوصول إليه؟',
  Approach: 'الأسلوب',
  'Production approach appropriate?': 'هل أسلوب الإنتاج مناسب؟',
  'Repository clear enough?': 'هل المستودع واضح بما يكفي؟',
  Access: 'الإتاحة',
  'Access and requests appropriate?': 'هل الإتاحة والطلبات مناسبة؟',
  'Shared value': 'قيمة مشتركة',
  'How well does it satisfy "{value}"?': 'إلى أي مدى تحقق القيمة «{value}»؟',
  'Not rated': 'بلا تقييم',
  Leading: 'المتصدرة',
  Tied: 'تعادل',
  '{percent}% approved · {yes} yes · {no} no': 'الموافقة {percent}% · نعم: {yes} · لا: {no}',
  'Activity here is for direct mutual use only. Do not charge fees, sell outputs, gate participation with money, or use this to earn income.':
    'النشاط هنا للاستخدام المتبادل المباشر فقط. يُمنع فرض رسوم أو بيع المنتجات أو اشتراط المال للمشاركة أو استخدام هذا لكسب دخل.',
  'Projects and services on Social Production are for direct community use. Nothing produced or offered may be sold, and pooled costs cover materials only — not profit.':
    'المشاريع والخدمات في Social Production للاستخدام المباشر من المجتمع. لا يجوز بيع أي شيء يُنتج أو يُقدَّم، والتكاليف المجمّعة تغطي المواد فقط — لا الربح.',
  'Events must stay free to join. Do not plan ticket sales, paid entry, or paid facilitation through this platform.':
    'يجب أن يبقى الانضمام إلى الفعاليات مجانيًا. يُمنع التخطيط لبيع تذاكر أو دخول مدفوع أو تيسير مدفوع عبر هذه المنصة.',
};
