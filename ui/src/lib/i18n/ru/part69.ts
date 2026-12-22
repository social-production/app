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
};
