# Glossary for translations

One agreed word per language, so a term reads the same on every screen. Status: **agreed by the owner on 22 Dec 2026**, the tone below included. The translations are made by machine; the owner decided on 23 Dec 2026 that they may go live without a native speaker's check. Corrections are welcome. Russian is what the app already uses.

Every text is listed in [STRINGS.md](STRINGS.md); how the list works is in [ADR 0164](decisions/0164-list-of-all-text.md).

## Voice
- Plain, friendly and short. Translate the meaning, not the words. Keep `{slots}` exactly.
- How each language says "you": Spanish `tú`, French `vous`, Portuguese `você`, Indonesian `kamu`, Hindi `आप`, Bengali `আপনি`, Chinese `你`. Arabic buttons use nouns ("استعارة", "متابعة") where that reads naturally, which avoids addressing a man or a woman; the same goes for gendered words elsewhere.
- Never translate: Social Production, Holochain, Stripe, people's names, project titles, channel names.

## One name for one thing
English words chosen on 26 Dec 2026 from what the platform map found (#631): the one the app already used most. Asking a service for something keeps its own words (New request, Request settings). `ui/tests/oneName.test.mjs` fails when an old one comes back.

| Use | For | Not |
| --- | --- | --- |
| Holding body | the non-profit that legally holds things: its tab, its page, and on a thing | Holders, Legal holder |
| Request settings | whether and how a service takes requests | Service settings |
| Channels and communities | the panel at the left | Networks (Network is the page about computers) |
| Take part | the tab of a project where the work is, for screen readers too | Participation |
| Organizer | someone who runs an event or community | Organiser |
| New … | the title of a form behind + ("New channel", "New thread"); its last button says Create, Publish or Post | Create … as a title |
| Request | what one person asks others for: hands, time and roles, on its own page. Projects don't make requests; they start activities. Renamed from "help request" by the owner on purpose | Help request, anywhere a person can see it |
| Borrow, Ask to borrow | taking something from the commons, for yourself or your project | Request it |
| Order, Show first | Order is Trending or Most recent; in Region, Show first is Nearest or Soonest | two parts called Order |
| Home area | the town on your profile, which everyone sees; the commons uses it | Area |
| Starting place | where the Region feed and the map open; only this device knows it | Default location, home area |
| Hide chat | a chat leaves your list until someone writes; nothing is deleted | Delete chat |
| Delete chat | your copy of a chat with one person goes from all your devices, for good; they keep theirs | Hide chat |

## Spanish, Mandarin, French, Hindi

| English | Spanish | Mandarin | French | Hindi |
| --- | --- | --- | --- | --- |
| Commons (what the network holds together) | bienes comunes | 共有资源 | communs | साझा संपत्ति |
| Holding body (non-profit that legally holds it) | entidad titular | 持有机构 | organisme détenteur | धारक संस्था |
| Fund (money raised for one purchase) | fondo | 专项资金 | cagnotte | कोष |
| Donate | donar | 捐款 | faire un don | दान करें |
| Borrow | pedir prestado | 借用 | emprunter | उधार लें |
| Project | proyecto | 项目 | projet | प्रोजेक्ट |
| Phase | fase | 阶段 | phase | चरण |
| Plan | plan | 计划 | plan | योजना |
| Activity (a dated session of work) | actividad | 活动安排 | activité | गतिविधि |
| Event | evento | 活动 | événement | कार्यक्रम |
| Request (asking for something) | solicitud | 请求 | demande | अनुरोध |
| Channel (a topic) | canal | 频道 | canal | चैनल |
| Community | comunidad | 社区 | communauté | समुदाय |
| Thread (a discussion) | hilo | 讨论帖 | discussion | चर्चा |
| Post | publicación | 帖子 | publication | पोस्ट |
| Proposal | propuesta | 提案 | proposition | प्रस्ताव |
| Vote | voto / votar | 投票 | vote / voter | वोट / वोट दें |
| Support, Oppose | a favor, en contra | 支持、反对 | pour, contre | समर्थन, विरोध |
| Quorum (votes needed to count) | quórum | 法定票数 | quorum | कोरम |
| Member | miembro | 成员 | membre | सदस्य |
| Full member (whose votes count fully) | miembro pleno | 正式成员 | membre à part entière | पूर्ण सदस्य |
| Moderator | moderador/a | 管理员 | modérateur·rice | मॉडरेटर |
| Report (flag a problem) | denunciar | 举报 | signaler | रिपोर्ट करें |
| Follow | seguir | 关注 | suivre | फ़ॉलो करें |
| Private | privado | 私密 | privé | निजी |
| Recovery phrase (the 24 words) | frase de recuperación | 恢复短语 | phrase de récupération | रिकवरी वाक्यांश |
| Passkey | llave de acceso | 通行密钥 | clé d’accès | पासकी |

## Portuguese, Indonesian, Bengali, Arabic, and Russian today

| English | Portuguese (Brazil) | Indonesian | Bengali | Arabic | Russian |
| --- | --- | --- | --- | --- | --- |
| Commons (what the network holds together) | bens comuns | milik bersama | যৌথ সম্পদ | الموارد المشتركة | общее достояние |
| Holding body (non-profit that legally holds it) | entidade titular | lembaga pemegang | ধারক সংস্থা | الجهة الحائزة | держатель |
| Fund (money raised for one purchase) | fundo | dana | তহবিল | صندوق | фонд |
| Donate | doar | donasi | দান করুন | تبرّع | пожертвовать |
| Borrow | pegar emprestado | pinjam | ধার নিন | استعارة | взять |
| Project | projeto | proyek | প্রকল্প | مشروع | проект |
| Phase | fase | tahap | ধাপ | مرحلة | фаза |
| Plan | plano | rencana | পরিকল্পনা | خطة | план |
| Activity (a dated session of work) | atividade | kegiatan | কার্যক্রম | نشاط | активность |
| Event | evento | acara | অনুষ্ঠান | فعالية | событие |
| Request (asking for something) | pedido | permintaan | অনুরোধ | طلب | запрос |
| Channel (a topic) | canal | kanal | চ্যানেল | قناة | канал |
| Community | comunidade | komunitas | কমিউনিটি | مجتمع | сообщество |
| Thread (a discussion) | tópico | utas | আলোচনা | نقاش | обсуждение |
| Post | publicação | postingan | পোস্ট | منشور | пост |
| Proposal | proposta | usulan | প্রস্তাব | مقترح | предложение |
| Vote | voto / votar | suara / beri suara | ভোট / ভোট দিন | صوت / تصويت | голос / голосовать |
| Support, Oppose | a favor, contra | dukung, tolak | সমর্থন, বিরোধিতা | مؤيد، معارض | поддержка, против |
| Quorum (votes needed to count) | quórum | kuorum | কোরাম | النصاب | кворум |
| Member | membro | anggota | সদস্য | عضو | участник |
| Full member (whose votes count fully) | membro pleno | anggota penuh | পূর্ণ সদস্য | عضو كامل | полноправный участник |
| Moderator | moderador(a) | moderator | মডারেটর | مشرف | модератор |
| Report (flag a problem) | denunciar | laporkan | রিপোর্ট করুন | إبلاغ | пожаловаться |
| Follow | seguir | ikuti | অনুসরণ করুন | متابعة | подписаться |
| Private | privado | privat | ব্যক্তিগত | خاص | закрытый |
| Recovery phrase (the 24 words) | frase de recuperação | frasa pemulihan | পুনরুদ্ধার বাক্যাংশ | عبارة الاسترداد | фраза восстановления |
| Passkey | chave de acesso | kunci sandi | পাসকি | مفتاح المرور | ключ доступа |

## Words to check first
- **Commons.** No everyday word exists in most of these languages. Spanish, French and Portuguese use the movement's own term; Mandarin says "resources held together", Hindi and Bengali "shared property", Arabic "shared resources", Indonesian "owned together".
- **Holding body.** Must sound like a non-profit that looks after things, not an owner or a holding company.
- **Vote and quorum.** Mandarin 法定票数 sounds official; 所需票数 ("votes needed") is plainer.
- **Community** in Bengali is কমিউনিটি because সম্প্রদায় often means a religious community.
- **Activity and event** are close in Mandarin (活动安排, 活动).
