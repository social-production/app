import type { Entry } from '../languages.ts';

/** Places looked up only when asked, and what deleting an account leaves (ADR 0185). */
export const store: Record<string, Entry> = {
  'About where you are, for the map’s “Use my location” button. Never used in the background.':
    'Ваше примерное местоположение, для кнопки карты «Моё местоположение». Никогда не используется в фоне.',
  'Delete your account any time in Settings. Nobody can act as you after that; your public posts stay, under your old name.':
    'Удалить аккаунт можно в любой момент в настройках. После этого никто не сможет действовать от вашего имени; ваши публичные посты останутся под прежним именем.',
  'Device location': 'Местоположение устройства',
  'If you also used the website, the seed keeps your private chats and sign-in records from there for {n} days, then deletes them for good.':
    'Если вы пользовались и сайтом, seed-узел хранит ваши личные чаты и записи о входах оттуда ещё {n} дней, а затем удаляет их навсегда.',
  'No places match.': 'Подходящих мест нет.',
  'Old keys that can’t do anything any more: in the app until you uninstall it, and on the seed if you used the website.':
    'Старые ключи, которые больше ни на что не годятся: в приложении, пока вы его не удалите, и на seed-узле, если вы пользовались сайтом.',
  'The 30 days are for people who used the website, where the seed holds a copy of their private chats. The phone and desktop apps remove theirs at once. Your other devices sign out when you next open them.':
    '30 дней относятся к тем, кто пользовался сайтом: там seed-узел хранит копию их личных чатов. Приложения для телефона и компьютера удаляют свою копию сразу. Другие ваши устройства выйдут из аккаунта, когда вы их откроете.',
  'The seed keeps the private chats and sign-in records it holds for you for {n} days, then deletes them for good.':
    'Seed-узел хранит ваши личные чаты и записи о входах ещё {n} дней, а затем удаляет их навсегда.',
  'This device removes its copy of your account and your private chats.':
    'Это устройство удалит свою копию вашего аккаунта и личных чатов.',
};
