import type { Entry } from '../languages.ts';

/** The links on the map and the commons pages, redrawn on 23 December 2026. */
export const linksCommons: Record<string, Entry> = {
  'Back to {title}': 'العودة إلى {title}',
  'Fold the links away': 'طي الروابط',
  'Go to where it’s kept': 'انتقل إلى مكان حفظه',
  'Its links': 'روابطه',
  'Lent out': 'المُعار',
  'Linked to 1 place': 'مرتبط بمكان واحد',
  'Linked to {n} places': 'مرتبط بأماكن عددها {n}',
  'Members voted to link': 'صوّت الأعضاء على الربط',
  'Needs attention': 'يحتاج إلى انتباه',
  'Non-profits that legally hold the commons. Members of the network vote on each one.':
    'منظمات غير ربحية تحوز الموارد المشتركة قانونيًا. يصوّت أعضاء الشبكة على كل واحدة منها.',
  'Not on the map': 'ليس على الخريطة',
  'Projects that look after commons for the network.':
    'مشاريع تعتني بالموارد المشتركة من أجل الشبكة.',
  'See its links': 'عرض روابطه',
  'See these links on the map': 'عرض هذه الروابط على الخريطة',
  'Show the links': 'إظهار الروابط',
  Things: 'الأشياء',
  'What’s here': 'ما يوجد هنا',
  'Whole web': 'الشبكة كلها',
  'With us': 'لدينا',
  '{n} free': 'المتاح: {n}',
  '{n} funds': {
    zero: 'لا صناديق',
    one: 'صندوق واحد',
    two: 'صندوقان',
    few: '{n} صناديق',
    many: '{n} صندوقًا',
    other: '{n} صندوق',
  },
  '{n} left': 'المتبقي: {n}',
  '{n} of {m} free': 'المتاح: {n} من {m}',
  '{n} things': {
    zero: 'لا أشياء',
    one: 'شيء واحد',
    two: 'شيئان',
    few: '{n} أشياء',
    many: '{n} شيئًا',
    other: '{n} شيء',
  },
};
