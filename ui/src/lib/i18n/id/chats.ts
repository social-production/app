import type { Entry } from '../languages.ts';

/** Reading a chat back to its start, and saved copies of it (ADR 0169, 0171). */
export const chats: Record<string, Entry> = {
  'Older messages': 'Pesan lama',
  'Loading older messages…': 'Memuat pesan lama…',
  "Older messages didn't load.": 'Pesan lama gagal dimuat.',
  'This is the start of the chat.': 'Ini awal obrolan.',
  '{n} older messages are on devices that are offline now.': {
    other: '{n} pesan lama ada di perangkat yang sedang offline.',
  },
  '{n} messages aren’t in it, because nobody who has them is online. Try again later.': {
    other:
      '{n} pesan tidak ikut tersimpan karena tidak ada pemiliknya yang sedang online. Coba lagi nanti.',
  },
  'New posts': 'Postingan baru',
  'A new version is ready': 'Versi baru tersedia',
  'Your phone downloads it and asks you to confirm.':
    'Ponsel Anda mengunduhnya lalu meminta Anda mengonfirmasi pemasangan.',
  'The app restarts to finish.': 'Aplikasi dimulai ulang setelah selesai.',
  'Update [app]': 'Perbarui',
  'Not now': 'Nanti saja',
};
