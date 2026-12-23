import type { Entry } from '../languages.ts';

/** Reading a chat back to its start, and saved copies of it (ADR 0169, 0171). */
export const chats: Record<string, Entry> = {
  'Older messages': 'رسائل أقدم',
  'Loading older messages…': 'جارٍ تحميل الرسائل الأقدم…',
  "Older messages didn't load.": 'لم يتم تحميل الرسائل الأقدم.',
  'This is the start of the chat.': 'هذه بداية المحادثة.',
  '{n} older messages are on devices that are offline now.': {
    zero: 'لا رسائل أقدم على أجهزة غير متصلة.',
    one: 'رسالة أقدم واحدة موجودة على جهاز غير متصل الآن.',
    two: 'رسالتان أقدم موجودتان على أجهزة غير متصلة الآن.',
    few: '{n} رسائل أقدم موجودة على أجهزة غير متصلة الآن.',
    many: '{n} رسالة أقدم موجودة على أجهزة غير متصلة الآن.',
    other: '{n} رسالة أقدم موجودة على أجهزة غير متصلة الآن.',
  },
  '{n} messages aren’t in it, because nobody who has them is online. Try again later.': {
    zero: 'لا رسائل ناقصة.',
    one: 'تنقص رسالة واحدة، لأن من لديهم نسخة منها غير متصلين. حاول لاحقًا.',
    two: 'تنقص رسالتان، لأن من لديهم نسخة منهما غير متصلين. حاول لاحقًا.',
    few: 'تنقص {n} رسائل، لأن من لديهم نسخة منها غير متصلين. حاول لاحقًا.',
    many: 'تنقص {n} رسالة، لأن من لديهم نسخة منها غير متصلين. حاول لاحقًا.',
    other: 'تنقص {n} رسالة، لأن من لديهم نسخة منها غير متصلين. حاول لاحقًا.',
  },
  'New posts': 'منشورات جديدة',
  'A new version is ready': 'يتوفر إصدار جديد',
  'Your phone downloads it and asks you to confirm.': 'ينزّله هاتفك ثم يطلب منك تأكيد التثبيت.',
  'The app restarts to finish.': 'يُعاد تشغيل التطبيق عند الانتهاء.',
  'Update [app]': 'تحديث',
  'Not now': 'ليس الآن',
};
