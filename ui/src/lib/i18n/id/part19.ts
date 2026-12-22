import type { Entry } from '../languages.ts';

export const part19: Record<string, Entry> = {
  Comments: 'Komentar',
  'This post was deleted.': 'Postingan ini sudah dihapus.',
  'This thread was deleted.': 'Utas ini sudah dihapus.',
  'Delete this post?': 'Hapus postingan ini?',
  'Delete this thread?': 'Hapus utas ini?',
  "It leaves every feed and your profile, with its photos and comments. This can't be undone.":
    'Ini akan hilang dari semua feed dan profilmu, beserta foto dan komentarnya. Tindakan ini tidak bisa dibatalkan.',
  'Delete this comment?': 'Hapus komentar ini?',
  'It is removed for everyone. Replies to it stay, under "Comment deleted".':
    'Komentar dihapus untuk semua orang. Balasannya tetap ada, di bawah “Komentar dihapus”.',
  'Oldest first': 'Terlama dulu',
  'Newest first': 'Terbaru dulu',
  'Top voted': 'Suara terbanyak',
  'Share thread': 'Bagikan utas',
  'Share post': 'Bagikan postingan',
  'Sort comments': 'Urutkan komentar',
  Text: 'Teks',
  'Edit post': 'Edit postingan',
  'Edit thread': 'Edit utas',
  'Change the words, remove photos or add more. It will show as edited.':
    'Ubah kata-katanya, hapus foto, atau tambahkan lagi. Ini akan tampil sebagai diedit.',
  'Save changes': 'Simpan perubahan',
  'This comment is gone.': 'Komentar ini sudah tidak ada.',
  Replies: 'Balasan',
  Edited: 'Diedit',
  post: 'postingan',
  'Delete post': 'Hapus postingan',
  "{name}'s post": 'Postingan {name}',
  thread: 'utas',
  'Delete thread': 'Hapus utas',
  'Created by': 'Dibuat oleh',
  'Confirm: {what}': 'Konfirmasi: {what}',
  'Did it arrive? {what}': 'Sudah sampai? {what}',
  'Added by {name}': 'Ditambahkan oleh {name}',
  'a member': 'seorang anggota',
  'use by {when}': 'pakai sebelum {when}',
  'Members confirm it arrived from {name}. Then it’s in stock here, shared by {method}.':
    'Anggota mengonfirmasi bahwa ini sudah sampai dari {name}. Setelah itu masuk stok di sini, dibagikan lewat {method}.',
  'Members confirm it was made. Then it’s in stock as its own item, with its own list.':
    'Anggota mengonfirmasi bahwa ini sudah dibuat. Setelah itu masuk stok sebagai barang sendiri, dengan daftarnya sendiri.',
  'How will it get there?': 'Bagaimana cara mengantarnya?',
  'We deliver it': 'Kami yang mengantar',
  'Plan a drop-off activity. Whoever takes its role takes it over.':
    'Rencanakan kegiatan pengantaran. Siapa pun yang mengambil perannya yang membawanya.',
  'Ask a delivery service': 'Minta layanan pengantaran',
  'Find a delivery service and request a pick-up from its page.':
    'Cari layanan pengantaran dan minta penjemputan dari halamannya.',
  'Until {name} says it arrived, it stays here as “On the way”, in both projects. Nothing expires: members of either project can chase it up in chat.':
    'Sampai {name} menyatakan barangnya tiba, barang ini tetap di sini sebagai “Dalam perjalanan”, di kedua proyek. Tidak ada yang kedaluwarsa: anggota kedua proyek bisa menanyakannya di obrolan.',
  '{name} confirmed it arrived.': '{name} mengonfirmasi barangnya sudah sampai.',
  'A member marked it gone off after its use-by date.':
    'Seorang anggota menandainya sudah tidak layak setelah tanggal pakainya lewat.',
  'Members didn’t confirm it.': 'Anggota tidak mengonfirmasinya.',
  Propose: 'Usulkan',
  'Produced for distribution': 'Dibuat untuk dibagikan',
  'Show what was made. Optional.': 'Tunjukkan apa yang dibuat. Opsional.',
  What: 'Apa',
  'Veggie boxes': 'Kotak sayur',
  'boxes, kg, jars': 'kotak, kg, stoples',
  'Use by (optional)': 'Pakai sebelum (opsional)',
  'Pick one': 'Pilih satu',
  'Goes to': 'Tujuan',
  'Search projects, such as a warehouse': 'Cari proyek, misalnya gudang',
  'Delivery service': 'Layanan pengantaran',
  'Members vote on it, project and delivery included. Then plan the drop-off, or ask a delivery service.':
    'Anggota memberi suara untuk ini, termasuk proyek dan pengantarannya. Setelah itu rencanakan pengantaran, atau minta layanan pengantaran.',
  'Members vote to confirm it. Once confirmed it’s in stock as its own item, dated today, with its own list.':
    'Anggota memberi suara untuk mengonfirmasinya. Setelah dikonfirmasi, ini masuk stok sebagai barang sendiri, bertanggal hari ini, dengan daftarnya sendiri.',
  'Each person borrows': 'Setiap orang meminjam',
  'Each person gets': 'Setiap orang mendapat',
  '1 up to the whole amount.': '1 sampai seluruh jumlahnya.',
  'When someone gets one': 'Saat seseorang mendapatkannya',
  'It’s theirs': 'Jadi miliknya',
  'Lent, comes back': 'Dipinjam, kembali lagi',
  'For tools, bikes and other lasting things: the hand-out desk takes them back.':
    'Untuk alat, sepeda, dan barang tahan lama lainnya: meja pembagian menerimanya kembali.',
  'For food and other things that get used up.':
    'Untuk makanan dan barang lain yang habis dipakai.',
  'Legally held by': 'Dipegang secara hukum oleh',
  'No holding body yet': 'Belum ada lembaga pemegang',
  'What was made': 'Yang dibuat',
  'More {item}': '{item} tambahan',
  '{n} on the list': '{n} di daftar',
  'Something new': 'Sesuatu yang baru',
  'It starts its own list.': 'Ini memulai daftarnya sendiri.',
  'The {n} people still waiting for {item} move onto this one’s list once it runs out, keeping their place.':
    '{n} orang yang masih menunggu {item} pindah ke daftar ini setelah stoknya habis, dengan urutan yang sama.',
  'Anyone still waiting for {item} when it runs out moves onto this one’s list.':
    'Siapa pun yang masih menunggu {item} saat stoknya habis pindah ke daftar ini.',
  'You were ticked off as having received one. If you didn’t, this keeps you on the list.':
    'Kamu dicentang sudah menerima satu. Kalau belum, ini membuatmu tetap di daftar.',
  '{name} ticked themselves off. If they didn’t take one, this keeps them on the list.':
    '{name} mencentang dirinya sendiri. Kalau ternyata tidak mengambil, ini membuatnya tetap di daftar.',
  '{n} each': 'masing-masing {n}',
  'Take what you need, on trust': 'Ambil sesuai kebutuhanmu, atas dasar saling percaya',
  'Hand-out under way: {title}': 'Pembagian sedang berlangsung: {title}',
  'Next hand-out: {title}, {when}': 'Pembagian berikutnya: {title}, {when}',
  'Last hand-out: {title}, {when}': 'Pembagian terakhir: {title}, {when}',
  'No hand-out planned yet. Plan one on a stage of the distribution plan.':
    'Belum ada pembagian yang direncanakan. Rencanakan satu di sebuah langkah rencana distribusi.',
  'No list and no draw. Borrow, bring it back when you’re done, and say if something breaks.':
    'Tanpa daftar dan tanpa undian. Pinjam, kembalikan setelah selesai, dan beri tahu kalau ada yang rusak.',
  'No list and no draw. Take what you need and leave the rest for others.':
    'Tanpa daftar dan tanpa undian. Ambil sesuai kebutuhanmu dan sisakan untuk yang lain.',
  'on the list': 'di daftar',
  left: 'tersisa',
  each: 'per orang',
  'You took a role at this hand-out: tick people off as they receive one.':
    'Kamu mengambil peran di pembagian ini: centang orang saat mereka menerimanya.',
  'Leave this list': 'Keluar dari daftar ini',
  'I’d like one': 'Aku mau satu',
  'You stay on the list until you receive one. The draw is seeded from every entry, so any member’s app works it out the same way and nobody can pick the winners.':
    'Kamu tetap di daftar sampai menerima satu. Undian dihitung dari semua yang terdaftar, jadi aplikasi anggota mana pun menghasilkan hasil yang sama dan tidak ada yang bisa memilih pemenangnya.',
  'You stay on the list until you receive one at a hand-out.':
    'Kamu tetap di daftar sampai menerima satu di sebuah pembagian.',
  'How much did you take?': 'Berapa banyak yang kamu ambil?',
  'How much did {name} take?': 'Berapa banyak yang diambil {name}?',
  'Leave the list?': 'Keluar dari daftar?',
  'You’ll lose your place. You can join again later, at the back of the list.':
    'Kamu akan kehilangan urutanmu. Kamu bisa mendaftar lagi nanti, di urutan paling belakang.',
  'Leave the list': 'Keluar dari daftar',
  'Say it didn’t happen?': 'Nyatakan ini tidak terjadi?',
  Dispute: 'Sanggah',
  'Add what was made': 'Tambahkan yang dibuat',
  'You’re on the list': 'Kamu ada di daftar',
  'Take what you need': 'Ambil sesuai kebutuhanmu',
  '{n} more items': { other: '{n} barang lagi' },
  disputed: 'disanggah',
  'brought it back': 'sudah mengembalikan',
  'borrowing {n}': 'meminjam {n}',
  'took {n}': 'mengambil {n}',
  received: 'sudah menerima',
  'missed out last time · first': 'tidak kebagian terakhir kali · duluan',
  'arrived later · if any left': 'datang belakangan · kalau ada sisa',
  waiting: 'menunggu',
  'gets {n}': 'mendapat {n}',
  'gets one': 'mendapat satu',
  'Took it back': 'Terima kembali',
  Undo: 'Urungkan',
  'Withdraw dispute': 'Tarik sanggahan',
  'and {n} more': 'dan {n} lagi',
  'You took {n}. Join the list again for the next hand-out.':
    'Kamu mengambil {n}. Masuk daftar lagi untuk pembagian berikutnya.',
  'You received one. Join the list again for the next.':
    'Kamu sudah menerima satu. Masuk daftar lagi untuk yang berikutnya.',
  'That tick is disputed, so you stay on the list.':
    'Centang itu disanggah, jadi kamu tetap di daftar.',
  'The draw is when the hand-out starts. Everyone on the list by then is in it.':
    'Undian dilakukan saat pembagian dimulai. Semua orang yang ada di daftar saat itu diikutkan.',
  'There’s one for you at this hand-out.': 'Ada satu untukmu di pembagian ini.',
  'You joined after the start: you get some if any is left.':
    'Kamu mendaftar setelah pembagian dimulai: kamu mendapat bagian kalau ada sisa.',
  'You joined after the start: {n} up for grabs.':
    'Kamu mendaftar setelah pembagian dimulai: masih ada {n} yang bisa diambil.',
  'You joined after the start. Nothing spare yet.':
    'Kamu mendaftar setelah pembagian dimulai. Belum ada sisa.',
  'Not this time. You stay on the list for the next hand-out.':
    'Belum kali ini. Kamu tetap di daftar untuk pembagian berikutnya.',
  'You’re number {n} on the list.': 'Kamu nomor {n} di daftar.',
  'I received one': 'Aku sudah menerima satu',
  Incoming: 'Akan datang',
  '{n} on the way': '{n} dalam perjalanan',
};
