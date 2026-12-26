/** Russian, part of the catalogue (ADR 0114; see ../ru.ts). Machine translation (ADR 0166). */
import type { Entry } from '../languages.ts';

export const part73: Record<string, Entry> = {
  'Why value under capitalism is a social form expressed in exchange, not a natural property of useful things.':
    'Почему стоимость при капитализме — это общественная форма, выраженная в обмене, а не природное свойство полезных вещей.',
  'Currents that emphasise abolishing exchange and building new relations directly, rather than managing the old ones under new owners.':
    'Течения, для которых главное — отменить обмен и напрямую строить новые отношения, а не управлять старыми при новых владельцах.',
  'A market coordinates through prices: a high price tells producers that something is wanted and that they can profit by making it. It is a powerful signal, but it only counts wants backed by money, and it tells you nothing about need.':
    'Рынок согласует действия через цены: высокая цена говорит производителям, что вещь хотят и что на ней можно заработать. Это сильный сигнал, но он учитывает только желания, подкреплённые деньгами, и ничего не говорит о потребности.',
  'Social Production coordinates through stigmergy, the way ants and termites build without a plan or a boss: each one leaves a trace in the shared environment, and the traces guide what others do next. Here the traces are open and readable by everyone. You can mark a proposed project with Demand or Oppose, join it, take a role in an activity, or ask for help. Each mark changes what others see: projects with strong demand rise in the feed, a role with open places shows on the calendar and in the right rail, a request stays visible until its places are filled or its time has passed.':
    'Social Production согласует действия через стигмергию — так муравьи и термиты строят без плана и начальника: каждый оставляет след в общей среде, и следы подсказывают остальным, что делать дальше. Здесь следы открыты и видны всем. Предложенный проект можно отметить как «Спрос» или «Против», присоединиться к нему, взять роль в мероприятии или попросить о помощи. Каждая отметка меняет то, что видят другие: проекты с высоким спросом поднимаются в ленте, роль со свободными местами видна в календаре и на панели справа, а запрос остаётся на виду, пока не заполнятся места или не пройдёт его время.',
  'Nobody allocates the work. People see what is wanted, where help is short and what is already under way, and choose for themselves.':
    'Работу никто не распределяет. Люди видят, что нужно, где не хватает рук и что уже идёт, и выбирают сами.',
  'Every project starts as a proposal. While it collects signals, members add and rate the values it should keep to. Once at least 66% of the signals are Demand, members can vote to move on to planning: a production plan and a distribution plan for a project, an operations plan and an access plan for a service. Members can write competing plans, assess them against the agreed values and vote; the plan that leads is the one carried out.':
    'Каждый проект начинается как предложение. Пока он собирает сигналы, участники добавляют и оценивают ценности, которых он должен держаться. Когда не меньше 66% сигналов — «Спрос», участники могут проголосовать за переход к планированию: план производства и план распределения для проекта, план деятельности и план доступа для услуги. Участники могут писать разные планы, оценивать их по согласованным ценностям и голосовать; выполняют тот план, который стал ведущим.',
  'In the Activity phase the plan becomes dated activities with roles. People sign up for roles, the activity goes ahead once its roles are filled, and afterwards the people who took part check in and rate how it went.':
    'В фазе «Деятельность» план превращается в мероприятия с датами и ролями. Люди записываются на роли, мероприятие проходит, когда роли заполнены, а потом его участники отмечаются и оценивают, как всё прошло.',
  'Alongside projects there are events, requests (for one-off help with a time and roles), services that people can request, and channels and communities for discussion.':
    'Кроме проектов есть события, запросы (разовая помощь со временем и ролями), услуги, которые можно запросить, а также каналы и сообщества для обсуждений.',
  'There are no owners and no administrators. Every change to a project, its phase, plans, updates, links and settings, is decided by its members, and the rules are enforced by every participant’s own copy of the software rather than by a server.':
    'Здесь нет ни владельцев, ни администраторов. Любое изменение проекта — его фазы, планов, обновлений, связей и настроек — решают его участники, а соблюдение правил обеспечивает копия программы у каждого участника, а не сервер.',
  'A decision passes with at least 66% yes among the votes cast, once enough members have voted. How many is enough grows with the group but much more slowly than its size: it is the sample a pollster would need for a confident answer (Cochran’s formula, with a margin of error that tightens as the group grows), and never more than three quarters of the members. Small groups need most of their members; large ones need a representative share.':
    'Решение проходит, если среди поданных голосов не меньше 66% «за» и проголосовало достаточно участников. Сколько достаточно, растёт вместе с группой, но гораздо медленнее неё: это выборка, которая понадобилась бы социологу для уверенного ответа (формула Кокрена, где погрешность уменьшается с ростом группы), и никогда не больше трёх четвертей участников. В маленьких группах нужно большинство участников, в больших — представительная доля.',
  'You can change your vote until the decision is made; then the votes are locked. A vote counts unless the voter’s account had been found to be a bot when the proposal was made, and anyone can challenge a count that left eligible members out.':
    'Голос можно изменить, пока решение не принято; после этого голоса закрыты. Голос учитывается, если к моменту предложения аккаунт голосующего не был признан ботом, и любой может оспорить подсчёт, в котором не учли участников с правом голоса.',
  'Every account can join projects, talk, help and vote straight away. Full member is a label for accounts that two full members vouched for (or that stayed active for 30 days); the only extra it brings is marking accounts as bots. A full member can mark an account they believe is a bot; three marks open a public review, and if 66% of the voters agree, the account is paused and its votes stop counting.':
    'Любой аккаунт может сразу вступать в проекты, общаться, помогать и голосовать. Полноправный участник — это метка для аккаунтов, за которые поручились два полноправных участника (или которые были активны 30 дней); она даёт только одно: право отмечать ботов. Полноправный участник может отметить аккаунт, который считает ботом; три отметки открывают публичную проверку, и если 66% голосующих согласны, аккаунт приостанавливают и его голоса больше не учитываются.',
  'Anyone can report a post, project, comment or message. Everyone can vote on the report, with a quorum sized from the people involved (its members, commenters and those who signalled on it) and a yes share of at least 66%, higher for older or popular items. Serious harm can be hidden quickly while the vote runs, behind a warning you can choose to look past.':
    'Любой может пожаловаться на пост, проект, комментарий или сообщение. Голосовать по жалобе могут все; кворум зависит от числа причастных людей (участников, комментаторов и тех, кто оставил сигнал), а доля «за» должна быть не меньше 66% и выше для старых или популярных записей. Серьёзный вред можно быстро скрыть на время голосования за предупреждением, но вы можете решить всё равно посмотреть.',
  'Social Production runs on Holochain. There is no central database: each person has their own signed record of what they did, and shared data is held by the participants themselves. Your account is a key that only your recovery phrase can restore, and the same phrase works in any copy of the app.':
    'Social Production работает на Holochain. Центральной базы данных нет: у каждого есть своя подписанная запись того, что он сделал, а общие данные хранят сами участники. Ваш аккаунт — это ключ, который может восстановить только ваша фраза восстановления, и эта фраза работает в любой копии приложения.',
  'The desktop app is a full node: it holds a copy of the network and keeps it available for others. A small seed node helps new people find the network and lets browsers take part; the aim is a network that keeps running if that node is ever switched off.':
    'Приложение для компьютера — это полный узел: он хранит копию сети и держит её доступной для других. Небольшой seed-узел помогает новым людям найти сеть и позволяет участвовать из браузера; цель — сеть, которая продолжит работать, даже если этот узел когда-нибудь выключат.',
  'For now the seed node is paid for by people who believe in the project, with no return expected except the network itself. As more people run the desktop app, the network carries itself and that cost falls away. There is nothing to buy and nothing for sale.':
    'Пока seed-узел оплачивают люди, которые верят в проект и не ждут взамен ничего, кроме самой сети. Чем больше людей запускают приложение на компьютере, тем больше сеть держится сама, и эти расходы отпадают. Здесь нечего покупать и ничего не продаётся.',
  'This is an early test network: expect rough edges and the occasional reset while it grows. Use it, start something useful, and tell us what breaks.':
    'Это ранняя тестовая сеть: пока она растёт, возможны шероховатости и иногда сбросы. Пользуйтесь ей, начните что-нибудь полезное и расскажите нам, что ломается.',
  GitHub: 'GitHub',
  Discord: 'Discord',
  Reddit: 'Reddit',
  Windows: 'Windows',
  Linux: 'Linux',
  Android: 'Android',
  "{word} isn't in the word list — check its spelling.":
    'Слова «{word}» нет в списке — проверьте написание.',
  '{n} more words needed.': {
    one: 'Нужно ещё {n} слово.',
    few: 'Нужно ещё {n} слова.',
    many: 'Нужно ещё {n} слов.',
  },
  "That's {n} words; a phrase has 24.": 'Слов сейчас: {n}, а во фразе их 24.',
  'No account with this recovery phrase on this network. Check the words, or create a new account.':
    'В этой сети нет аккаунта с такой фразой восстановления. Проверьте слова или создайте новый аккаунт.',
  '{n}/24 words': '{n}/24 слов',
  'Your account now lives on this computer. If you used it on a website, the website stops hosting it once your history arrives here (you can take it back there with your words). Logging in can take a few minutes while your history arrives from the network.':
    'Теперь ваш аккаунт живёт на этом компьютере. Если вы пользовались им на сайте, сайт перестанет его хранить, как только ваша история окажется здесь (вернуть его туда можно своими словами). Вход может занять несколько минут, пока история приходит из сети.',
  'Proving you are not a bot (a few seconds)…': 'Проверяем, что вы не бот (несколько секунд)…',
  'Confirm with your passkey when your device asks…':
    'Подтвердите ключом доступа, когда устройство попросит…',
  'Setting up your node…': 'Настраиваем ваш узел…',
  'Looking for your account…': 'Ищем ваш аккаунт…',
  'Bringing your history from the network. This can take a few minutes…':
    'Загружаем вашу историю из сети. Это может занять несколько минут…',
  "I've written them down": 'Слова записаны',
  'Word #{n}': 'Слово №{n}',
  'You can always sign in with your recovery phrase.':
    'Войти всегда можно с фразой восстановления.',
  'rk_live_…': 'rk_live_…',
  today: 'сегодня',
  'My calendar': 'Мой календарь',
  'I’m going': 'Я иду',
  'My projects': 'Мои проекты',
  'Requests & commons': 'Запросы и общее достояние',
  'Near me': 'Рядом со мной',
  Call: 'Звонок',
  'Microphone unavailable. Allow microphone access to call.':
    'Микрофон недоступен. Разрешите доступ к микрофону, чтобы звонить.',
  'Could not load this feedback.': 'Не удалось загрузить этот отзыв.',
  'Could not post the comment.': 'Не удалось отправить комментарий.',
  'Could not submit feedback.': 'Не удалось отправить отзыв.',
  '{n} waiting for your answer': 'ждут вашего ответа: {n}',
  Voted: 'По голосованию',
  Lent: 'На время',
  Produce: 'Продукция',
  'Links on the map': 'Связи на карте',
  Shown: 'Показаны',
  'A line shows when both its pins are on screen. Solid: members voted. Dashed: things moved, with an arrow.':
    'Линия видна, когда обе её метки на экране. Сплошная: участники проголосовали. Пунктир со стрелкой: вещи переместились.',
  'Which links': 'Какие связи',
  'Current only': 'Только текущие',
  'Links of {title}': 'Связи «{title}»',
  '1 direct link': '1 прямая связь',
  '{n} direct links': 'прямых связей: {n}',
  'tap a linked pin to see its links': 'нажмите на связанную метку, чтобы увидеть её связи',
  'Moved: commons, produce →': 'Перемещения: общее достояние, продукция →',
  'Their links': 'Их связи',
  'Only direct links': 'Только прямые связи',
  'Show the whole web': 'Показать всю сеть связей',
  'Moved →': 'Перемещения →',
  'Links could not load': 'Не удалось загрузить связи',
  'Search place': 'Найти место',
  '{n} places': { one: '{n} место', few: '{n} места', many: '{n} мест' },
  'this week': 'на этой неделе',
  'this month': 'в этом месяце',
  'in those dates': 'в эти даты',
  anywhere: 'нигде',
  'within {n} km': 'в радиусе {n} км',
  or: 'или',
  'Nothing on the map {where} {when}.': 'На карте {where} {when} ничего нет.',
  'Nothing on the map {where}.': 'На карте {where} ничего нет.',
  'Try {things}.': 'Попробуйте {things}.',
  'Sign in to support this project.': 'Войдите, чтобы поддержать этот проект.',
  "The map couldn't load": 'Не удалось загрузить карту',
  "Search a place or use your location to see what's near it.":
    'Найдите место или укажите своё местоположение, чтобы увидеть, что рядом.',
  '{n} near here': 'рядом: {n}',
  '{n} things here': { one: 'Здесь {n} место', few: 'Здесь {n} места', many: 'Здесь {n} мест' },
  Media: 'Медиа',
  Files: 'Файлы',
  Groups: 'Группы',
  Page: 'Страница',
  Info: 'Инфо',
  'Show {name} in the chat': 'Показать в чате: {name}',
  "You'll stop getting its messages. You started it, so the longest-standing member takes over managing it. Someone in the group can add you back.":
    'Вы перестанете получать сообщения. Группу начали вы, поэтому управлять ею станет самый давний участник. Любой из группы может добавить вас снова.',
  "You'll stop getting its messages. Someone in the group can add you back.":
    'Вы перестанете получать сообщения. Любой из группы может добавить вас снова.',
  'Not sent yet.': 'Ещё не отправлено.',
  Personal: 'Личные',
  Public: 'Публичные',
  "Your chats didn't load": 'Не удалось загрузить чаты',
  '{n} unread': 'непрочитанных: {n}',
  '{n} selected': 'выбрано: {n}',
  'Updating follow': 'Обновляем подписку',
  'Message {name}': 'Написать: {name}',
  "Open someone's profile to vouch for them.":
    'Откройте профиль человека, чтобы поручиться за него.',
  follower: 'подписчик',
  followers: 'подписчики',
  '{name} shares their activity with followers':
    '{name} показывает свою активность только подписчикам',
  'This person': 'Этот человек',
  'Only full members can vouch or mark bots. Three bot marks open a public review that anyone can vote in; marks alone never pause anyone.':
    'Поручаться и отмечать ботов могут только полноправные участники. Три отметки «бот» открывают публичную проверку, где голосовать может любой; сами по себе отметки никого не приостанавливают.',
  Vouchers: 'Поручители',
  'No vouches yet.': 'Поручительств пока нет.',
  'Bot marks': 'Отметки «бот»',
  'No bot marks yet.': 'Отметок «бот» пока нет.',
  'Could not update that stance.': 'Не удалось изменить позицию.',
  'Could not record that vote.': 'Не удалось учесть голос.',
  'Could not ask for a re-review.': 'Не удалось запросить повторную проверку.',
  'Sign: sent': 'Подписать: отправлено',
  'Sign: received': 'Подписать: получено',
  'Sign: it’s back': 'Подписать: вернулось',
  'Sign that you received it': 'Подпишите, что вы это получили',
  'Sign that it went out': 'Подпишите, что это отправлено',
  'Sign that it’s back': 'Подпишите, что это вернулось',
  'One by one': 'Поштучно',
  'By quantity': 'По количеству',
  'A payment came in': 'Пришёл платёж',
  'We paid a refund': 'Мы вернули деньги',
  'an asset': 'предмет',
  'Browse a group': 'Смотреть по группе',
};
