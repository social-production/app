import type { Entry } from '../languages.ts';

export const part16: Record<string, Entry> = {
  'Chat menu': 'Menu obrolan',
  'Could not update the chat': 'Tidak bisa memperbarui obrolan',
  'Chat info': 'Info obrolan',
  'Delete chat': 'Hapus obrolan',
  'Could not leave the group.': 'Tidak bisa keluar dari grup.',
  'Leave this group?': 'Keluar dari grup ini?',
  "You'll stop getting its messages. You started it, so the longest-standing member takes over managing it. Someone in the group can add you back.":
    'Kamu tidak akan menerima pesannya lagi. Kamu yang memulainya, jadi anggota terlama mengambil alih pengelolaannya. Orang di grup bisa menambahkanmu kembali.',
  "You'll stop getting its messages. Someone in the group can add you back.":
    'Kamu tidak akan menerima pesannya lagi. Orang di grup bisa menambahkanmu kembali.',
  'Write a message...': 'Tulis pesan...',
  'No messages yet.': 'Belum ada pesan.',
  'The message could not be sent.': 'Pesan tidak bisa dikirim.',
  'No messages here yet.': 'Belum ada pesan di sini.',
  'Not sent yet.': 'Belum dikirim.',
  'Direct messages, group chats, and the same project or event chat rooms you already use elsewhere.':
    'Pesan langsung, obrolan grup, dan ruang obrolan proyek atau acara yang sama dengan yang sudah kamu pakai di tempat lain.',
  'Messages tabs': 'Tab pesan',
  Personal: 'Pribadi',
  Public: 'Publik',
  "Your chats didn't load": 'Obrolanmu tidak bisa dimuat',
  'No messages yet': 'Belum ada pesan',
  'Start a chat with someone you work with.': 'Mulai obrolan dengan orang yang bekerja bersamamu.',
  'New message': 'Pesan baru',
  '{n} unread': '{n} belum dibaca',
  'Give the group a name.': 'Beri nama grupnya.',
  'The group could not be created.': 'Grup tidak bisa dibuat.',
  'New group': 'Grup baru',
  'Creating the group…': 'Membuat grup…',
  'Create group': 'Buat grup',
  '{n} selected': '{n} dipilih',
  'Selected people': 'Orang yang dipilih',
  'Who would you like to add?': 'Siapa yang mau kamu tambahkan?',
  'People could not be loaded.': 'Daftar orang tidak bisa dimuat.',
  'Nobody else is here yet.': 'Belum ada orang lain di sini.',
  'No public chats yet': 'Belum ada obrolan publik',
  'Join a project, event or request and its chat shows here, next to everyone taking part.':
    'Gabung ke proyek, acara, atau permintaan dan obrolannya tampil di sini, bersama semua orang yang ikut serta.',
  'Event chat ·': 'Obrolan acara ·',
  'Meetup chat ·': 'Obrolan pertemuan ·',
  'Request chat ·': 'Obrolan permintaan ·',
  'Proposal chat ·': 'Obrolan usulan ·',
  'This project is still loading. Try again in a moment.':
    'Proyek ini masih dimuat. Coba lagi sebentar lagi.',
  'Project chat ·': 'Obrolan proyek ·',
  'Message members...': 'Kirim pesan ke anggota...',
  'Message the project...': 'Kirim pesan ke proyek...',
  'No event chat yet.': 'Belum ada obrolan acara.',
  'No project chat yet.': 'Belum ada obrolan proyek.',
  'Direct message': 'Pesan langsung',
  'Group chat': 'Obrolan grup',
  'A slice': 'Sebagian',
  'Light: only your own data. This desktop asks other nodes for the rest.':
    'Ringan: hanya datamu sendiri. Desktop ini meminta sisanya ke node lain.',
  'A slice: your own data and a share of every public space, sized automatically.':
    'Sebagian: datamu sendiri dan satu bagian dari setiap ruang publik, ukurannya diatur otomatis.',
  'Everything: a whole copy of every public space and the feed index, so phones nearby can use this desktop.':
    'Semuanya: salinan utuh setiap ruang publik dan indeks feed, supaya HP di sekitar bisa memakai desktop ini.',
  'This desktop': 'Desktop ini',
  'Version {v}': 'Versi {v}',
  'up to date': 'sudah terbaru',
  'Updating…': 'Memperbarui…',
  'Update to {v} and restart': 'Perbarui ke {v} dan mulai ulang',
  '{used} of {limit} limit': '{used} dari batas {limit}',
  'How much this desktop holds': 'Seberapa banyak yang disimpan desktop ini',
  'Set when the app was started; it can’t be changed here.':
    'Diatur saat aplikasi dimulai; tidak bisa diubah di sini.',
  'Use at most': 'Pakai paling banyak',
  'Your own data and spaces you joined are always kept, whatever the limit.':
    'Datamu sendiri dan ruang yang kamu ikuti selalu disimpan, berapa pun batasnya.',
  'This desktop holds more than your limit. While the network is small, every always-on node keeps a full copy; once there are about 30, each keeps a share inside its limit.':
    'Desktop ini menyimpan lebih dari batasmu. Selama jaringan masih kecil, setiap node yang selalu menyala menyimpan salinan utuh; begitu ada sekitar 30, masing-masing menyimpan satu bagian sesuai batasnya.',
  'While the network is small, every always-on node keeps a full copy. Once there are about 30, each keeps a share inside its limit and they spread the rest between them.':
    'Selama jaringan masih kecil, setiap node yang selalu menyala menyimpan salinan utuh. Begitu ada sekitar 30, masing-masing menyimpan satu bagian sesuai batasnya dan mereka membagi sisanya di antara mereka.',
  'Restarting…': 'Memulai ulang…',
  'Save and restart': 'Simpan dan mulai ulang',
  'Help the network': 'Bantu jaringan',
  'Not running': 'Tidak berjalan',
  'Run a bootstrap server on this computer, so new people can find the network even if the built-in servers stop. Others must be able to reach it: forward the port on your router (or use a server with its own address), and keep the app open.':
    'Jalankan server bootstrap di komputer ini, supaya orang baru bisa menemukan jaringan walau server bawaan berhenti. Orang lain harus bisa menjangkaunya: teruskan port di router-mu (atau pakai server dengan alamat sendiri), dan biarkan aplikasi terbuka.',
  'Running and announced at {url}': 'Berjalan dan diumumkan di {url}',
  'Port on this computer': 'Port di komputer ini',
  'Address other people use': 'Alamat yang dipakai orang lain',
  'Address other people use, e.g. http://203.0.113.5:8787':
    'Alamat yang dipakai orang lain, misalnya http://203.0.113.5:8787',
  'How the network is doing, and what this device holds.':
    'Bagaimana keadaan jaringan, dan apa yang disimpan perangkat ini.',
  'Your account lives on a seed node.': 'Akunmu berada di node seed.',
  'Its keys and your chats are kept by the seed’s operator. Move to the app to keep them on your own phone or desktop, and to help hold the network.':
    'Kunci dan obrolanmu disimpan oleh pengelola seed. Pindah ke aplikasi untuk menyimpannya di HP atau desktop-mu sendiri, dan ikut membantu menopang jaringan.',
  'The network’s numbers aren’t available right now.':
    'Angka-angka jaringan sedang tidak tersedia.',
  'This app finds other people through a bootstrap server. It tries yours first, then the built-in list, and uses the first that answers.':
    'Aplikasi ini menemukan orang lain lewat server bootstrap. Aplikasi mencoba punyamu dulu, lalu daftar bawaan, dan memakai yang pertama menjawab.',
  'Your server': 'Server-mu',
  None: 'Tidak ada',
  'A community copy of the bootstrap server. Saving restarts the app.':
    'Salinan server bootstrap milik komunitas. Menyimpan akan memulai ulang aplikasi.',
  'Server address': 'Alamat server',
  'Use the built-in list': 'Pakai daftar bawaan',
  'Applied. The network is voting on this computer.':
    'Sudah diajukan. Jaringan sedang memberi suara untuk komputer ini.',
  'The keys aren’t valid JSON.': 'Kuncinya bukan JSON yang valid.',
  'Saved. This computer relays from its next start.':
    'Tersimpan. Komputer ini mulai meneruskan saat dinyalakan berikutnya.',
  'Push relay': 'Relay push',
  'Has keys': 'Punya kunci',
  'Wake people’s phones when their app is closed. Apply first; if the network approves this computer, you’ll be given the relay keys to paste here. Keep it on and online.':
    'Bangunkan HP orang saat aplikasinya tertutup. Ajukan dulu; kalau jaringan menyetujui komputer ini, kamu akan diberi kunci relay untuk ditempel di sini. Biarkan tetap menyala dan online.',
  'Relay name': 'Nama relay',
  'Where it runs': 'Tempat menjalankannya',
  'Where it runs, e.g. Melbourne': 'Tempat menjalankannya, misalnya Melbourne',
  'Relay keys': 'Kunci relay',
  'Relay keys (after approval)': 'Kunci relay (setelah disetujui)',
  'Save keys': 'Simpan kunci',
  'Push relays': 'Relay push',
  'Always-on computers that wake your phone when something arrives while the app is closed. They pass on sealed nudges they can’t read; the network votes on which to trust.':
    'Komputer yang selalu menyala dan membangunkan HP-mu saat ada yang masuk ketika aplikasi tertutup. Mereka meneruskan sinyal tersegel yang tidak bisa mereka baca; jaringan memberi suara mana yang dipercaya.',
  'No relays yet.': 'Belum ada relay.',
  '{area} · the first relay': '{area} · relay pertama',
  'Project activity and event invites from your network.':
    'Aktivitas proyek dan undangan acara dari jaringanmu.',
  'Mark all read': 'Tandai semua dibaca',
  'No notifications yet': 'Belum ada notifikasi',
  'Votes, replies, roles and invites from your projects show up here.':
    'Suara, balasan, peran, dan undangan dari proyekmu tampil di sini.',
  Block: 'Blokir',
  'Block {name}?': 'Blokir {name}?',
  'They won’t be told. You can unblock them any time in Settings.':
    'Orang ini tidak akan diberi tahu. Kamu bisa membuka blokirnya kapan saja di Pengaturan.',
  'You stop seeing their posts, comments and messages. Spaces they’re in still show; their part is folded away.':
    'Kamu tidak lagi melihat postingan, komentar, dan pesannya. Ruang tempat ia berada tetap tampil; bagiannya dilipat.',
  'They can’t message you or add you to a chat. Your app turns their invitations away.':
    'Orang ini tidak bisa mengirimimu pesan atau menambahkanmu ke obrolan. Aplikasimu menolak undangannya.',
  'No notifications from anything they do.': 'Tidak ada notifikasi dari apa pun yang dilakukannya.',
  'Votes don’t change: theirs still count, and so do yours.':
    'Suara tidak berubah: suaranya tetap dihitung, begitu juga suaramu.',
  'On an open network anyone can read what’s public, so they can still see your public posts and spaces. Blocking keeps them out of your feed and your messages.':
    'Di jaringan terbuka siapa saja bisa membaca yang publik, jadi orang ini masih bisa melihat postingan dan ruang publikmu. Memblokir membuatnya tidak muncul di feed dan pesanmu.',
  'Harassing people or posting spam? Mark them or report what they post as well.':
    'Melecehkan orang atau memposting spam? Tandai juga orangnya atau laporkan postingannya.',
  'Re-review open': 'Tinjauan ulang terbuka',
  'Bot review open': 'Tinjauan bot terbuka',
  'People are voting on whether this account belongs to a real person. You can keep using the site meanwhile.':
    'Orang-orang sedang memberi suara apakah akun ini milik orang asli. Sementara itu kamu tetap bisa memakai situs ini.',
  'People are voting on whether this account belongs to a real person.':
    'Orang-orang sedang memberi suara apakah akun ini milik orang asli.',
  '{bot} bot · {real} real': '{bot} bot · {real} asli',
  '{n} of {total} votes': '{n} dari {total} suara',
  'needs {percent}% bot': 'butuh {percent}% bot',
  'Closes {date}': 'Ditutup {date}',
  'Real person': 'Orang asli',
  Bot: 'Bot',
  'Tap the other to change your vote.': 'Ketuk yang lain untuk mengubah suaramu.',
  'Found to be a bot': 'Dinyatakan bot',
  'A community review decided this account is a bot, so it is read-only.':
    'Tinjauan komunitas memutuskan akun ini bot, jadi akun ini hanya bisa membaca.',
  'Ask for a re-review': 'Minta tinjauan ulang',
  'You can ask for one re-review from {date}.':
    'Kamu bisa meminta satu kali tinjauan ulang mulai {date}.',
  'Edit profile': 'Edit profil',
  'Change cover': 'Ganti sampul',
  'Add a cover': 'Tambah sampul',
  'Cover photo': 'Foto sampul',
  'Profile photo': 'Foto profil',
};
