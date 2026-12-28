/** Russian, part of the catalogue (ADR 0114; see ../ru.ts): likes and replies on a profile's
 * comment rows. */
import type { Entry } from '../languages.ts';

export const part28: Record<string, Entry> = {
  Replies: 'Ответы',
  '{n} replies': { one: '{n} ответ', few: '{n} ответа', many: '{n} ответов' },
  'New messages in your direct and group chats. Muted chats stay quiet.':
    'Новые сообщения в ваших личных и групповых чатах. Чаты без звука не беспокоят.',
  'Your phone needs your OK once. Until then a locked phone rings, but shows only a small message instead of the call.':
    'Телефону один раз нужно ваше разрешение. До этого заблокированный телефон звонит, но показывает только маленькое сообщение вместо звонка.',
};
