import json,sys
W='/tmp/claude-0/-home-user-app/52cbd661-e4f8-51a9-b0f7-9c0d46148c96/scratchpad/work'
K='''A chat has at most {MEMBERS_MAX} people.
A reason is at most {REASON_MAX} characters
A request needs a title of at most {TITLE_MAX} characters
A request needs details of at most {BODY_MAX} characters
A value is at most {LABEL_MAX} characters.
Add up to {PHOTOS_MAX} photos.
At most {MAX_SPACES} spaces at a time.
It has already moved: it is in {} now.
Not yet: {e}. Or ask {VOUCHES_FOR_FULL} full members to vouch.
Only organizers can {what} organizers.
Only {l} left for them.
Passkey not accepted: {e}
Sign-in failed: {e}
Stripe can't be reached: {e}
Stripe refused the key ({}). It needs read access to Checkout Sessions.
There is no privacy switch called {}.
This account moved to the desktop app. {how}
Username must be {USERNAME_MIN}–{USERNAME_MAX} characters
Username must be {HANDLE_MIN}–{HANDLE_MAX} characters
You can attach up to {ATTACHMENTS_MAX} files
You can pin at most {PINS_MAX} messages
steady activity needs {STEADY_ACTIVE_DAYS} active days, got {days}
steady activity needs a chain at least 30 days old
add
remove
linked record'''.split('\n')
T={
'es':'''Un chat tiene como máximo {MEMBERS_MAX} personas.
Un motivo tiene como máximo {REASON_MAX} caracteres
Una solicitud necesita un título de {TITLE_MAX} caracteres como máximo
Una solicitud necesita detalles de {BODY_MAX} caracteres como máximo
Un valor tiene como máximo {LABEL_MAX} caracteres.
Añade hasta {PHOTOS_MAX} fotos.
Como máximo {MAX_SPACES} espacios a la vez.
Ya ha avanzado: ahora está en {}.
Todavía no: {e}. O pide a {VOUCHES_FOR_FULL} miembros plenos que te avalen.
Solo quienes organizan pueden {what} organizadores.
Solo quedan {l} para esta persona.
Llave de acceso no aceptada: {e}
No se pudo iniciar sesión: {e}
No se puede conectar con Stripe: {e}
Stripe rechazó la clave ({}). Necesita acceso de lectura a Checkout Sessions.
No existe ningún ajuste de privacidad llamado {}.
Esta cuenta se trasladó a la app de escritorio. {how}
El nombre de usuario debe tener entre {USERNAME_MIN} y {USERNAME_MAX} caracteres
El nombre de usuario debe tener entre {HANDLE_MIN} y {HANDLE_MAX} caracteres
Puedes adjuntar hasta {ATTACHMENTS_MAX} archivos
Puedes fijar como máximo {PINS_MAX} mensajes
la actividad constante necesita {STEADY_ACTIVE_DAYS} días activos, y llevas {days}
la actividad constante necesita una cuenta de al menos 30 días
añadir
quitar
registro vinculado''',
'zh':'''一个聊天最多 {MEMBERS_MAX} 人。
理由最多 {REASON_MAX} 个字符
请求需要标题，最多 {TITLE_MAX} 个字符
请求需要详细说明，最多 {BODY_MAX} 个字符
一项价值最多 {LABEL_MAX} 个字符。
最多添加 {PHOTOS_MAX} 张照片。
一次最多 {MAX_SPACES} 个空间。
它已经进入下一步：现在处于{}。
还不行：{e}。你也可以请 {VOUCHES_FOR_FULL} 位正式成员为你担保。
只有组织者可以{what}组织者。
只剩 {l} 可以给对方。
通行密钥未被接受：{e}
登录失败：{e}
无法连接 Stripe：{e}
Stripe 拒绝了这个密钥（{}）。它需要 Checkout Sessions 的读取权限。
没有名为 {} 的隐私开关。
这个账户已移到桌面应用。{how}
用户名必须为 {USERNAME_MIN}–{USERNAME_MAX} 个字符
用户名必须为 {HANDLE_MIN}–{HANDLE_MAX} 个字符
最多可以附加 {ATTACHMENTS_MAX} 个文件
最多可以置顶 {PINS_MAX} 条消息
持续活跃需要 {STEADY_ACTIVE_DAYS} 个活跃日，目前有 {days} 个
持续活跃需要账户至少已有 30 天
添加
移除
关联的记录''',
'fr':'''Une conversation compte au plus {MEMBERS_MAX} personnes.
Un motif compte au plus {REASON_MAX} caractères
Une demande a besoin d’un titre de {TITLE_MAX} caractères au plus
Une demande a besoin de détails de {BODY_MAX} caractères au plus
Une valeur compte au plus {LABEL_MAX} caractères.
Ajoutez jusqu’à {PHOTOS_MAX} photos.
Au plus {MAX_SPACES} espaces à la fois.
C’est déjà passé à la suite : phase actuelle, {}.
Pas encore : {e}. Ou demandez à {VOUCHES_FOR_FULL} membres à part entière de vous parrainer.
Seule l’organisation peut {what} des organisateur·rices.
Il ne reste que {l} pour cette personne.
Clé d’accès refusée : {e}
Échec de la connexion : {e}
Impossible de joindre Stripe : {e}
Stripe a refusé la clé ({}). Elle a besoin d’un accès en lecture à Checkout Sessions.
Il n’y a pas d’option de confidentialité nommée {}.
Ce compte est passé à l’application pour ordinateur. {how}
Le nom d’utilisateur doit compter de {USERNAME_MIN} à {USERNAME_MAX} caractères
Le nom d’utilisateur doit compter de {HANDLE_MIN} à {HANDLE_MAX} caractères
Vous pouvez joindre jusqu’à {ATTACHMENTS_MAX} fichiers
Vous pouvez épingler au plus {PINS_MAX} messages
une activité régulière demande {STEADY_ACTIVE_DAYS} jours actifs, vous en avez {days}
une activité régulière demande un compte d’au moins 30 jours
ajouter
retirer
fiche liée''',
'hi':'''एक चैट में ज़्यादा से ज़्यादा {MEMBERS_MAX} लोग हो सकते हैं।
वजह ज़्यादा से ज़्यादा {REASON_MAX} अक्षरों की हो सकती है
अनुरोध के लिए शीर्षक चाहिए, ज़्यादा से ज़्यादा {TITLE_MAX} अक्षर
अनुरोध के लिए विवरण चाहिए, ज़्यादा से ज़्यादा {BODY_MAX} अक्षर
एक मूल्य ज़्यादा से ज़्यादा {LABEL_MAX} अक्षरों का हो सकता है।
{PHOTOS_MAX} तक फ़ोटो जोड़ें।
एक बार में ज़्यादा से ज़्यादा {MAX_SPACES} स्पेस।
यह पहले ही आगे बढ़ चुका है: अब यह यहाँ है: {}।
अभी नहीं: {e}। या {VOUCHES_FOR_FULL} पूर्ण सदस्यों से भरोसा जताने को कहें।
आयोजकों को {what} का काम सिर्फ़ आयोजक कर सकते हैं।
इनके लिए सिर्फ़ {l} बचा है।
पासकी स्वीकार नहीं हुई: {e}
साइन इन नहीं हो पाया: {e}
Stripe से संपर्क नहीं हो पा रहा: {e}
Stripe ने कुंजी स्वीकार नहीं की ({})। इसे Checkout Sessions पढ़ने की अनुमति चाहिए।
{} नाम का कोई प्राइवेसी स्विच नहीं है।
यह अकाउंट डेस्कटॉप ऐप पर चला गया है। {how}
यूज़रनेम {USERNAME_MIN}–{USERNAME_MAX} अक्षरों का होना चाहिए
यूज़रनेम {HANDLE_MIN}–{HANDLE_MAX} अक्षरों का होना चाहिए
आप {ATTACHMENTS_MAX} तक फ़ाइलें जोड़ सकते हैं
आप ज़्यादा से ज़्यादा {PINS_MAX} मैसेज पिन कर सकते हैं
लगातार सक्रियता के लिए {STEADY_ACTIVE_DAYS} सक्रिय दिन चाहिए, अभी {days} हैं
लगातार सक्रियता के लिए अकाउंट कम से कम 30 दिन पुराना होना चाहिए
जोड़ने
हटाने
जुड़ा हुआ रिकॉर्ड''',
'pt':'''Um chat tem no máximo {MEMBERS_MAX} pessoas.
Um motivo tem no máximo {REASON_MAX} caracteres
Um pedido precisa de um título de até {TITLE_MAX} caracteres
Um pedido precisa de detalhes de até {BODY_MAX} caracteres
Um valor tem no máximo {LABEL_MAX} caracteres.
Adicione até {PHOTOS_MAX} fotos.
No máximo {MAX_SPACES} espaços por vez.
Já avançou: agora está em {}.
Ainda não: {e}. Ou peça o aval de {VOUCHES_FOR_FULL} membros plenos.
Só quem organiza pode {what} organizadores.
Restam só {l} para essa pessoa.
Chave de acesso não aceita: {e}
Não foi possível entrar: {e}
Não foi possível conectar à Stripe: {e}
A Stripe recusou a chave ({}). Ela precisa de acesso de leitura a Checkout Sessions.
Não existe uma opção de privacidade chamada {}.
Esta conta foi para o app de computador. {how}
O nome de usuário deve ter de {USERNAME_MIN} a {USERNAME_MAX} caracteres
O nome de usuário deve ter de {HANDLE_MIN} a {HANDLE_MAX} caracteres
Você pode anexar até {ATTACHMENTS_MAX} arquivos
Você pode fixar no máximo {PINS_MAX} mensagens
a atividade constante precisa de {STEADY_ACTIVE_DAYS} dias ativos, e você tem {days}
a atividade constante precisa de uma conta com pelo menos 30 dias
adicionar
remover
registro vinculado''',
'id':'''Satu obrolan maksimal {MEMBERS_MAX} orang.
Alasan maksimal {REASON_MAX} karakter
Permintaan perlu judul maksimal {TITLE_MAX} karakter
Permintaan perlu rincian maksimal {BODY_MAX} karakter
Satu nilai maksimal {LABEL_MAX} karakter.
Tambahkan hingga {PHOTOS_MAX} foto.
Maksimal {MAX_SPACES} ruang sekaligus.
Ini sudah maju: sekarang ada di {}.
Belum: {e}. Atau minta {VOUCHES_FOR_FULL} anggota penuh untuk menjaminmu.
Hanya penyelenggara yang bisa {what} penyelenggara.
Hanya tersisa {l} untuk orang ini.
Kunci sandi tidak diterima: {e}
Gagal masuk: {e}
Stripe tidak bisa dihubungi: {e}
Stripe menolak kunci ini ({}). Kunci perlu akses baca ke Checkout Sessions.
Tidak ada tombol privasi bernama {}.
Akun ini sudah pindah ke aplikasi desktop. {how}
Nama pengguna harus {USERNAME_MIN}–{USERNAME_MAX} karakter
Nama pengguna harus {HANDLE_MIN}–{HANDLE_MAX} karakter
Kamu bisa melampirkan hingga {ATTACHMENTS_MAX} file
Kamu bisa menyematkan maksimal {PINS_MAX} pesan
aktivitas rutin butuh {STEADY_ACTIVE_DAYS} hari aktif, baru ada {days}
aktivitas rutin butuh akun yang berumur minimal 30 hari
menambahkan
menghapus
catatan tertaut''',
'bn':'''একটি চ্যাটে সর্বোচ্চ {MEMBERS_MAX} জন থাকতে পারেন।
কারণ সর্বোচ্চ {REASON_MAX} অক্ষরের হতে পারে
অনুরোধের একটি শিরোনাম দরকার, সর্বোচ্চ {TITLE_MAX} অক্ষর
অনুরোধের বিবরণ দরকার, সর্বোচ্চ {BODY_MAX} অক্ষর
একটি মূল্যবোধ সর্বোচ্চ {LABEL_MAX} অক্ষরের হতে পারে।
সর্বোচ্চ {PHOTOS_MAX}টি ছবি যোগ করুন।
একসঙ্গে সর্বোচ্চ {MAX_SPACES}টি স্পেস।
এটি আগেই এগিয়ে গেছে: এখন আছে এখানে: {}।
এখনো নয়: {e}। অথবা {VOUCHES_FOR_FULL} জন পূর্ণ সদস্যকে আস্থা জানাতে বলুন।
শুধু আয়োজকেরাই আয়োজকদের {what} পারেন।
এই ব্যক্তির জন্য শুধু {l} বাকি আছে।
পাসকি গ্রহণ করা হয়নি: {e}
সাইন ইন হয়নি: {e}
Stripe-এর সঙ্গে যোগাযোগ করা যাচ্ছে না: {e}
Stripe চাবিটি গ্রহণ করেনি ({})। এর Checkout Sessions পড়ার অনুমতি দরকার।
{} নামে কোনো গোপনীয়তার সুইচ নেই।
এই অ্যাকাউন্ট ডেস্কটপ অ্যাপে চলে গেছে। {how}
ইউজারনেম {USERNAME_MIN}–{USERNAME_MAX} অক্ষরের হতে হবে
ইউজারনেম {HANDLE_MIN}–{HANDLE_MAX} অক্ষরের হতে হবে
আপনি সর্বোচ্চ {ATTACHMENTS_MAX}টি ফাইল যুক্ত করতে পারেন
আপনি সর্বোচ্চ {PINS_MAX}টি বার্তা পিন করতে পারেন
নিয়মিত সক্রিয়তার জন্য {STEADY_ACTIVE_DAYS}টি সক্রিয় দিন দরকার, এখন আছে {days}টি
নিয়মিত সক্রিয়তার জন্য অ্যাকাউন্টের বয়স অন্তত 30 দিন হতে হবে
যোগ করতে
সরাতে
যুক্ত রেকর্ড''',
'ar':'''الحد الأقصى للأشخاص في الدردشة: {MEMBERS_MAX}.
الحد الأقصى لأحرف السبب: {REASON_MAX}
يحتاج الطلب إلى عنوان، والحد الأقصى لأحرفه: {TITLE_MAX}
يحتاج الطلب إلى تفاصيل، والحد الأقصى لأحرفها: {BODY_MAX}
الحد الأقصى لأحرف القيمة: {LABEL_MAX}.
الحد الأقصى للصور: {PHOTOS_MAX}.
الحد الأقصى للمساحات في المرة الواحدة: {MAX_SPACES}.
حدث الانتقال بالفعل. المرحلة الحالية: {}.
ليس بعد: {e}. أو يمكن طلب التزكية من {VOUCHES_FOR_FULL} من الأعضاء الكاملين.
{what} المنظِّمين متاحة للمنظِّمين فقط.
المتبقي لهذا الشخص: {l} فقط.
لم يُقبل مفتاح المرور: {e}
تعذّر تسجيل الدخول: {e}
تعذّر الاتصال بـ Stripe: {e}
رفضت Stripe المفتاح ({}). يحتاج المفتاح إلى إذن قراءة Checkout Sessions.
لا يوجد خيار خصوصية بالاسم {}.
انتقل هذا الحساب إلى تطبيق الحاسوب. {how}
يجب أن يكون عدد أحرف اسم المستخدم بين {USERNAME_MIN} و {USERNAME_MAX}
يجب أن يكون عدد أحرف اسم المستخدم بين {HANDLE_MIN} و {HANDLE_MAX}
الحد الأقصى للملفات المرفقة: {ATTACHMENTS_MAX}
الحد الأقصى للرسائل المثبتة: {PINS_MAX}
يتطلب النشاط المنتظم عدد أيام نشطة قدره {STEADY_ACTIVE_DAYS}، والعدد الحالي {days}
يتطلب النشاط المنتظم حسابًا عمره 30 يومًا على الأقل
إضافة
إزالة
سجل مرتبط'''}
k=json.load(open(W+'/keys-all.json')); at={x['text']:i for i,x in enumerate(k)}
for e in K:
    if e not in at: at[e]=len(k); k.append({'text':e,'f':'lib/services/serverTexts.ts'})
json.dump(k,open(W+'/keys-all.json','w'),ensure_ascii=False)
for c,v in T.items():
    v=v.split('\n'); assert len(v)==len(K),(c,len(v))
    open(f'{W}/tr/{c}10.txt','w').write(''.join(f'{at[e]}|{t}\n' for e,t in zip(K,v)))
open(W+'/src/10.txt','w').write(''.join(f'{at[e]}|{e}\n' for e in K))
