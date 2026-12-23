import type { Entry } from '../languages.ts';

/** Safety steps on activities (ADR 0170). */
export const safety: Record<string, Entry> = {
  '(optional)': '(необязательно)',
  'A hard hat': 'Каска',
  'Adults only': 'Только взрослые',
  'Anything else?': 'Что-то ещё?',
  'Before you join, you’ll need': 'Чтобы присоединиться, вам понадобятся',
  'Eye protection': 'Защита для глаз',
  'Gear, training or a licence people must have':
    'Снаряжение, обучение или удостоверение, которые обязательны',
  Gloves: 'Перчатки',
  'Hard hat': 'Каска',
  'I have these, and I’ll follow the organiser’s safety instructions.':
    'У меня всё это есть, и я буду соблюдать указания организатора по безопасности.',
  'Licence or ticket': 'Удостоверение или допуск',
  'Missing something? Ask in the chat before you come.':
    'Чего-то не хватает? Спросите в чате до прихода.',
  'People tick these before they join': 'Люди отмечают это, прежде чем присоединиться',
  'Safety boots': 'Защитная обувь',
  'Safety steps': 'Меры безопасности',
  'This needs safety steps': 'Здесь нужны меры безопасности',
  'To be an adult': 'Быть совершеннолетним',
  'To do the training before you start': 'Пройти обучение до начала',
  'Training first': 'Сначала обучение',
  'What must people have?': 'Что должно быть у людей?',
  'Which licence or ticket?': 'Какое удостоверение или допуск?',
  'You are responsible for following the safety laws where you are.':
    'Вы отвечаете за соблюдение законов о безопасности там, где находитесь.',
  '{licence}. Bring it with you.': '{licence}. Возьмите с собой.',
  'Tick the safety steps before you join.':
    'Отметьте меры безопасности, прежде чем присоединиться.',
};
