import type { Entry } from '../languages.ts';

/** The words of what the owner agreed to on 26 Dec 2026 (#636): borrowing, requests, follows. */
export const agreed: Record<string, Entry> = {
  'Ask to borrow': 'Ajukan pinjaman',
  'Ask to borrow {n} items': 'Ajukan pinjaman {n} barang',
  'Both sides said yes': 'Kedua pihak setuju',
  'Both sides vote on it': 'Kedua pihak memberi suara',
  'Look for what the network already has first. What you ask to borrow is voted on in Take part.':
    'Cari dulu yang sudah dimiliki jaringan. Yang ingin kamu pinjam diputuskan lewat suara di Ikut serta.',
  'Nothing here can be borrowed yet.': 'Belum ada yang bisa dipinjam di sini.',
  "Only the person asking adds a request's activity.":
    'Hanya orang yang meminta yang menambahkan kegiatan untuk permintaan.',
  "Requests don't take proposals.": 'Permintaan tidak menerima usulan.',
  'Someone else has asked for this for overlapping dates. Both go to a vote; the first to pass gets it.':
    'Orang lain sudah memintanya untuk tanggal yang bertumpukan. Keduanya masuk pemungutan suara; yang lolos lebih dulu mendapatkannya.',
  'When you ask to borrow again, the others see this as a flag; nothing is blocked.':
    'Saat kamu ingin meminjam lagi, yang lain melihat ini sebagai tanda; tidak ada yang diblokir.',
  'You borrow it in your name and answer for it until it’s back. The lending group sees only “A private event”.':
    'Kamu meminjamnya atas namamu dan bertanggung jawab sampai dikembalikan. Kelompok peminjam hanya melihat “Acara privat”.',
  'You can answer in Notifications or on your profile.':
    'Kamu bisa menjawab di Notifikasi atau di profilmu.',
  '{n} people want to follow you.': { other: '{n} orang ingin mengikutimu.' },
  'Your profile': 'Profilmu',
};
