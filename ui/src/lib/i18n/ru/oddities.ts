import type { Entry } from '../languages.ts';

/** The words of the fixes to what the platform map found odd (PR #631). */
export const oddities: Record<string, Entry> = {
  'A topic people follow and post in': 'Тема, на которую подписываются и в которой пишут',
  'Cancel this request?': 'Отменить этот запрос?',
  'Create the channel “{name}”': 'Создать канал «{name}»',
  'Create the community “{name}”': 'Создать сообщество «{name}»',
  'From the map’s centre. Set a starting place in Settings.':
    'От центра карты. Начальное место можно указать в настройках.',
  'From {area}, your starting place.': 'От вашего начального места: {area}.',
  'Frozen holding body': 'Держатель заморожен',
  'Hide chat': 'Скрыть чат',
  'Hide this chat?': 'Скрыть этот чат?',
  'Holding body': 'Держатель',
  'I have these, and I’ll follow the organizer’s safety instructions.':
    'У меня всё это есть, и я буду следовать указаниям организатора по безопасности.',
  'It goes from your profile at once. You can add a cover again any time.':
    'Она сразу исчезнет из профиля. Обложку можно добавить снова в любой момент.',
  'It leaves your list until someone writes in it again. Nothing is deleted, and everyone else keeps it.':
    'Он исчезнет из вашего списка, пока кто-нибудь снова не напишет. Ничего не удаляется, у остальных чат останется.',
  'Make organizer': 'Сделать организатором',
  'New channel': 'Новый канал',
  'New community': 'Новое сообщество',
  'New private event': 'Новое закрытое событие',
  'New thread': 'Новое обсуждение',
  'Open channels and communities': 'Открыть каналы и сообщества',
  'Organized by': 'Организует',
  Organizer: 'Организатор',
  Organizers: 'Организаторы',
  'Organizers can invite people and plan activities with you.':
    'Организаторы могут приглашать людей и планировать с вами мероприятия.',
  'People who belong together': 'Люди, которых что-то объединяет',
  'Remove as organizer': 'Убрать из организаторов',
  'Remove your cover?': 'Удалить обложку?',
  'Remove your photo?': 'Удалить ваше фото?',
  'Remove {name} from the group?': 'Удалить {name} из группы?',
  'Search, then pick a place from the list.': 'Найдите место и выберите его из списка.',
  'Show first': 'Показывать сначала',
  'Sign in to read the comments': 'Войдите, чтобы читать комментарии',
  'Starting place': 'Начальное место',
  'The members see that you no longer need it. To ask again, send a new request.':
    'Участники увидят, что вам это больше не нужно. Чтобы попросить снова, отправьте новый запрос.',
  'The town you live in, on your profile for everyone to see. The commons uses it to say who looks after things there.':
    'Город, где вы живёте; его видят все в вашем профиле. По нему в общем достоянии видно, кто там заботится о вещах.',
  'They stop getting its messages. Someone in the group can add them back.':
    'Сообщения группы больше не будут приходить этому человеку. Кто-нибудь из группы может добавить его снова.',
  'Where the Region feed and the map open. Only this device knows it.':
    'Где открываются лента «Регион» и карта. Это знает только это устройство.',
  'Your profile shows your first letter instead. You can add a photo again any time.':
    'В профиле будет первая буква вашего имени. Фото можно добавить снова в любой момент.',
  "{n} members who joined before this was proposed aren't counted. Challenge the count in the Take part tab.":
    {
      one: '{n} участник, присоединившийся до этого предложения, не учтён. Оспорить подсчёт можно на вкладке «Участие».',
      few: '{n} участника, присоединившиеся до этого предложения, не учтены. Оспорить подсчёт можно на вкладке «Участие».',
      many: '{n} участников, присоединившихся до этого предложения, не учтены. Оспорить подсчёт можно на вкладке «Участие».',
    },
};
