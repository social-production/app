/** Russian, part of the catalogue (ADR 0114; see ../ru.ts). */
import type { Entry } from '../languages.ts';

export const part69: Record<string, Entry> = {
  '{n} spots left': {
    one: 'Осталось {n} место',
    few: 'Осталось {n} места',
    many: 'Осталось {n} мест',
  },
  'Hide at {n} votes cast': 'Скрыть при {n} поданных голосах',
  'Hidden at {n} votes cast': 'Скрыто при {n} поданных голосах',
  "{n} members who joined before this was proposed aren't counted. Challenge the count in the Participation tab.":
    {
      one: '{n} участник, присоединившийся до этого предложения, не учтён. Оспорить подсчёт можно на вкладке «Участие».',
      few: '{n} участника, присоединившиеся до этого предложения, не учтены. Оспорить подсчёт можно на вкладке «Участие».',
      many: '{n} участников, присоединившихся до этого предложения, не учтены. Оспорить подсчёт можно на вкладке «Участие».',
    },
  complete: 'завершена',
  current: 'текущая',
  future: 'впереди',
  'Show who made this map': 'Показать, кто сделал эту карту',
  'Map marker': 'Метка на карте',
  'Drag to turn the map, tap to face north':
    'Потяните, чтобы повернуть карту; нажмите — север сверху',
  'Zoom in': 'Приблизить',
  'Zoom out': 'Отдалить',
  "This page isn't available": 'Эта страница недоступна',
  'This page could not open': 'Не удалось открыть страницу',
  'It may be private, or it may have been removed.': 'Возможно, она закрытая или её удалили.',
  'Check your connection, then reload the page.': 'Проверьте подключение и обновите страницу.',
  'Go home': 'На главную',
  // Words with two meanings (ADR 0166).
  'Read [action]': 'Читать',
  'Open [state]': 'Открыто',
  'Open [access]': 'Открытый',
  'Light [storage]': 'Облегчённый',
  'Post [action]': 'Опубликовать',
  'Saving your account to the network…': 'Сохраняем ваш аккаунт в сети…',
  'Signing out removes your account from this device, so other computers need a full copy first. This can take a few minutes. Keep the app open.':
    'При выходе аккаунт удаляется с этого устройства, поэтому сначала полная копия должна появиться на других компьютерах. Это может занять несколько минут. Не закрывайте приложение.',
  'Stay signed in': 'Остаться в аккаунте',
  'Saving your private chats…': 'Сохраняем ваши личные чаты…',
  'Your account is saved. {n} private chats or events haven’t fully reached the other people in them yet. They may need to open the app first.':
    {
      one: 'Аккаунт сохранён. {n} личный чат или закрытое событие ещё не полностью дошли до других участников. Возможно, им нужно сначала открыть приложение.',
      few: 'Аккаунт сохранён. {n} личных чата или закрытых события ещё не полностью дошли до других участников. Возможно, им нужно сначала открыть приложение.',
      many: 'Аккаунт сохранён. {n} личных чатов или закрытых событий ещё не полностью дошли до других участников. Возможно, им нужно сначала открыть приложение.',
    },
  'Telling the network your account is closed…': 'Сообщаем сети, что ваш аккаунт закрыт…',
  'This can take a few minutes. Keep the app open.':
    'Это может занять несколько минут. Не закрывайте приложение.',
  'You could lose your account for good': 'Вы можете навсегда потерять аккаунт',
  'This device may hold the only full copy. If you sign out now, your profile, history and chats may be lost for good. Your 24 words won’t bring them back.':
    'Возможно, единственная полная копия находится на этом устройстве. Если выйти сейчас, профиль, история и чаты могут пропасть навсегда. Ваши 24 слова их не вернут.',
  'You could lose private chats for good': 'Вы можете навсегда потерять личные чаты',
  'Your account is saved, but this device may hold the only copy of some private chats or events. If you sign out now, what you wrote there may be lost for good.':
    'Аккаунт сохранён, но единственная копия некоторых личных чатов или закрытых событий, возможно, находится на этом устройстве. Если выйти сейчас, написанное там может пропасть навсегда.',
  'Others may still see your account': 'Другие могут по-прежнему видеть ваш аккаунт',
  'The network may not know yet that your account is closed. If you sign out now, it may never find out.':
    'Сеть, возможно, ещё не знает, что ваш аккаунт закрыт. Если выйти сейчас, она может так и не узнать об этом.',
  // Accent colours (Settings › Appearance).
  Green: 'Зелёный',
  Blue: 'Синий',
  Purple: 'Фиолетовый',
  Orange: 'Оранжевый',
  Pink: 'Розовый',
  Teal: 'Бирюзовый',
};
