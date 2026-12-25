import type { Entry } from '../languages.ts';

/** Help the network while charging (ADR 0183). */
export const charging: Record<string, Entry> = {
  'What this phone keeps': 'Что хранит этот телефон',
  'Your posts, projects and private chats, and what you opened.':
    'Ваши посты, проекты и личные чаты, а также то, что вы открывали.',
  'Space used': 'Занято места',
  'Help the network while charging': 'Помогать сети во время зарядки',
  'Keeps a copy of everyone’s public posts and projects, so they stay available when computers are off. Only while this phone charges on Wi‑Fi.':
    'Хранит копию публичных постов и проектов всех людей, чтобы они были доступны, когда компьютеры выключены. Только пока этот телефон заряжается и подключён к Wi‑Fi.',
  'Starts when you charge on Wi‑Fi': 'Начнётся, когда телефон будет заряжаться с Wi‑Fi',
  'Starts soon': 'Скоро начнётся',
  'Helping now': 'Сейчас помогает',
  'For the network': 'Для сети',
  '{n} of {limit} GB': '{n} из {limit} ГБ',
  '{used} of {limit}': '{used} из {limit}',
  'Paused: the copy reached {limit}': 'Пауза: копия достигла {limit}',
  'Paused: this phone is low on space': 'Пауза: на этом телефоне мало места',
  'Free up this space': 'Освободить это место',
  'Remove copy': 'Удалить копию',
  'Removing the copy…': 'Копия удаляется…',
  'suggested [size]': 'рекомендуем',
  '{free} is free on this phone. Helping also pauses when the phone runs low on space.':
    'На этом телефоне свободно {free}. Помощь также приостанавливается, когда на телефоне мало места.',
  'Remove the copy too?': 'Удалить и копию?',
  'Remove the copy?': 'Удалить копию?',
  'It takes {size} on this phone. Your own things are always kept.':
    'Она занимает {size} на этом телефоне. Ваши собственные данные хранятся всегда.',
  'It takes {size} on this phone. Helping turns off as well, or the copy would come straight back. Your own things are always kept.':
    'Она занимает {size} на этом телефоне. Помощь тоже выключится, иначе копия сразу загрузится снова. Ваши собственные данные хранятся всегда.',
  'The app is still starting.': 'Приложение ещё запускается.',
};
