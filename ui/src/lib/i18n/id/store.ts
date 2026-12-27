import type { Entry } from '../languages.ts';

/** Places looked up only when asked, and what deleting an account leaves (ADR 0185). */
export const store: Record<string, Entry> = {
  'About where you are, for the map’s “Use my location” button. Never used in the background.':
    'Perkiraan lokasimu, untuk tombol “Pakai lokasiku” di peta. Tidak pernah dipakai di latar belakang.',
  'Delete your account any time in Settings. Nobody can act as you after that; your public posts stay, under your old name.':
    'Hapus akunmu kapan saja di Pengaturan. Setelah itu tidak ada yang bisa bertindak atas namamu; postingan publikmu tetap ada, dengan nama lamamu.',
  'Device location': 'Lokasi perangkat',
  'If you also used the website, the seed keeps your private chats and sign-in records from there for {n} days, then deletes them for good.':
    'Kalau kamu juga memakai situs web, server seed menyimpan obrolan privat dan catatan masukmu dari sana selama {n} hari, lalu menghapusnya selamanya.',
  'No places match.': 'Tidak ada tempat yang cocok.',
  'Old keys that can’t do anything any more: in the app until you uninstall it, and on the seed if you used the website.':
    'Kunci lama yang tidak bisa dipakai apa-apa lagi: di aplikasi sampai kamu mencopotnya, dan di server seed kalau kamu memakai situs web.',
  'The 30 days are for people who used the website, where the seed holds a copy of their private chats. The phone and desktop apps remove theirs at once. Your other devices sign out when you next open them.':
    'Masa 30 hari itu untuk orang yang memakai situs web, tempat server seed menyimpan salinan obrolan privat mereka. Aplikasi ponsel dan desktop langsung menghapus salinannya. Perangkatmu yang lain keluar saat kamu membukanya lagi.',
  'The seed keeps the private chats and sign-in records it holds for you for {n} days, then deletes them for good.':
    'Server seed menyimpan obrolan privat dan catatan masuk yang dipegangnya untukmu selama {n} hari, lalu menghapusnya selamanya.',
  'This device removes its copy of your account and your private chats.':
    'Perangkat ini menghapus salinan akun dan obrolan privatmu.',
};
