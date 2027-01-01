import type { Entry } from '../languages.ts';

/** Privacy policy, child safety rules, joining at 18 and deleting an account (docs/mockups/store-ready.html). */
export const storeScreens: Record<string, Entry> = {
  'A copy of everything public. For people who use the website also: their private chats, when they signed up and were last active, their passkeys (the public half), and what each browser says it is. For people who allow notifications: an address for each device.':
    'Копия всего публичного. Для тех, кто пользуется сайтом, ещё и личные чаты, время регистрации и последней активности, ключи доступа (их открытая часть) и то, что каждый браузер сообщает о себе. Для тех, кто разрешил уведомления, — адрес каждого устройства.',
  'A place you search for, or the spot to be named, goes to OpenStreetMap’s Nominatim service. The map’s pictures come from CARTO or MapLibre, who see your internet address and which part of the map you look at.':
    'Место, которое вы ищете, или точка, которой нужно название, отправляется в сервис Nominatim проекта OpenStreetMap. Изображения карты приходят от CARTO или MapLibre: они видят ваш интернет-адрес и то, какую часть карты вы смотрите.',
  Age: 'Возраст',
  'Any sexual content involving someone under 18, also when it is drawn or made by a computer. Approaching a child sexually, or asking a child for pictures. Threatening a child with pictures. Sharing where to find such material.':
    'Любые материалы сексуального характера с участием человека младше 18 лет, в том числе нарисованные или созданные компьютером. Сексуальные домогательства к ребёнку или просьбы прислать снимки. Угрозы ребёнку с использованием снимков. Сообщения о том, где найти такие материалы.',
  'Anyone can read these, also without an account, with your username on them: your profile; public projects, events, requests, posts, comments and project chats, with their photos, files and places; your votes, ratings and roles; who you follow and vouch for; reports you make about public posts; what you borrow or give in the commons; and donations, unless you give privately.':
    'Это может прочитать кто угодно, даже без аккаунта, и рядом будет ваше имя пользователя: ваш профиль; публичные проекты, события, запросы, посты, комментарии и чаты проектов с их фотографиями, файлами и местами; ваши голоса, оценки и роли; на кого вы подписаны и за кого поручились; ваши жалобы на публичные посты; что вы берёте или отдаёте в общем достоянии; и пожертвования, если только вы не жертвуете без показа имени.',
  'Anyone on the network can see that one account invited another, but not to what. Anyone in a chat can save a copy of it.':
    'Любой в сети может увидеть, что один аккаунт пригласил другой, но не куда именно. Любой участник чата может сохранить его копию.',
  'Block them. You can also report a message in the chat.':
    'Заблокируйте этого человека. Вы также можете пожаловаться на сообщение в чате.',
  'Call the police first. In Australia the number is 000.':
    'Сначала позвоните в полицию. В Австралии номер 000.',
  'Camera, microphone and files': 'Камера, микрофон и файлы',
  'Changes to this policy are posted here.': 'Изменения этой политики публикуются здесь.',
  'Child safety rules': 'Правила безопасности детей',
  'Choose it below on their profile, tap ⋮, then Report.':
    'Выберите это ниже в профиле, нажмите ⋮, затем «Пожаловаться».',
  'Close my account anyway': 'Всё равно закрыть мой аккаунт',
  'Closing your account': 'Закрытие аккаунта',
  'Computers in the network connect to each other, so the ones yours connects to can see your internet address. When you open the feed, search or look at the map, computers of other members or the seed answer, and get your search words or the place you are looking at.':
    'Компьютеры в сети соединяются друг с другом, поэтому те, с которыми соединяется ваш, видят ваш интернет-адрес. Когда вы открываете ленту, ищете что-то или смотрите карту, отвечают компьютеры других участников или seed-узел, и они получают слова вашего поиска или место, которое вы смотрите.',
  'Copies on other people’s devices can’t be called back, so telling the police matters.':
    'Копии на устройствах других людей нельзя отозвать, поэтому важно сообщить в полицию.',
  'Copies on other people’s devices. Nobody can call those back.':
    'Копии на устройствах других людей. Отозвать их не может никто.',
  'Could not delete this account.': 'Не удалось удалить этот аккаунт.',
  'Delete your account any time in Settings. Your profile and your own posts go with it.':
    'Удалить аккаунт можно в любое время в настройках. Вместе с ним исчезнут ваш профиль и ваши собственные посты.',
  'Deleted account': 'Удалённый аккаунт',
  'Deleting your account': 'Удаление аккаунта',
  'Direct messages, groups, private communities and private events are held only by their members’ devices, and are encrypted while they travel.':
    'Личные сообщения, группы, закрытые сообщества и закрытые события хранятся только на устройствах их участников и передаются в зашифрованном виде.',
  'Donations go to a legal organisation that the network approved, through its own payment page or bank account. We never receive the money or see your card. The amount is public, and so is your name unless you give privately.':
    'Пожертвования поступают юридически оформленной организации, которую одобрила сеть, через её собственную страницу оплаты или банковский счёт. Мы никогда не получаем эти деньги и не видим вашу карту. Сумма публична, и ваше имя тоже, если только вы не жертвуете без показа имени.',
  'Don’t share it, not even to warn others. Tap ⋮ on it, then Report. Then write to {contact} and say where it is, without sending the material itself.':
    'Не пересылайте это, даже чтобы предупредить других. Нажмите ⋮ рядом с материалом, затем «Пожаловаться». После этого напишите на {contact} и укажите, где он находится, не отправляя сам материал.',
  'Emptying your profile': 'Очистка профиля',
  'For good. Here is exactly what goes and what stays.':
    'Навсегда. Вот что именно исчезнет, а что останется.',
  'I am 18 or older': 'Мне 18 лет или больше',
  'If a child is in danger now': 'Если ребёнок сейчас в опасности',
  'If you have lost your 24 words and are signed in nowhere, nobody can delete the account for you, because nobody else has the key.':
    'Если вы потеряли свои 24 слова и нигде не вошли в аккаунт, никто не сможет удалить его за вас, потому что ключа больше ни у кого нет.',
  'If you see it': 'Если вы это увидели',
  'In Settings, under Account, choose Delete account. Your profile is emptied, your posts, threads and comments are taken down, and the account is closed for good. If you used the website, the seed deletes your private chats and sign-in records 30 days later.':
    'В настройках, в разделе «Аккаунт», выберите «Удалить аккаунт». Ваш профиль очистится, ваши посты, обсуждения и комментарии будут убраны, а аккаунт закроется навсегда. Если вы пользовались сайтом, seed-узел удалит ваши личные чаты и данные для входа через 30 дней.',
  'In a call, the other person’s device can see your internet address, and a Google server helps the two devices find each other.':
    'Во время звонка устройство собеседника видит ваш интернет-адрес, а сервер Google помогает двум устройствам найти друг друга.',
  'Calls use a relay, a computer in the network that passes the sound on. It sees the internet addresses of both devices but can’t hear the call. “Only call directly” in Settings keeps your calls away from relays.':
    'Звонки идут через ретранслятор — компьютер сети, который передаёт звук. Он видит интернет-адреса обоих устройств, но не может слышать разговор. Если включить «Звонить только напрямую» в настройках, ваши звонки не будут идти через ретрансляторы.',
  'In the apps, each device makes a key of its own and keeps it. On the website, the seed runs one device of your account for you and holds its key.':
    'В приложениях каждое устройство создаёт собственный ключ и хранит его у себя. На сайте seed-узел держит для вас одно устройство вашего аккаунта и хранит его ключ.',
  'It isn’t a real person': 'Это не реальный человек',
  'Its letters (fonts) come from Google, which sees your internet address. Your sign-in, settings and drafts are kept in your browser. There are no advertising or tracking cookies.':
    'Шрифты сайта загружаются от Google, который видит ваш интернет-адрес. Данные для входа, настройки и черновики хранятся в вашем браузере. Рекламных и отслеживающих файлов cookie нет.',
  'Keep the app open. If it closes, it carries on when you open it again.':
    'Не закрывайте приложение. Если оно закроется, удаление продолжится, когда вы откроете его снова.',
  'Last updated: {date}. Operator: {name}. Contact: {contact}.':
    'Последнее обновление: {date}. Оператор: {name}. Контакт: {contact}.',
  'Mark the account as a bot. Members review it.':
    'Отметьте аккаунт как бота. Участники его проверят.',
  'Messages or calls to me': 'Сообщения или звонки мне',
  'Never allowed': 'Запрещено всегда',
  'Not possible right now.': 'Сейчас это невозможно.',
  'Only if you allow them, your device gets an address from Google, your UnifiedPush app or your browser’s maker, and gives it to the seed and up to two other computers that members approved. When you turn notifications off, sign out or delete your account, the address is taken back.':
    'Только если вы разрешите, ваше устройство получает адрес от Google, вашего приложения UnifiedPush или производителя вашего браузера и передаёт его seed-узлу и ещё не более чем двум компьютерам, которые одобрили участники. Когда вы выключаете уведомления, выходите или удаляете аккаунт, этот адрес отзывается.',
  'Other people’s devices keep copies of all this. You can edit or delete a post, and the app then stops showing it, but the record stays on the network.':
    'Устройства других людей хранят копии всего этого. Вы можете изменить или удалить пост, и приложение перестанет его показывать, но запись останется в сети.',
  Payments: 'Платежи',
  'Privacy policy': 'Политика конфиденциальности',
  'Projects, events and requests you started stay, without your name, and so do your votes and the messages you sent to others. Other people’s devices may keep copies of what was public, and nobody can call those back.':
    'Проекты, события и запросы, которые вы начали, остаются без вашего имени, как и ваши голоса и сообщения, которые вы отправили другим. На устройствах других людей могут сохраниться копии того, что было публичным, и отозвать их не может никто.',
  'Projects, events and requests you started, and your votes, under the name “Deleted account”. Other people take part in them.':
    'Проекты, события и запросы, которые вы начали, и ваши голоса — под именем «Удалённый аккаунт». В них участвуют другие люди.',
  'Public things are public for good. We don’t sell data, show ads, or use analytics or tracking.':
    'Публичное остаётся публичным навсегда. Мы не продаём данные, не показываем рекламу и не используем аналитику или отслеживание.',
  'Public too are technical records the network needs: your public key and one for each of your devices, that you were active (at most once an hour), and your app’s version and storage setting.':
    'Публичны и технические записи, нужные сети: ваш открытый ключ и по одному для каждого вашего устройства, то, что вы были активны (не чаще раза в час), а также версия приложения и настройка хранения.',
  'Report {name}': 'Пожаловаться: {name}',
  'Rules and privacy': 'Правила и конфиденциальность',
  'Sexual content involving children, scams, and anything else that is against the law.':
    'Сексуальные материалы с участием детей, мошенничество и всё остальное, что нарушает закон.',
  'Signing out': 'Выход из аккаунта',
  'Social Production is a peer-to-peer network. What you publish is stored by the computers taking part, including yours. The operator runs the website and one server that is always on, the seed.':
    'Social Production — одноранговая сеть. То, что вы публикуете, хранят компьютеры участников, включая ваш. Оператор поддерживает сайт и один постоянно включённый сервер — seed-узел.',
  'Social Production is for people aged 18 and over. Everyone confirms this when they join.':
    'Social Production — для людей от 18 лет. Каждый подтверждает это при вступлении.',
  'Something they wrote or posted': 'Что-то, что этот человек написал или опубликовал',
  'Taking down your posts and comments': 'Удаление ваших постов и комментариев',
  'The app asks where you are only when you tap to use it, and only roughly. It never follows you or asks in the background.':
    'Приложение спрашивает, где вы находитесь, только когда вы сами нажимаете, чтобы это использовать, и только приблизительно. Оно никогда не следит за вами и не спрашивает в фоновом режиме.',
  'The camera is used only to scan QR codes, and the microphone only in calls, which are encrypted and never recorded. Only the photos and files you choose are used. Photos are made smaller first, which removes the location a camera may have saved in them. Other files are sent as they are.':
    'Камера используется только для сканирования QR-кодов, а микрофон — только в звонках, которые шифруются и никогда не записываются. Используются только те фотографии и файлы, которые вы выбрали. Фотографии сначала уменьшаются, и при этом удаляется место съёмки, которое могла сохранить камера. Другие файлы отправляются как есть.',
  'The short version': 'Коротко',
  'Their name, picture or bio, or something illegal':
    'Имя, фото или описание этого человека либо что-то незаконное',
  'There is one exception. If a member uses the website, the seed holds that member’s copy, and the operator would technically be able to read it. [We don’t: to be confirmed.]':
    'Есть одно исключение. Если участник пользуется сайтом, его копию хранит seed-узел, и технически оператор мог бы её прочитать. [Мы этого не делаем: требует подтверждения.]',
  'This account was deleted. Its votes, and projects others are in, stay.':
    'Этот аккаунт удалён. Его голоса и проекты, в которых есть другие люди, остаются.',
  'What a notification says is sealed so that only your device can open it, and the seed if you use the website. Those in between see that something was sent to your device, and by which account.':
    'Содержание уведомления запечатано так, что открыть его может только ваше устройство, а если вы пользуетесь сайтом, то и seed-узел. Посредники видят, что на ваше устройство что-то отправлено и каким аккаунтом.',
  'What is it about?': 'На что вы жалуетесь?',
  'What is private': 'Что закрыто',
  'What is public': 'Что публично',
  'What other computers can see': 'Что видят другие компьютеры',
  'What the seed keeps': 'Что хранит seed-узел',
  'What we do': 'Что делаем мы',
  'Who to contact': 'К кому обратиться',
  'Write to {contact}. If someone is in danger now, call the police first.':
    'Напишите на {contact}. Если кто-то сейчас в опасности, сначала позвоните в полицию.',
  'You blocked them. You can also report a message in the chat.':
    'Вы заблокировали этого человека. Вы также можете пожаловаться на сообщение в чате.',
  'You can see and change what you published in the app, and save a copy of your chats in Settings. For anything the seed holds, or to complain, write to {contact}. We answer within [30 days]. In Australia you can also turn to the Office of the Australian Information Commissioner (oaic.gov.au).':
    'Вы можете просматривать и изменять то, что опубликовали в приложении, и сохранить копию своих чатов в настройках. По поводу всего, что хранит seed-узел, или чтобы подать жалобу, напишите на {contact}. Мы отвечаем в течение [30 дней]. В Австралии можно также обратиться в Управление комиссара по информации Австралии (Office of the Australian Information Commissioner, oaic.gov.au).',
  'You marked this account as a bot.': 'Вы отметили этот аккаунт как бота.',
  'Your account': 'Ваш аккаунт',
  'Your account is made from 24 words. There is no email address, phone number or password, and nobody can reset it for you.':
    'Ваш аккаунт создан из 24 слов. Нет ни адреса электронной почты, ни номера телефона, ни пароля, и никто не может сбросить его за вас.',
  'Your account, for good: nobody, you included, can sign in or post as you again.':
    'Ваш аккаунт, навсегда: никто, включая вас, больше не сможет войти или публиковать от вашего имени.',
  'Your default place stays on your device. A place you add to something public is public.':
    'Ваше место по умолчанию остаётся на вашем устройстве. Место, которое вы добавляете к чему-то публичному, публично.',
  'Your internet address is kept in memory only, for at most a day, to limit sign-ups and searches. The hosting company may keep connection logs of its own. The servers are in {country}.':
    'Ваш интернет-адрес хранится только в оперативной памяти, не дольше суток, чтобы ограничивать число регистраций и поисковых запросов. Хостинг-компания может вести собственные журналы подключений. Страна, где находятся серверы: {country}.',
  'Your name, pictures, bio and area.': 'Ваше имя, фотографии, описание и район.',
  'Your public posts, threads and comments, from every page of the app.':
    'Ваши публичные посты, обсуждения и комментарии — со всех страниц приложения.',
  'Your rights': 'Ваши права',
  '[We remove what we can from our own server and from view in the app, and report it to the authorities as the law requires.]':
    '[Мы удаляем то, что можем, с нашего собственного сервера и из видимого в приложении и сообщаем об этом властям, как того требует закон.]',
  '{done} of {total}': '{done} из {total}',
  '{n} couldn’t be taken down: the places they are in aren’t answering now. Once your account is closed, nobody can take them down.':
    'Не удалось убрать: {n}. Места, где это находится, сейчас не отвечают. Когда аккаунт будет закрыт, убрать это не сможет никто.',
  'Choose Child abuse as the reason. Moderators are then told straight away, except about private chats, which they can’t see.':
    'Выберите причину «Насилие над ребёнком». Тогда модераторам сообщат сразу, кроме случаев в личных чатах, которые они не видят.',
};
