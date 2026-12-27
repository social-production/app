import type { Entry } from '../languages.ts';

/** The words of what the owner agreed to on 26 Dec 2026 (#636): borrowing, requests, follows. */
export const agreed: Record<string, Entry> = {
  'Ask to borrow': 'Попросить на время',
  'Ask to borrow {n} items': 'Попросить предметы: {n}',
  'Both sides said yes': 'Обе стороны согласны',
  'Both sides vote on it': 'Голосуют обе стороны',
  'Look for what the network already has first. What you ask to borrow is voted on in Take part.':
    'Сначала поищите то, что уже есть в сети. За то, что вы хотите взять, голосуют в «Участвовать».',
  'Nothing here can be borrowed yet.': 'Здесь пока нечего взять.',
  "Only the person asking adds a request's activity.":
    'Активность запроса добавляет только тот, кто просит.',
  "Requests don't take proposals.": 'Запросы не принимают предложений.',
  'Someone else has asked for this for overlapping dates. Both go to a vote; the first to pass gets it.':
    'Кто-то уже попросил это на пересекающиеся даты. Обе просьбы идут на голосование; получит тот, кто пройдёт первым.',
  'When you ask to borrow again, the others see this as a flag; nothing is blocked.':
    'Когда вы снова попросите что-то взять, другие увидят эту отметку; ничего не блокируется.',
  'You borrow it in your name and answer for it until it’s back. The lending group sees only “A private event”.':
    'Вы берёте это на своё имя и отвечаете, пока не вернёте. Группа, которая даёт, видит только «Закрытое событие».',
  'You can answer in Notifications or on your profile.':
    'Ответить можно в уведомлениях или в своём профиле.',
  '{n} people want to follow you.': {
    one: '{n} человек хочет подписаться на вас.',
    few: '{n} человека хотят подписаться на вас.',
    many: '{n} человек хотят подписаться на вас.',
  },
  'Your profile': 'Ваш профиль',
};
