import type { Entry } from '../languages.ts';

/** Privacy policy, child safety rules, joining at 18 and deleting an account (docs/mockups/store-ready.html). */
export const storeScreens: Record<string, Entry> = {
  'A copy of everything public. For people who use the website also: their private chats, when they signed up and were last active, their passkeys (the public half), and what each browser says it is. For people who allow notifications: an address for each device.':
    'Salinan semua yang publik. Untuk orang yang memakai situs web juga: obrolan privatnya, kapan mendaftar dan terakhir aktif, kunci sandinya (bagian publiknya), dan jenis peramban menurut peramban itu sendiri. Untuk orang yang mengizinkan notifikasi: satu alamat untuk tiap perangkat.',
  'A place you search for, or the spot to be named, goes to OpenStreetMap’s Nominatim service. The map’s pictures come from CARTO or MapLibre, who see your internet address and which part of the map you look at.':
    'Tempat yang kamu cari, atau titik yang perlu diberi nama, dikirim ke layanan Nominatim milik OpenStreetMap. Gambar peta berasal dari CARTO atau MapLibre, yang melihat alamat internetmu dan bagian peta yang kamu lihat.',
  Age: 'Usia',
  'Any sexual content involving someone under 18, also when it is drawn or made by a computer. Approaching a child sexually, or asking a child for pictures. Threatening a child with pictures. Sharing where to find such material.':
    'Konten seksual apa pun yang melibatkan seseorang di bawah 18 tahun, termasuk yang digambar atau dibuat komputer. Mendekati anak secara seksual, atau meminta gambar dari anak. Mengancam anak dengan gambar. Membagikan tempat untuk menemukan materi semacam itu.',
  'Anyone can read these, also without an account, with your username on them: your profile; public projects, events, requests, posts, comments and project chats, with their photos, files and places; your votes, ratings and roles; who you follow and vouch for; reports you make about public posts; what you borrow or give in the commons; and donations, unless you give privately.':
    'Siapa pun bisa membaca ini, juga tanpa akun, disertai nama penggunamu: profilmu; proyek, acara, permintaan, postingan, komentar, dan obrolan proyek yang publik, beserta foto, file, dan tempatnya; suara, penilaian, dan peranmu; siapa yang kamu ikuti dan jamin; laporan yang kamu buat tentang postingan publik; apa yang kamu pinjam atau berikan di milik bersama; serta donasi, kecuali kamu memberi secara privat.',
  'Anyone on the network can see that one account invited another, but not to what. Anyone in a chat can save a copy of it.':
    'Siapa pun di jaringan bisa melihat bahwa satu akun mengundang akun lain, tetapi tidak bisa melihat ke mana undangannya. Siapa pun di dalam obrolan bisa menyimpan salinannya.',
  'Block them. You can also report a message in the chat.':
    'Blokir dia. Kamu juga bisa melaporkan pesan di obrolan.',
  'Call the police first. In Australia the number is 000.':
    'Hubungi polisi dulu. Di Australia nomornya 000.',
  'Camera, microphone and files': 'Kamera, mikrofon, dan file',
  'Changes to this policy are posted here.': 'Perubahan pada kebijakan ini diumumkan di sini.',
  'Child safety rules': 'Aturan keselamatan anak',
  'Choose it below on their profile, tap ⋮, then Report.':
    'Pilih itu di bawah pada profilnya, ketuk ⋮, lalu Laporkan.',
  'Close my account anyway': 'Tetap tutup akunku',
  'Closing your account': 'Menutup akunmu',
  'Computers in the network connect to each other, so the ones yours connects to can see your internet address. When you open the feed, search or look at the map, computers of other members or the seed answer, and get your search words or the place you are looking at.':
    'Komputer di jaringan saling terhubung, jadi komputer yang terhubung dengan komputermu bisa melihat alamat internetmu. Saat kamu membuka beranda, mencari, atau melihat peta, komputer anggota lain atau server seed yang menjawab, dan menerima kata pencarianmu atau tempat yang sedang kamu lihat.',
  'Copies on other people’s devices can’t be called back, so telling the police matters.':
    'Salinan di perangkat orang lain tidak bisa ditarik kembali, jadi memberi tahu polisi itu penting.',
  'Copies on other people’s devices. Nobody can call those back.':
    'Salinan di perangkat orang lain. Tidak ada yang bisa menariknya kembali.',
  'Could not delete this account.': 'Tidak bisa menghapus akun ini.',
  'Delete your account any time in Settings. Your profile and your own posts go with it.':
    'Hapus akunmu kapan saja di Pengaturan. Profil dan postinganmu sendiri ikut terhapus.',
  'Deleted account': 'Akun dihapus',
  'Deleting your account': 'Menghapus akunmu',
  'Direct messages, groups, private communities and private events are held only by their members’ devices, and are encrypted while they travel.':
    'Pesan langsung, grup, komunitas privat, dan acara privat hanya disimpan oleh perangkat anggotanya, dan dienkripsi selama pengiriman.',
  'Donations go to a legal organisation that the network approved, through its own payment page or bank account. We never receive the money or see your card. The amount is public, and so is your name unless you give privately.':
    'Donasi masuk ke organisasi berbadan hukum yang disetujui jaringan, lewat halaman pembayaran atau rekening banknya sendiri. Kami tidak pernah menerima uangnya atau melihat kartumu. Jumlahnya publik, begitu juga namamu, kecuali kamu memberi secara privat.',
  'Don’t share it, not even to warn others. Tap ⋮ on it, then Report. Then write to {contact} and say where it is, without sending the material itself.':
    'Jangan bagikan, bahkan untuk memperingatkan orang lain. Ketuk ⋮ di konten itu, lalu Laporkan. Kemudian tulis ke {contact} dan sebutkan di mana letaknya, tanpa mengirim materinya.',
  'Emptying your profile': 'Mengosongkan profilmu',
  'For good. Here is exactly what goes and what stays.':
    'Untuk selamanya. Inilah persisnya apa yang hilang dan apa yang tetap ada.',
  'I am 18 or older': 'Usiaku 18 tahun atau lebih',
  'If a child is in danger now': 'Jika seorang anak sedang dalam bahaya',
  'If you have lost your 24 words and are signed in nowhere, nobody can delete the account for you, because nobody else has the key.':
    'Jika kamu kehilangan 24 katamu dan tidak sedang masuk di mana pun, tidak ada yang bisa menghapus akun itu untukmu, karena tidak ada orang lain yang punya kuncinya.',
  'If you see it': 'Jika kamu melihatnya',
  'In Settings, under Account, choose Delete account. Your profile is emptied, your posts, threads and comments are taken down, and the account is closed for good. If you used the website, the seed deletes your private chats and sign-in records 30 days later.':
    'Di Pengaturan, di bagian Akun, pilih Hapus akun. Profilmu dikosongkan, postingan, utas, dan komentarmu diturunkan, dan akunnya ditutup selamanya. Jika kamu memakai situs web, server seed menghapus obrolan privat dan catatan masukmu 30 hari kemudian.',
  'In a call, the other person’s device can see your internet address, and a Google server helps the two devices find each other.':
    'Dalam panggilan, perangkat orang lain itu bisa melihat alamat internetmu, dan sebuah server Google membantu kedua perangkat saling menemukan.',
  'Calls use a relay, a computer in the network that passes the sound on. It sees the internet addresses of both devices but can’t hear the call. “Only call directly” in Settings keeps your calls away from relays.':
    'Panggilan memakai relay, yaitu komputer di jaringan yang meneruskan suara. Relay melihat alamat internet kedua perangkat, tetapi tidak bisa mendengar panggilannya. Dengan “Hanya telepon langsung” di Pengaturan, panggilanmu tidak melewati relay.',
  'In the apps, each device makes a key of its own and keeps it. On the website, the seed runs one device of your account for you and holds its key.':
    'Di aplikasi, tiap perangkat membuat kuncinya sendiri dan menyimpannya. Di situs web, server seed menjalankan satu perangkat akunmu untukmu dan memegang kuncinya.',
  'It isn’t a real person': 'Ini bukan orang asli',
  'Its letters (fonts) come from Google, which sees your internet address. Your sign-in, settings and drafts are kept in your browser. There are no advertising or tracking cookies.':
    'Hurufnya (font) berasal dari Google, yang melihat alamat internetmu. Data masuk, pengaturan, dan drafmu disimpan di perambanmu. Tidak ada cookie iklan atau pelacakan.',
  'Keep the app open. If it closes, it carries on when you open it again.':
    'Biarkan aplikasi tetap terbuka. Jika tertutup, prosesnya berlanjut saat kamu membukanya lagi.',
  'Last updated: {date}. Operator: {name}. Contact: {contact}.':
    'Terakhir diperbarui: {date}. Pengelola: {name}. Kontak: {contact}.',
  'Mark the account as a bot. Members review it.':
    'Tandai akun ini sebagai bot. Anggota akan meninjaunya.',
  'Messages or calls to me': 'Pesan atau panggilan kepadaku',
  'Never allowed': 'Tidak pernah diperbolehkan',
  'Not possible right now.': 'Belum bisa saat ini.',
  'Only if you allow them, your device gets an address from Google, your UnifiedPush app or your browser’s maker, and gives it to the seed and up to two other computers that members approved. When you turn notifications off, sign out or delete your account, the address is taken back.':
    'Hanya jika kamu mengizinkannya, perangkatmu mendapat alamat dari Google, aplikasi UnifiedPush-mu, atau pembuat perambanmu, lalu memberikannya ke server seed dan paling banyak dua komputer lain yang disetujui anggota. Saat kamu mematikan notifikasi, keluar, atau menghapus akunmu, alamat itu ditarik kembali.',
  'Other people’s devices keep copies of all this. You can edit or delete a post, and the app then stops showing it, but the record stays on the network.':
    'Perangkat orang lain menyimpan salinan semua ini. Kamu bisa mengedit atau menghapus postingan, dan aplikasi lalu berhenti menampilkannya, tetapi catatannya tetap ada di jaringan.',
  Payments: 'Pembayaran',
  'Privacy policy': 'Kebijakan privasi',
  'Projects, events and requests you started stay, without your name, and so do your votes and the messages you sent to others. Other people’s devices may keep copies of what was public, and nobody can call those back.':
    'Proyek, acara, dan permintaan yang kamu mulai tetap ada, tanpa namamu, begitu juga suaramu dan pesan yang kamu kirim ke orang lain. Perangkat orang lain mungkin menyimpan salinan dari apa yang dulu publik, dan tidak ada yang bisa menariknya kembali.',
  'Projects, events and requests you started, and your votes, under the name “Deleted account”. Other people take part in them.':
    'Proyek, acara, dan permintaan yang kamu mulai, serta suaramu, dengan nama “Akun dihapus”. Ada orang lain yang ikut di dalamnya.',
  'Public things are public for good. We don’t sell data, show ads, or use analytics or tracking.':
    'Yang publik akan publik selamanya. Kami tidak menjual data, menampilkan iklan, atau memakai analitik maupun pelacakan.',
  'Public too are technical records the network needs: your public key and one for each of your devices, that you were active (at most once an hour), and your app’s version and storage setting.':
    'Yang juga publik adalah catatan teknis yang dibutuhkan jaringan: kunci publikmu dan satu kunci untuk tiap perangkatmu, bahwa kamu aktif (paling sering sekali per jam), serta versi aplikasi dan pengaturan penyimpananmu.',
  'Report {name}': 'Laporkan {name}',
  'Rules and privacy': 'Aturan dan privasi',
  'Sexual content involving children, scams, and anything else that is against the law.':
    'Konten seksual yang melibatkan anak, penipuan, dan hal lain apa pun yang melanggar hukum.',
  'Signing out': 'Keluar dari akun',
  'Social Production is a peer-to-peer network. What you publish is stored by the computers taking part, including yours. The operator runs the website and one server that is always on, the seed.':
    'Social Production adalah jaringan peer-to-peer. Apa yang kamu terbitkan disimpan oleh komputer yang ikut serta, termasuk milikmu. Pengelola menjalankan situs web dan satu server yang selalu menyala, yaitu server seed.',
  'Social Production is for people aged 18 and over. Everyone confirms this when they join.':
    'Social Production ditujukan untuk orang berusia 18 tahun ke atas. Semua orang menyatakan ini saat bergabung.',
  'Something they wrote or posted': 'Sesuatu yang dia tulis atau posting',
  'Taking down your posts and comments': 'Menurunkan postingan dan komentarmu',
  'The app asks where you are only when you tap to use it, and only roughly. It never follows you or asks in the background.':
    'Aplikasi menanyakan lokasimu hanya saat kamu mengetuk untuk memakainya, dan hanya secara kasar. Aplikasi tidak pernah mengikutimu atau menanyakannya di latar belakang.',
  'The camera is used only to scan QR codes, and the microphone only in calls, which are encrypted and never recorded. Only the photos and files you choose are used. Photos are made smaller first, which removes the location a camera may have saved in them. Other files are sent as they are.':
    'Kamera hanya dipakai untuk memindai kode QR, dan mikrofon hanya untuk panggilan, yang dienkripsi dan tidak pernah direkam. Hanya foto dan file yang kamu pilih yang dipakai. Foto diperkecil dulu, sehingga lokasi yang mungkin disimpan kamera di dalamnya terhapus. File lain dikirim apa adanya.',
  'The short version': 'Versi singkat',
  'Their name, picture or bio, or something illegal':
    'Nama, foto, atau bionya, atau sesuatu yang ilegal',
  'There is one exception. If a member uses the website, the seed holds that member’s copy, and the operator would technically be able to read it. [We don’t: to be confirmed.]':
    'Ada satu pengecualian. Jika seorang anggota memakai situs web, server seed memegang salinan milik anggota itu, dan secara teknis pengelola bisa membacanya. [Kami tidak melakukannya: perlu dikonfirmasi.]',
  'This account was deleted. Its votes, and projects others are in, stay.':
    'Akun ini telah dihapus. Suaranya, dan proyek yang diikuti orang lain, tetap ada.',
  'What a notification says is sealed so that only your device can open it, and the seed if you use the website. Those in between see that something was sent to your device, and by which account.':
    'Isi notifikasi disegel sehingga hanya perangkatmu yang bisa membukanya, dan server seed jika kamu memakai situs web. Pihak di antaranya melihat bahwa sesuatu dikirim ke perangkatmu, dan oleh akun mana.',
  'What is it about?': 'Ini tentang apa?',
  'What is private': 'Apa yang privat',
  'What is public': 'Apa yang publik',
  'What other computers can see': 'Apa yang bisa dilihat komputer lain',
  'What the seed keeps': 'Apa yang disimpan server seed',
  'What we do': 'Apa yang kami lakukan',
  'Who to contact': 'Siapa yang bisa dihubungi',
  'Write to {contact}. If someone is in danger now, call the police first.':
    'Tulis ke {contact}. Jika seseorang sedang dalam bahaya, hubungi polisi dulu.',
  'You blocked them. You can also report a message in the chat.':
    'Kamu sudah memblokirnya. Kamu juga bisa melaporkan pesan di obrolan.',
  'You can see and change what you published in the app, and save a copy of your chats in Settings. For anything the seed holds, or to complain, write to {contact}. We answer within [30 days]. In Australia you can also turn to the Office of the Australian Information Commissioner (oaic.gov.au).':
    'Kamu bisa melihat dan mengubah apa yang kamu terbitkan di aplikasi, dan menyimpan salinan obrolanmu di Pengaturan. Untuk apa pun yang dipegang server seed, atau untuk mengajukan keluhan, tulis ke {contact}. Kami menjawab dalam [30 hari]. Di Australia kamu juga bisa menghubungi Office of the Australian Information Commissioner (oaic.gov.au).',
  'You marked this account as a bot.': 'Kamu menandai akun ini sebagai bot.',
  'Your account': 'Akunmu',
  'Your account is made from 24 words. There is no email address, phone number or password, and nobody can reset it for you.':
    'Akunmu dibuat dari 24 kata. Tidak ada alamat email, nomor telepon, atau kata sandi, dan tidak ada yang bisa mengatur ulang untukmu.',
  'Your account, for good: nobody, you included, can sign in or post as you again.':
    'Akunmu, untuk selamanya: tidak ada yang bisa masuk atau memposting sebagai kamu lagi, termasuk kamu sendiri.',
  'Your default place stays on your device. A place you add to something public is public.':
    'Tempat bawaanmu tetap ada di perangkatmu. Tempat yang kamu tambahkan ke sesuatu yang publik menjadi publik.',
  'Your internet address is kept in memory only, for at most a day, to limit sign-ups and searches. The hosting company may keep connection logs of its own. The servers are in {country}.':
    'Alamat internetmu hanya disimpan di memori, paling lama sehari, untuk membatasi pendaftaran dan pencarian. Perusahaan hosting mungkin menyimpan log koneksinya sendiri. Servernya berada di {country}.',
  'Your name, pictures, bio and area.': 'Nama, foto, bio, dan wilayahmu.',
  'Your public posts, threads and comments, from every page of the app.':
    'Postingan, utas, dan komentar publikmu, dari setiap halaman aplikasi.',
  'Your rights': 'Hakmu',
  '[We remove what we can from our own server and from view in the app, and report it to the authorities as the law requires.]':
    '[Kami menghapus apa yang bisa kami hapus dari server kami sendiri dan dari tampilan di aplikasi, dan melaporkannya ke pihak berwenang sebagaimana diwajibkan hukum.]',
  '{done} of {total}': '{done} dari {total}',
  '{n} couldn’t be taken down: the places they are in aren’t answering now. Once your account is closed, nobody can take them down.':
    '{n} tidak bisa diturunkan: tempat yang memuatnya sedang tidak menjawab. Setelah akunmu ditutup, tidak ada yang bisa menurunkannya.',
  'Choose Child abuse as the reason. Moderators are then told straight away, except about private chats, which they can’t see.':
    'Pilih Kekerasan terhadap anak sebagai alasannya. Moderator langsung diberi tahu, kecuali untuk obrolan privat, yang tidak bisa mereka lihat.',
};
