import type { Entry } from '../languages.ts';

export const part26: Record<string, Entry> = {
  'Paste a restricted key from Stripe: it starts with rk_live_ or rk_test_.':
    'يُلصق هنا مفتاح مقيَّد من Stripe: يبدأ بـ ⁦rk_live_⁩ أو ⁦rk_test_⁩.',
  "Only the body's purchasers open its project.": 'لا يفتح مشروع الجهة إلا مسؤولو الشراء فيها.',
  "That holding body isn't listed (yet).": 'هذه الجهة الحائزة غير مدرجة (بعد).',
  "The body's project opens once the network approves it.":
    'يُفتح مشروع الجهة بعد موافقة الشبكة عليها.',
  "This body's project is already open.": 'مشروع هذه الجهة مفتوح بالفعل.',
  'Board candidate/member not found': 'لم يُعثر على المرشح أو المشرف',
  'Volunteering as a moderator': 'التطوع للإشراف',
  'Voting on moderators': 'التصويت على المشرفين',
  "You can't vote on yourself.": 'لا يمكنك التصويت على نفسك.',
  'A community review found this account is a bot, so it is read-only.':
    'وجدت مراجعة المجتمع أن هذا الحساب بوت، لذا فهو للقراءة فقط.',
  'A re-review opens 30 days after the review': 'تتاح إعادة المراجعة بعد 30 يومًا من المراجعة',
  "A review cleared this account, so you can't mark it again for 30 days.":
    'برّأت مراجعة هذا الحساب، لذا لا يمكنك وضع علامة عليه مرة أخرى لمدة 30 يومًا.',
  'A review is already open': 'توجد مراجعة مفتوحة بالفعل',
  'Marking as a bot opens once a full member vouches for you.':
    'يتاح وضع علامة «بوت» بعد أن يزكّيك عضو كامل.',
  'No open review': 'لا مراجعة مفتوحة',
  'The one re-review has been used': 'استُخدمت إعادة المراجعة الوحيدة',
  "This account isn't paused": 'هذا الحساب غير موقوف',
  "You can't mark yourself.": 'لا يمكنك وضع علامة على نفسك.',
  "You can't vote on your own review": 'لا يمكنك التصويت على مراجعتك',
  'You can only pair your own device.': 'لا يمكنك إقران إلا جهازك.',
  'You cannot follow yourself': 'لا يمكنك متابعة نفسك',
  'Only its author can delete it.': 'لا يستطيع حذفه إلا كاتبه.',
  'Only posts and threads can be deleted.': 'لا يمكن حذف إلا المنشورات والنقاشات.',
  "That isn't listed.": 'هذا غير مدرج.',
  "That project isn't listed.": 'هذا المشروع غير مدرج.',
  'There is no privacy switch called {}.': 'لا يوجد خيار خصوصية بالاسم {}.',
  'Founding seat': 'مقعد تأسيسي',
  'Not yet: {e}. Or ask {VOUCHES_FOR_FULL} full members to vouch.':
    'ليس بعد: {e}. أو يمكن طلب التزكية من {VOUCHES_FOR_FULL} من الأعضاء الكاملين.',
  "Someone you vouched for was found to be a bot, so you can't vouch for 30 days.":
    'تبيّن أن حسابًا زكّيته بوت، لذا لا يمكنك التزكية لمدة 30 يومًا.',
  'You already have full standing.': 'لديك العضوية الكاملة بالفعل.',
  "You can't vouch for yourself.": 'لا يمكنك تزكية نفسك.',
  'The answer is too long.': 'الإجابة طويلة جدًا.',
  'The query is too long.': 'الاستعلام طويل جدًا.',
  'Unknown index route.': 'مسار فهرس غير معروف.',
  'A notice needs a short kind and category.': 'يحتاج الإشعار إلى نوع قصير وفئة قصيرة.',
  'A notice needs a title, and its text must be short.':
    'يحتاج الإشعار إلى عنوان، ويجب أن يكون نصه قصيرًا.',
  "A notice's link must be a path in the app.": 'يجب أن يكون رابط الإشعار مسارًا داخل التطبيق.',
  'Availability rule not found': 'لم يُعثر على قاعدة التوفر',
  'Booked through a service request.': 'تم الحجز عبر طلب خدمة.',
  'Join the project to take part in activities.': 'يلزم الانضمام إلى المشروع للمشاركة في الأنشطة.',
  'Only collective services plan requests into activities.':
    'لا تحوّل الطلبات إلى أنشطة إلا الخدمات الجماعية.',
  'Only personal-service projects support availability rules':
    'لا تدعم قواعد التوفر إلا مشاريع الخدمات الشخصية',
  'Only the service creator can edit availability':
    'لا يستطيع تعديل الأوقات المتاحة إلا منشئ الخدمة',
  'Someone else plans your request.': 'يتولى شخص آخر التخطيط لطلبك.',
  "This project isn't set up.": 'لم يكتمل إعداد هذا المشروع.',
  'Activity has not ended yet': 'لم ينتهِ النشاط بعد',
  'Only assigned participants can set participant completion':
    'لا يستطيع تحديد إتمام المشاركين إلا المشاركون المعيَّنون',
  "This activity hasn't reached your node yet.": 'لم يصل هذا النشاط إلى عقدتك بعد.',
  'Only participants or the requester can rate activities':
    'لا يستطيع تقييم الأنشطة إلا المشاركون أو صاحب الطلب',
  'Activities can only be created during the activity phase':
    'لا يمكن إنشاء الأنشطة إلا في مرحلة النشاط',
  'An activity has to start in the future.': 'يجب أن يبدأ النشاط في المستقبل.',
  'No such role.': 'لا يوجد دور كهذا.',
  'Only project members can suggest a role': 'لا يستطيع اقتراح شخص لدور إلا أعضاء المشروع',
  'Only the creator or chosen organizers can create activities for this event':
    'لا يستطيع إنشاء أنشطة لهذه الفعالية إلا المنشئ أو المنظمون المختارون',
  "Only the person asking adds a help request's activity.":
    'لا يضيف نشاط طلب المساعدة إلا صاحب الطلب.',
  'Only the person offering this service adds its activities.':
    'لا يضيف أنشطة هذه الخدمة إلا الشخص الذي يقدمها.',
  'Only the suggested user can decline': 'لا يستطيع الرفض إلا المستخدم المقترح',
  'Role is already full': 'اكتمل عدد هذا الدور بالفعل',
  'Role not found': 'لم يُعثر على الدور',
  'Roles are locked once an activity has ended.': 'تُقفل الأدوار بعد انتهاء النشاط.',
  'Suggest someone else for this role': 'يلزم اقتراح شخص آخر لهذا الدور',
  "This suggestion hasn't reached your node yet.": 'لم يصل هذا الاقتراح إلى عقدتك بعد.',
  "Threads and posts don't have activities.": 'لا أنشطة للنقاشات والمنشورات.',
  'You already have a role in this activity.': 'لديك دور بالفعل في هذا النشاط.',
  "That asset isn't recorded.": 'هذا المورد غير مسجَّل.',
  "That holding body isn't approved, so it can't hold new assets or funds.":
    'هذه الجهة الحائزة غير معتمدة، لذا لا يمكنها حيازة موارد أو صناديق جديدة.',
  'Record assets in the project that manages them.': 'يجب تسجيل الموارد في المشروع الذي يديرها.',
  'Start a fund from the project raising it.': 'يجب بدء الصندوق من المشروع الذي يجمع المال له.',
  'That payment is already recorded.': 'هذه الدفعة مسجَّلة بالفعل.',
  'That message was deleted.': 'حُذفت هذه الرسالة.',
  'Too many comments at once.': 'تعليقات كثيرة جدًا دفعة واحدة.',
  'A title is 1–200 characters.': 'يكون العنوان من 1 إلى 200 حرف.',
  'Add up to {PHOTOS_MAX} photos.': 'الحد الأقصى للصور: {PHOTOS_MAX}.',
  'Only its author can change this.': 'لا يستطيع تغيير هذا إلا كاتبه.',
  'This already has its photos.': 'لهذا صوره بالفعل.',
  'Only full members vote on reports.': 'لا يصوّت على البلاغات إلا الأعضاء الكاملون.',
  'No space chosen for this call.': 'لم تُختر مساحة لهذه المكالمة.',
  "This comment isn't here yet. Try again in a moment.":
    'لم يصل هذا التعليق إلى هنا بعد. يُرجى إعادة المحاولة بعد قليل.',
  'Join the project to propose changes.': 'يلزم الانضمام إلى المشروع لاقتراح تغييرات.',
  'Every member from when this was proposed is already counted.':
    'كل من كان عضوًا عند تقديم هذا المقترح محسوب بالفعل.',
  'Join the project to challenge a decision.': 'يلزم الانضمام إلى المشروع للطعن في قرار.',
  'The time to challenge this decision has passed.': 'انتهت مدة الطعن في هذا القرار.',
  "This proposal hasn't reached your node yet.": 'لم يصل هذا المقترح إلى عقدتك بعد.',
  'Its list opens once members confirm it.': 'تُفتح قائمته بعد أن يؤكده الأعضاء.',
  'This one has no list: take what you need.': 'لا قائمة لهذا: يأخذ كل شخص حاجته.',
  "You're already on the list.": 'اسمك في القائمة بالفعل.',
  "Nothing's left at this hand-out.": 'لم يتبقَّ شيء في جلسة التوزيع هذه.',
  'Only {l} left for them.': 'المتبقي لهذا الشخص: {l} فقط.',
  'People are ticked off while the hand-out is under way.':
    'يُسجَّل استلام الأشخاص أثناء جلسة التوزيع.',
  "They said they didn't get one. Talk it through; they can tick themselves.":
    'قال هذا الشخص إنه لم يستلم واحدًا. يحسن التفاهم معه؛ ويمكنه تسجيل الاستلام بنفسه.',
  "They're already ticked off at this hand-out.":
    'سُجّل استلام هذا الشخص بالفعل في جلسة التوزيع هذه.',
  "They're not on the list.": 'هذا الشخص ليس في القائمة.',
  "This isn't in stock.": 'هذا غير متوفر في المخزون.',
  'Cannot link a record to itself.': 'لا يمكن ربط سجل بنفسه.',
  'Keep the link label to 120 characters.': 'يجب ألا يتجاوز وصف الرابط 120 حرفًا.',
  'Link not found.': 'لم يُعثر على الرابط.',
  'Only project members can perform this action.':
    'لا يستطيع القيام بهذا الإجراء إلا أعضاء المشروع.',
  'Only the creator or co-organizers can link this event.':
    'لا يستطيع ربط هذه الفعالية إلا المنشئ أو المنظمون المشاركون.',
  'Say why these should be linked.': 'يلزم ذكر سبب الربط.',
  'A project can only move to its next phase.': 'لا يمكن للمشروع أن ينتقل إلا إلى مرحلته التالية.',
  'A project can only return to an earlier planning phase.':
    'لا يمكن للمشروع أن يعود إلا إلى مرحلة تخطيط سابقة.',
  'A project converts after its Proposal phase and before it closes.':
    'يُحوَّل المشروع بعد مرحلة المقترح وقبل إغلاقه.',
  'A vote is already open — approve or reject it first.':
    'يوجد تصويت مفتوح بالفعل — تلزم الموافقة عليه أو رفضه أولًا.',
  'Add a reason before submitting this conversion.': 'يلزم إضافة سبب قبل إرسال هذا التحويل.',
  'Add a reason before submitting this return request.': 'يلزم إضافة سبب قبل إرسال طلب العودة هذا.',
  'An approved plan is required before advancing this project phase.':
    'تلزم خطة تمت الموافقة عليها قبل تقدم مرحلة هذا المشروع.',
  'It has already moved: it is in {} now.': 'حدث الانتقال بالفعل. المرحلة الحالية: {}.',
  "Organizer-controlled events can't return to Proposal.":
    'لا يمكن للفعاليات التي يديرها المنظمون العودة إلى مرحلة المقترح.',
  'Planning opens once support is above 66% of all signals.':
    'يُفتح التخطيط عندما يتجاوز التأييد 66% من كل الإشارات.',
  'A rating is between 1 and 5.': 'يكون التقييم بين 1 و5.',
  'Join the project to rate its plans.': 'يلزم الانضمام إلى المشروع لتقييم خططه.',
  'Only plans are rated.': 'لا يُقيَّم إلا الخطط.',
  'Plans can only be submitted during the matching lifecycle phase.':
    'لا يمكن تقديم الخطط إلا في المرحلة المناسبة لها.',
  "This plan hasn't reached your node yet.": 'لم تصل هذه الخطة إلى عقدتك بعد.',
  'This project mode does not take this kind of plan.':
    'لا يقبل هذا النوع من المشاريع هذا النوع من الخطط.',
  'Unknown plan criterion.': 'معيار خطة غير معروف.',
  'On #platform projects platform moderators merge; there is no capability to grant':
    'في مشاريع ⁦#platform⁩ يتولى مشرفو المنصة الدمج؛ ولا توجد صلاحية لمنحها',
  'Only members with merge capability can record merges':
    'لا يستطيع تسجيل عمليات الدمج إلا الأعضاء الذين لديهم صلاحية الدمج',
  'Only platform moderators record merges on #platform projects':
    'لا يسجل عمليات الدمج في مشاريع ⁦#platform⁩ إلا مشرفو المنصة',
  'Only project members can perform this action': 'لا يستطيع القيام بهذا الإجراء إلا أعضاء المشروع',
  'Pull request must be approved before merge recording':
    'تلزم الموافقة على طلب السحب قبل تسجيل الدمج',
  'Related pull request not found': 'لم يُعثر على طلب السحب المرتبط',
  'Software governance requires a software project': 'تتطلب إدارة البرمجيات مشروع برمجيات',
  'It can only follow a batch of this project.': 'لا يمكن أن يتبع إلا دفعة إنتاج من هذا المشروع.',
  'Members are already voting on this arrival.': 'يصوّت الأعضاء بالفعل على هذا الوصول.',
  "Members check what's in stock.": 'يتحقق الأعضاء مما هو في المخزون.',
  'Only a delivery to this project arrives.': 'لا يصل إلا ما يُوصَّل إلى هذا المشروع.',
  'Pick one of the ways the distribution plan allows.':
    'يلزم اختيار إحدى الطرق التي تسمح بها خطة التوزيع.',
  "Pick one of the ways this project's plan allows.":
    'يلزم اختيار إحدى الطرق التي تسمح بها خطة هذا المشروع.',
  "Only the receiver disputes someone else's tick.":
    'لا يعترض على تسجيل استلام قام به شخص آخر إلا المستلم نفسه.',
};
