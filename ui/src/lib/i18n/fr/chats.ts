import type { Entry } from '../languages.ts';

/** Reading a chat back to its start, and saved copies of it (ADR 0169, 0171). */
export const chats: Record<string, Entry> = {
  'Older messages': 'Messages plus anciens',
  'Loading older messages…': 'Chargement des messages plus anciens…',
  "Older messages didn't load.": 'Les messages plus anciens n’ont pas pu être chargés.',
  'This is the start of the chat.': 'C’est le début de la discussion.',
  '{n} older messages are on devices that are offline now.': {
    one: '{n} message plus ancien se trouve sur un appareil actuellement hors ligne.',
    other: '{n} messages plus anciens se trouvent sur des appareils actuellement hors ligne.',
  },
  '{n} messages aren’t in it, because nobody who has them is online. Try again later.': {
    one: 'Il manque {n} message, car personne qui l’a n’est en ligne. Réessayez plus tard.',
    other: 'Il manque {n} messages, car personne qui les a n’est en ligne. Réessayez plus tard.',
  },
  'New posts': 'Nouvelles publications',
};
