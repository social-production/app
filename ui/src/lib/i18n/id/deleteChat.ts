import type { Entry } from '../languages.ts';

/** Deleting a private chat for yourself (ADR 0197). */
export const deleteChat: Record<string, Entry> = {
  'Chat deleted': 'Obrolan dihapus',
  'A request in this chat still waits for an answer. Settle or cancel it first.':
    'Sebuah permintaan di obrolan ini masih menunggu jawaban. Selesaikan atau batalkan dulu.',
  'Also delete its messages': 'Hapus juga pesannya',
  'Checking…': 'Memeriksa…',
  'Could not delete the chat.': 'Obrolan tidak bisa dihapus.',
  'Delete anyway': 'Tetap hapus',
  'Delete this chat?': 'Hapus obrolan ini?',
  'From all your devices': 'Dari semua perangkatmu',
  'From all your devices. You can’t come back to this group afterwards.':
    'Dari semua perangkatmu. Setelah itu kamu tidak bisa kembali ke grup ini.',
  'Its messages and photos go from all your devices, and you can’t bring them back. A device that is off deletes them when you next open the app there.':
    'Pesan dan fotonya hilang dari semua perangkatmu dan tidak bisa dikembalikan. Perangkat yang mati menghapusnya saat kamu membuka aplikasi di sana lagi.',
  'The rest goes from all your devices, and you can’t bring it back.':
    'Sisanya hilang dari semua perangkatmu dan tidak bisa dikembalikan.',
  'Until someone writes': 'Sampai ada yang menulis',
  'You deleted the earlier messages. {name} still has them.':
    'Kamu menghapus pesan sebelumnya. {name} masih memilikinya.',
  'You deleted this chat.': 'Kamu menghapus obrolan ini.',
  "You'll stop getting its messages. Everyone else keeps theirs.":
    'Kamu tidak akan menerima pesannya lagi. Yang lain tetap menyimpan milik mereka.',
  "You'll stop getting its messages. You started it, so the longest-standing member takes over managing it.":
    'Kamu tidak akan menerima pesannya lagi. Kamu yang memulainya, jadi anggota terlama akan mengelolanya.',
  '{name} deleted the messages above. You still have them.':
    '{name} menghapus pesan di atas. Kamu masih memilikinya.',
  '{name} keeps their copy. Files you saved stay too.':
    '{name} tetap menyimpan salinannya. File yang kamu simpan juga tetap ada.',
  '{n} messages may not have reached {name} yet. If you delete now, they may never arrive.': {
    other:
      '{n} pesan mungkin belum sampai ke {name}. Jika dihapus sekarang, pesan itu mungkin tidak akan pernah sampai.',
  },
};
