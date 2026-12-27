import type { Entry } from '../languages.ts';

/** Deleting a private chat for yourself (ADR 0197). */
export const deleteChat: Record<string, Entry> = {
  'Chat deleted': 'حُذفت المحادثة',
  'A request in this chat still waits for an answer. Settle or cancel it first.':
    'لا يزال طلب في هذه المحادثة ينتظر ردًا. يجب إنهاؤه أو إلغاؤه أولًا.',
  'Also delete its messages': 'حذف رسائلها أيضًا',
  'Checking…': 'جارٍ التحقق…',
  'Could not delete the chat.': 'تعذر حذف المحادثة.',
  'Delete anyway': 'الحذف رغم ذلك',
  'Delete this chat?': 'حذف هذه المحادثة؟',
  'From all your devices': 'من جميع أجهزتك',
  'From all your devices. You can’t come back to this group afterwards.':
    'من جميع أجهزتك. لن تمكنك العودة إلى هذه المجموعة بعد ذلك.',
  'Its messages and photos go from all your devices, and you can’t bring them back. A device that is off deletes them when you next open the app there.':
    'تُحذف رسائلها وصورها من جميع أجهزتك ولا يمكن استعادتها. الجهاز المغلق يحذفها عند فتح التطبيق عليه في المرة القادمة.',
  'The rest goes from all your devices, and you can’t bring it back.':
    'يُحذف الباقي من جميع أجهزتك ولا يمكن استعادته.',
  'Until someone writes': 'حتى يكتب أحد',
  'You deleted the earlier messages. {name} still has them.':
    'حذفتَ الرسائل السابقة. لا تزال لدى {name}.',
  'You deleted this chat.': 'حُذفت هذه المحادثة من طرفك.',
  "You'll stop getting its messages. Everyone else keeps theirs.":
    'لن تصلك رسائلها بعد الآن. يحتفظ الآخرون برسائلهم.',
  "You'll stop getting its messages. You started it, so the longest-standing member takes over managing it.":
    'لن تصلك رسائلها بعد الآن. المجموعة من إنشائك، لذا يتولى إدارتها أقدم الأعضاء.',
  '{name} deleted the messages above. You still have them.':
    'حذف {name} الرسائل أعلاه. لا تزال لديك.',
  '{name} keeps their copy. Files you saved stay too.':
    'يحتفظ {name} بنسخته. وتبقى الملفات التي حفظتها أيضًا.',
  '{n} messages may not have reached {name} yet. If you delete now, they may never arrive.': {
    zero: 'وصلت كل الرسائل إلى {name}.',
    one: 'رسالة واحدة ربما لم تصل إلى {name} بعد. عند الحذف الآن قد لا تصل أبدًا.',
    two: 'رسالتان ربما لم تصلا إلى {name} بعد. عند الحذف الآن قد لا تصلان أبدًا.',
    few: '{n} رسائل ربما لم تصل إلى {name} بعد. عند الحذف الآن قد لا تصل أبدًا.',
    many: '{n} رسالة ربما لم تصل إلى {name} بعد. عند الحذف الآن قد لا تصل أبدًا.',
    other: '{n} رسالة ربما لم تصل إلى {name} بعد. عند الحذف الآن قد لا تصل أبدًا.',
  },
};
