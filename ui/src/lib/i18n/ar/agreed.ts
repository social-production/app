import type { Entry } from '../languages.ts';

/** The words of what the owner agreed to on 26 Dec 2026 (#636): borrowing, requests, follows. */
export const agreed: Record<string, Entry> = {
  'Ask to borrow': 'طلب استعارة',
  'Ask to borrow {n} items': 'طلب استعارة الأغراض ({n})',
  'Both sides said yes': 'وافق الطرفان',
  'Both sides vote on it': 'يصوّت الطرفان',
  'Look for what the network already has first. What you ask to borrow is voted on in Take part.':
    'ابحث أولًا عمّا لدى الشبكة. ما تطلب استعارته يُصوَّت عليه في «المشاركة».',
  'Nothing here can be borrowed yet.': 'لا يوجد هنا ما يمكن استعارته بعد.',
  "Only the person asking adds a request's activity.": 'لا يضيف نشاط الطلب إلا صاحب الطلب.',
  "Requests don't take proposals.": 'لا تقبل الطلبات مقترحات.',
  'Someone else has asked for this for overlapping dates. Both go to a vote; the first to pass gets it.':
    'طلب شخص آخر هذا في تواريخ متداخلة. يُصوَّت على الاثنين، ومن يُقبل أولًا يحصل عليه.',
  'When you ask to borrow again, the others see this as a flag; nothing is blocked.':
    'عند طلب استعارة أخرى يرى الآخرون هذا كعلامة؛ ولا يُمنع شيء.',
  'You borrow it in your name and answer for it until it’s back. The lending group sees only “A private event”.':
    'الاستعارة باسمك وأنت المسؤول حتى الإعادة. لا ترى المجموعة المُعيرة سوى «فعالية خاصة».',
  'You can answer in Notifications or on your profile.':
    'يمكنك الرد في الإشعارات أو في ملفك الشخصي.',
  '{n} people want to follow you.': {
    zero: 'لا أحد يريد متابعتك.',
    one: 'شخص واحد يريد متابعتك.',
    two: 'شخصان يريدان متابعتك.',
    few: '{n} أشخاص يريدون متابعتك.',
    many: '{n} شخصًا يريدون متابعتك.',
    other: '{n} شخص يريدون متابعتك.',
  },
  'Your profile': 'ملفك الشخصي',
};
