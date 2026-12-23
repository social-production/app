import type { Entry } from '../languages.ts';

/** Reading a chat back to its start, and saved copies of it (ADR 0169, 0171). */
export const chats: Record<string, Entry> = {
  'Older messages': 'Более старые сообщения',
  'Loading older messages…': 'Загружаем более старые сообщения…',
  "Older messages didn't load.": 'Более старые сообщения не загрузились.',
  'This is the start of the chat.': 'Это начало чата.',
  '{n} older messages are on devices that are offline now.': {
    one: '{n} старое сообщение хранится на устройстве, которое сейчас не в сети.',
    few: '{n} старых сообщения хранятся на устройствах, которые сейчас не в сети.',
    many: '{n} старых сообщений хранятся на устройствах, которые сейчас не в сети.',
  },
  '{n} messages aren’t in it, because nobody who has them is online. Try again later.': {
    one: 'Не вошло {n} сообщение: никого из тех, у кого оно есть, нет в сети. Попробуйте позже.',
    few: 'Не вошли {n} сообщения: никого из тех, у кого они есть, нет в сети. Попробуйте позже.',
    many: 'Не вошли {n} сообщений: никого из тех, у кого они есть, нет в сети. Попробуйте позже.',
  },
  'New posts': 'Новые публикации',
  'A new version is ready': 'Вышла новая версия',
  'Your phone downloads it and asks you to confirm.':
    'Телефон скачает её и попросит подтвердить установку.',
  'The app restarts to finish.': 'В конце приложение перезапустится.',
  'Update [the app]': 'Обновить',
};
