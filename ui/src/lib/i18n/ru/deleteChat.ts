import type { Entry } from '../languages.ts';

/** Deleting a private chat for yourself (ADR 0197). */
export const deleteChat: Record<string, Entry> = {
  'Chat deleted': 'Чат удалён',
  'A request in this chat still waits for an answer. Settle or cancel it first.':
    'Запрос в этом чате ещё ждёт ответа. Сначала завершите или отмените его.',
  'Also delete its messages': 'Удалить и сообщения',
  'Checking…': 'Проверяем…',
  'Could not delete the chat.': 'Не удалось удалить чат.',
  'Delete anyway': 'Всё равно удалить',
  'Delete this chat?': 'Удалить этот чат?',
  'From all your devices': 'Со всех ваших устройств',
  'From all your devices. You can’t come back to this group afterwards.':
    'Со всех ваших устройств. Вернуться в эту группу будет нельзя.',
  'Its messages and photos go from all your devices, and you can’t bring them back. A device that is off deletes them when you next open the app there.':
    'Сообщения и фото исчезнут со всех ваших устройств, вернуть их нельзя. Выключенное устройство удалит их, когда вы в следующий раз откроете там приложение.',
  'The rest goes from all your devices, and you can’t bring it back.':
    'Остальное исчезнет со всех ваших устройств, вернуть это нельзя.',
  'Until someone writes': 'Пока кто-нибудь не напишет',
  'You deleted the earlier messages. {name} still has them.':
    'Вы удалили прежние сообщения. У {name} они остались.',
  'You deleted this chat.': 'Вы удалили этот чат.',
  "You'll stop getting its messages. Everyone else keeps theirs.":
    'Сообщения группы больше не будут приходить. У остальных они останутся.',
  "You'll stop getting its messages. You started it, so the longest-standing member takes over managing it.":
    'Сообщения группы больше не будут приходить. Вы её создали, поэтому управлять ею станет самый давний участник.',
  '{name} deleted the messages above. You still have them.':
    '{name}: сообщения выше удалены. У вас они остались.',
  '{name} keeps their copy. Files you saved stay too.':
    'У {name} останется своя копия. Сохранённые вами файлы тоже останутся.',
  '{n} messages may not have reached {name} yet. If you delete now, they may never arrive.': {
    one: '{n} сообщение возможно, ещё не дошло до {name}. Если удалить сейчас, оно может не дойти никогда.',
    few: '{n} сообщения возможно, ещё не дошли до {name}. Если удалить сейчас, они могут не дойти никогда.',
    many: '{n} сообщений возможно, ещё не дошли до {name}. Если удалить сейчас, они могут не дойти никогда.',
  },
};
