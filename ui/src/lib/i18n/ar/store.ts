import type { Entry } from '../languages.ts';

/** Places looked up only when asked, and what deleting an account leaves (ADR 0185). */
export const store: Record<string, Entry> = {
  'About where you are, for the map’s “Use my location” button. Never used in the background.':
    'موقعك التقريبي، لزر «استخدام موقعي» في الخريطة. لا يُستخدم أبدًا في الخلفية.',
  'Delete your account any time in Settings. Nobody can act as you after that; your public posts stay, under your old name.':
    'يمكنك حذف حسابك في أي وقت من الإعدادات. بعد ذلك لا يستطيع أحد التصرف باسمك، وتبقى منشوراتك العامة باسمك القديم.',
  'Device location': 'موقع الجهاز',
  'If you also used the website, the seed keeps your private chats and sign-in records from there for {n} days, then deletes them for good.':
    'إذا كنت قد استخدمت الموقع أيضًا، فستحتفظ عقدة البذرة بدردشاتك الخاصة وسجلات دخولك منه لمدة {n} يومًا، ثم تحذفها نهائيًا.',
  'No places match.': 'لا أماكن مطابقة.',
  'Old keys that can’t do anything any more: in the app until you uninstall it, and on the seed if you used the website.':
    'مفاتيح قديمة لم تعد تستطيع فعل أي شيء: في التطبيق حتى إلغاء تثبيته، وعلى عقدة البذرة إذا كنت قد استخدمت الموقع.',
  'The 30 days are for people who used the website, where the seed holds a copy of their private chats. The phone and desktop apps remove theirs at once. Your other devices sign out when you next open them.':
    'مدة 30 يومًا تخص من استخدموا الموقع، حيث تحتفظ عقدة البذرة بنسخة من دردشاتهم الخاصة. أما تطبيقات الهاتف والحاسوب فتحذف نسختها فورًا. وتسجّل أجهزتك الأخرى الخروج عند فتحها في المرة التالية.',
  'The seed keeps the private chats and sign-in records it holds for you for {n} days, then deletes them for good.':
    'تحتفظ عقدة البذرة بما لديها من دردشاتك الخاصة وسجلات دخولك لمدة {n} يومًا، ثم تحذفها نهائيًا.',
  'This device removes its copy of your account and your private chats.':
    'يحذف هذا الجهاز نسخته من حسابك ودردشاتك الخاصة.',
};
