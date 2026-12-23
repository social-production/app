import type { Entry } from '../languages.ts';

export const part9: Record<string, Entry> = {
  'Seated straight away': 'Langsung mendapat kursi',
  'Seated at the next count': 'Mendapat kursi di hitungan berikutnya',
  '{yes} of {n} yes': '{yes} dari {n} ya',
  'needs {n} more votes': { other: 'butuh {n} suara lagi' },
  'Members asked for a bot review of your account': 'Anggota meminta tinjauan bot untuk akunmu',
  'People are voting on whether this account belongs to a real person. You can keep posting while the review is open.':
    'Orang-orang sedang memberi suara apakah akun ini milik orang asli. Kamu tetap bisa memposting selama tinjauan terbuka.',
  'A review found this account is a bot': 'Tinjauan menyatakan akun ini bot',
  'The account is now read-only. You can ask for one re-review from {from}.':
    'Akun ini sekarang hanya bisa membaca. Kamu bisa meminta satu kali tinjauan ulang mulai {from}.',
  'The bot review cleared your account': 'Tinjauan bot menyatakan akunmu bukan bot',
  'Members agreed this account belongs to a real person.':
    'Anggota sepakat akun ini milik orang asli.',
  'Is {name} a real person?': 'Apakah {name} orang asli?',
  '{name} is in a bot review, and you share a space with them. If you know them, vote Real person or Bot on their profile.':
    '{name} sedang dalam tinjauan bot, dan kalian berada di ruang yang sama. Kalau kamu mengenalnya, pilih Orang asli atau Bot di profilnya.',
  'A bot review of {name} is open': 'Tinjauan bot untuk {name} terbuka',
  'Three full members marked {name}, so anyone can now vote Real person or Bot on their profile for up to 7 days.':
    'Tiga anggota penuh menandai {name}, jadi siapa saja kini bisa memilih Orang asli atau Bot di profilnya selama maksimal 7 hari.',
  'The review found {name} is a bot': 'Tinjauan menyatakan {name} bot',
  '{name} is now read-only, and their votes no longer count.':
    '{name} sekarang hanya bisa membaca, dan suaranya tidak lagi dihitung.',
  'The review cleared {name}': 'Tinjauan menyatakan {name} bukan bot',
  'Members agreed {name} is a real person. Bot marks on them were cleared.':
    'Anggota sepakat {name} orang asli. Tanda bot padanya sudah dihapus.',
  'Connecting…': 'Menghubungkan…',
  'Ringing…': 'Berdering…',
  'Incoming voice call': 'Panggilan suara masuk',
  'Not available right now': 'Sedang tidak tersedia',
  'On another call': 'Sedang dalam panggilan lain',
  'Call ended': 'Panggilan berakhir',
  'This update was posted.': 'Kabar ini diposting.',
  'This member was removed.': 'Anggota ini dikeluarkan.',
  'The request settings changed.': 'Pengaturan permintaan berubah.',
  'This change was applied.': 'Perubahan ini diterapkan.',
  'This moved from {from} to {to}.': 'Ini pindah dari {from} ke {to}.',
  'This moved back from {from} to {to}.': 'Ini kembali dari {from} ke {to}.',
  'This closed and its work continued as a new proposal.':
    'Ini ditutup dan pekerjaannya berlanjut sebagai usulan baru.',
  'The proposed changes were made.': 'Perubahan yang diusulkan sudah dilakukan.',
  "This stayed in {from}; the move to {to} didn't pass.":
    'Ini tetap di {from}; perpindahan ke {to} tidak lolos.',
  "This stayed in {from}; going back didn't pass.":
    'Ini tetap di {from}; usulan kembali tidak lolos.',
  "This didn't pass, so nothing changed.": 'Ini tidak lolos, jadi tidak ada yang berubah.',
  "Nothing changed: only votes from Full members count, and there weren't enough of them.":
    'Tidak ada yang berubah: hanya suara Anggota penuh yang dihitung, dan jumlahnya tidak cukup.',
  'Current location': 'Lokasi saat ini',
  "Your browser is blocking location for this site. Allow it in the browser's site settings, or search for a place.":
    'Browsermu memblokir lokasi untuk situs ini. Izinkan di pengaturan situs pada browser, atau cari tempat.',
  'Finding your location took too long. Try again, or search for a place.':
    'Mencari lokasimu terlalu lama. Coba lagi, atau cari tempat.',
  "This browser can't share your location. Search for a place instead.":
    'Browser ini tidak bisa membagikan lokasimu. Cari tempat saja.',
  'Location is turned off on this device. Turn it on in settings, or search for a place.':
    'Lokasi dimatikan di perangkat ini. Nyalakan di pengaturan, atau cari tempat.',
  "We couldn't find your location. Search for a place instead.":
    'Lokasimu tidak ditemukan. Cari tempat saja.',
  'Your map app': 'Aplikasi petamu',
  'First come, first served': 'Siapa cepat dia dapat',
  'Each hand-out serves an item’s list in the order people joined it.':
    'Setiap pembagian melayani daftar sebuah barang sesuai urutan orang mendaftar.',
  Lottery: 'Undian',
  'When a hand-out starts, a draw anyone can check picks who gets what’s in stock. Later arrivals get any left over.':
    'Saat pembagian dimulai, undian yang bisa diperiksa siapa saja menentukan siapa yang mendapat stok yang ada. Yang datang belakangan mendapat sisanya, kalau ada.',
  'Equal shares': 'Bagi rata',
  'Everyone on an item’s list when a hand-out starts splits it. Later arrivals get any left over.':
    'Semua orang di daftar sebuah barang saat pembagian dimulai membaginya rata. Yang datang belakangan mendapat sisanya, kalau ada.',
  'Open commons': 'Milik bersama terbuka',
  'No list: take what you need, on trust. A pantry, a library, a seed bank.':
    'Tanpa daftar: ambil sesuai kebutuhanmu, atas dasar saling percaya. Lumbung pangan, perpustakaan, bank benih.',
  'Deliver to other projects': 'Antar ke proyek lain',
  'Each batch names a project it goes to, such as a warehouse, which shares it by its own methods.':
    'Setiap hasil menyebutkan proyek tujuannya, misalnya gudang, yang lalu membagikannya dengan caranya sendiri.',
  'How can it be shared?': 'Bagaimana ini bisa dibagikan?',
  'Tick all that apply. No amounts here: during Activity, whoever makes something adds it from the + menu, picks one of these, and members confirm it.':
    'Centang semua yang sesuai. Tidak perlu jumlah di sini: selama tahap Kegiatan, siapa pun yang membuat sesuatu menambahkannya dari menu +, memilih salah satu cara ini, dan anggota mengonfirmasinya.',
  'No methods': 'Tanpa cara',
  'about {n}': 'sekitar {n}',
  Basics: 'Dasar',
  'What is happening?': 'Apa yang akan berlangsung?',
  'Who is it for?': 'Untuk siapa?',
  Tags: 'Tag',
  'Where should people find it?': 'Di mana orang bisa menemukannya?',
  'Where does it happen?': 'Di mana tempatnya?',
  Overview: 'Ringkasan',
  'Check and publish': 'Periksa dan terbitkan',
  'Who can find it?': 'Siapa yang bisa menemukannya?',
  'Who is invited?': 'Siapa yang diundang?',
  'Who runs it?': 'Siapa yang menjalankannya?',
  'When is it, and what happens?': 'Kapan, dan apa yang terjadi?',
  'Add a plan title.': 'Tambahkan judul rencana.',
  'Add a plan description.': 'Tambahkan deskripsi rencana.',
  'Add a location for the event plan.': 'Tambahkan lokasi untuk rencana acara.',
  'Choose the event date.': 'Pilih tanggal acara.',
  'Choose both the start date and end date.': 'Pilih tanggal mulai dan tanggal selesai.',
  'Choose a start time.': 'Pilih waktu mulai.',
  'Choose a finish time.': 'Pilih waktu selesai.',
  'Event plans cannot start in the past.': 'Rencana acara tidak bisa dimulai di masa lalu.',
  'Finish must be after the event start.': 'Waktu selesai harus setelah acara dimulai.',
  'Finish every stage you start.': 'Lengkapi setiap langkah yang sudah kamu mulai.',
  'Add at least one stage with both a title and details.':
    'Tambahkan minimal satu langkah dengan judul dan detail.',
  'Choose a date.': 'Pilih tanggal.',
  'Choose a start and end date.': 'Pilih tanggal mulai dan selesai.',
  'Choose a start and finish time.': 'Pilih waktu mulai dan selesai.',
  'The finish must be after the start.': 'Waktu selesai harus setelah waktu mulai.',
  Projects: 'Proyek',
  Events: 'Acara',
  Meetups: 'Pertemuan',
  Threads: 'Utas',
  Posts: 'Postingan',
  Trending: 'Sedang tren',
  'Most recent': 'Paling baru',
  'All time': 'Sepanjang waktu',
  'Spotted a bug or have an idea? Add it here for everyone to vote on.':
    'Menemukan bug atau punya ide? Tambahkan di sini supaya semua orang bisa memberi suara.',
  'No bugs reported yet': 'Belum ada bug yang dilaporkan',
  'No suggestions yet': 'Belum ada saran',
  'No feedback yet': 'Belum ada masukan',
  'If this passes, this update is posted.': 'Kalau ini lolos, kabar ini diposting.',
  'If this passes, this member is removed.': 'Kalau ini lolos, anggota ini dikeluarkan.',
  'If this passes, the request settings change.': 'Kalau ini lolos, pengaturan permintaan berubah.',
  'If this passes, this change is applied.': 'Kalau ini lolos, perubahan ini diterapkan.',
  'If this passes, this moves from {from} to {to}.':
    'Kalau ini lolos, ini pindah dari {from} ke {to}.',
  'If this passes, this closes and its work continues as a new proposal.':
    'Kalau ini lolos, ini ditutup dan pekerjaannya berlanjut sebagai usulan baru.',
  'If this passes, the pinned items change.': 'Kalau ini lolos, item yang disematkan berubah.',
  title: 'judul',
  description: 'deskripsi',
  location: 'lokasi',
  details: 'detail',
  'If this passes, the {list} changes. Everything else stays as it is.':
    'Kalau ini lolos, {list} berubah. Yang lainnya tetap seperti sekarang.',
  'If this passes, the {list} change. Everything else stays as it is.':
    'Kalau ini lolos, {list} berubah. Yang lainnya tetap seperti sekarang.',
  'Request approved by both': 'Permintaan disetujui keduanya',
  'Both sides vote on the request': 'Kedua pihak memberi suara untuk permintaan ini',
  Sent: 'Dikirim',
  'A member of the group that keeps it signs, with a photo':
    'Anggota kelompok yang menyimpannya menandatangani, dengan foto',
  Received: 'Diterima',
  'A member of the borrowing side signs, with a photo':
    'Anggota pihak peminjam menandatangani, dengan foto',
  'Back with its group': 'Kembali ke kelompoknya',
  'Only the group that keeps it signs a return':
    'Hanya kelompok yang menyimpannya yang menandatangani pengembalian',
  "Use 2–32 characters: letters in any alphabet, numbers, single spaces, and - _ ' . between words. Start and end with a letter or number.":
    "Pakai 2–32 karakter: huruf dari alfabet apa pun, angka, spasi tunggal, serta - _ ' . di antara kata. Awali dan akhiri dengan huruf atau angka.",
  'Username is required': 'Nama pengguna wajib diisi',
  'Username must be {min}–{max} characters': 'Nama pengguna harus {min}–{max} karakter',
  'Your request': 'Permintaanmu',
  'Time TBD': 'Waktu menyusul',
  'Update decision': 'Keputusan kabar',
  'Edit decision': 'Keputusan edit',
  'Return to {phase}': 'Kembali ke {phase}',
  'Convert to a new proposal': 'Ubah jadi usulan baru',
  'Close project': 'Tutup proyek',
  '{percent}% approval needed': 'Butuh persetujuan {percent}%',
  'Enough yes votes so far': 'Sejauh ini suara ya cukup',
  'Needs {n} more yes': 'Butuh {n} ya lagi',
};
