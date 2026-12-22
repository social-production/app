/** Russian, part of the catalogue (ADR 0114; see ../ru.ts). Machine translation (ADR 0166). */
import type { Entry } from '../languages.ts';

export const part76: Record<string, Entry> = {
  "The message you are replying to isn't here yet. Try again in a moment.":
    'Сообщение, на которое вы отвечаете, ещё не пришло. Попробуйте чуть позже.',
  'You can only delete your own message.': 'Удалить можно только своё сообщение.',
  'You can only edit your own message.': 'Изменить можно только своё сообщение.',
  'Conversation is not a group': 'Этот разговор — не группа',
  'Only a manager of this group can do that.': 'Это может сделать только управляющий группы.',
  'Only the group creator can pin messages': 'Закреплять сообщения может только создатель группы',
  'This is the inbox, not a chat.': 'Это входящие, а не чат.',
  "You're not in this chat anymore.": 'Вас больше нет в этом чате.',
  "Your invitation to this chat hasn't arrived yet. Try again in a moment.":
    'Ваше приглашение в этот чат ещё не пришло. Попробуйте чуть позже.',
  "Your manager role hasn't arrived yet. Try again in a moment.":
    'Ваша роль управляющего ещё не пришла. Попробуйте чуть позже.',
  'You can pin at most {PINS_MAX} messages': 'Закрепить можно сообщений: не больше {PINS_MAX}',
  'Not eligible to vote on this report': 'Вы не можете голосовать по этой жалобе',
  'This is already being reviewed. Vote on that report instead.':
    'Это уже рассматривают. Проголосуйте по той жалобе.',
  "This message isn't here yet. Try again in a moment.":
    'Это сообщение ещё не пришло. Попробуйте чуть позже.',
  'This report is already resolved.': 'По этой жалобе уже принято решение.',
  "This report isn't here yet. Try again in a moment.":
    'Эта жалоба ещё не пришла. Попробуйте чуть позже.',
  'Too many messages at once.': 'Слишком много сообщений сразу.',
  "You can't report yourself": 'Нельзя пожаловаться на себя',
  'Only a pending request can be cancelled': 'Отменить можно только ожидающий запрос',
  'Only request reviewers can update service requests':
    'Менять запросы услуг могут только те, кто их рассматривает',
  'Only the requester can cancel this request':
    'Отменить этот запрос может только тот, кто его отправил',
  'Service request not found': 'Запрос услуги не найден',
  'This request has already been settled.': 'По этому запросу уже принято решение.',
  'A timed request has a start and a finish': 'У запроса со временем есть начало и окончание',
  "Only the body's purchasers hold its payment key.":
    'Платёжный ключ держателя есть только у его закупщиков.',
  'Paste a restricted key from Stripe: it starts with rk_live_ or rk_test_.':
    'Вставьте ограниченный ключ из Stripe: он начинается с rk_live_ или rk_test_.',
  "Only the body's purchasers open its project.":
    'Открыть проект держателя могут только его закупщики.',
  "That holding body isn't listed (yet).": 'Этого держателя (пока) нет в списке.',
  "The body's project opens once the network approves it.":
    'Проект держателя откроется, когда сеть его одобрит.',
  "This body's project is already open.": 'Проект этого держателя уже открыт.',
  'Board candidate/member not found': 'Кандидат или модератор не найден',
  'Volunteering as a moderator': 'Выдвижение в модераторы',
  'Voting on moderators': 'Голосование за модераторов',
  "You can't vote on yourself.": 'Нельзя голосовать за себя.',
  'A community review found this account is a bot, so it is read-only.':
    'Проверка сообщества признала этот аккаунт ботом, поэтому он доступен только для чтения.',
  'A re-review opens 30 days after the review':
    'Повторную проверку можно начать через 30 дней после проверки',
  "A review cleared this account, so you can't mark it again for 30 days.":
    'Проверка сняла подозрения с этого аккаунта, поэтому снова отметить его можно только через 30 дней.',
  'A review is already open': 'Проверка уже идёт',
  'No open review': 'Открытой проверки нет',
  'The one re-review has been used': 'Единственная повторная проверка уже использована',
  "This account isn't paused": 'Этот аккаунт не приостановлен',
  "You can't mark yourself.": 'Нельзя отметить себя.',
  "You can't vote on your own review": 'Нельзя голосовать в проверке своего аккаунта',
  'You can only pair your own device.': 'Связать можно только своё устройство.',
  'You cannot follow yourself': 'Нельзя подписаться на себя',
  'Only its author can delete it.': 'Удалить это может только автор.',
  'Only posts and threads can be deleted.': 'Удалять можно только посты и обсуждения.',
  "That isn't listed.": 'Этого нет в списке.',
  "That project isn't listed.": 'Этого проекта нет в списке.',
  'There is no privacy switch called {}.': 'Переключателя приватности «{}» не существует.',
  'Founding seat': 'Место основателя',
  'Not yet: {e}. Or ask {VOUCHES_FOR_FULL} full members to vouch.':
    'Пока нет: {e}. Или попросите полноправных участников поручиться за вас (нужно: {VOUCHES_FOR_FULL}).',
  "Someone you vouched for was found to be a bot, so you can't vouch for 30 days.":
    'Человека, за которого вы поручились, признали ботом, поэтому 30 дней вы не можете ни за кого поручаться.',
  'You already have full standing.': 'У вас уже есть полноправный статус.',
  "You can't vouch for yourself.": 'Нельзя поручиться за себя.',
  'The answer is too long.': 'Ответ слишком длинный.',
  'The query is too long.': 'Запрос слишком длинный.',
  'Unknown index route.': 'Неизвестный маршрут индекса.',
  'A notice needs a short kind and category.': 'Уведомлению нужны короткие вид и категория.',
  'A notice needs a title, and its text must be short.':
    'Уведомлению нужен заголовок, а его текст должен быть коротким.',
  "A notice's link must be a path in the app.":
    'Ссылка в уведомлении должна вести на страницу приложения.',
  'Availability rule not found': 'Правило доступности не найдено',
  'Booked through a service request.': 'Записано через запрос услуги.',
  'Join the project to take part in activities.':
    'Вступите в проект, чтобы участвовать в мероприятиях.',
  'Only collective services plan requests into activities.':
    'Превращать запросы в мероприятия могут только коллективные услуги.',
  'Only personal-service projects support availability rules':
    'Правила доступности есть только у проектов личных услуг',
  'Only the service creator can edit availability':
    'Менять доступное время может только создатель услуги',
  'Someone else plans your request.': 'Ваш запрос планирует кто-то другой.',
  "This project isn't set up.": 'Этот проект не настроен.',
  'Activity has not ended yet': 'Мероприятие ещё не закончилось',
  'Only assigned participants can set participant completion':
    'Отметить своё выполнение могут только назначенные участники',
  "This activity hasn't reached your node yet.": 'Это мероприятие ещё не дошло до вашего узла.',
  'Only participants or the requester can rate activities':
    'Оценивать мероприятия могут только участники или тот, кто просил',
  'Activities can only be created during the activity phase':
    'Мероприятия можно создавать только в фазе «Деятельность»',
  'An activity has to start in the future.': 'Мероприятие должно начинаться в будущем.',
  'No such role.': 'Такой роли нет.',
  'Only project members can suggest a role': 'Предлагать роль могут только участники проекта',
  'Only the creator or chosen organizers can create activities for this event':
    'Создавать мероприятия для этого события могут только создатель и выбранные организаторы',
  "Only the person asking adds a help request's activity.":
    'Добавить мероприятие к запросу помощи может только тот, кто просит.',
  'Only the person offering this service adds its activities.':
    'Добавлять мероприятия этой услуги может только тот, кто её предлагает.',
  'Only the suggested user can decline': 'Отказаться может только тот, кого предложили',
  'Role is already full': 'Роль уже заполнена',
  'Role not found': 'Роль не найдена',
  'Roles are locked once an activity has ended.': 'После окончания мероприятия роли менять нельзя.',
  'Suggest someone else for this role': 'Предложите на эту роль кого-то другого',
  "This suggestion hasn't reached your node yet.":
    'Это предложение роли ещё не дошло до вашего узла.',
  "Threads and posts don't have activities.": 'У обсуждений и постов нет мероприятий.',
  'You already have a role in this activity.': 'У вас уже есть роль в этом мероприятии.',
  "That asset isn't recorded.": 'Этого предмета нет в учёте.',
  "That holding body isn't approved, so it can't hold new assets or funds.":
    'Этот держатель не одобрен, поэтому не может принимать новые предметы и фонды.',
  'Record assets in the project that manages them.':
    'Записывайте предметы в проекте, который ими управляет.',
  'Start a fund from the project raising it.':
    'Открывайте фонд в проекте, который собирает деньги.',
  'That payment is already recorded.': 'Этот платёж уже записан.',
  'That message was deleted.': 'Это сообщение удалено.',
  'Too many comments at once.': 'Слишком много комментариев сразу.',
  'A title is 1–200 characters.': 'Название: от 1 до 200 символов.',
  'Add up to {PHOTOS_MAX} photos.': 'Можно добавить фото: до {PHOTOS_MAX}.',
  'Only its author can change this.': 'Изменить это может только автор.',
  'This already has its photos.': 'Фото здесь уже есть.',
  'Only full members vote on reports.': 'По жалобам голосуют только полноправные участники.',
  'No space chosen for this call.': 'Для этого действия не выбрано пространство.',
  "This comment isn't here yet. Try again in a moment.":
    'Этот комментарий ещё не пришёл. Попробуйте чуть позже.',
  'Join the project to propose changes.': 'Вступите в проект, чтобы предлагать изменения.',
  'Every member from when this was proposed is already counted.':
    'Все, кто был участником на момент предложения, уже учтены.',
  'Join the project to challenge a decision.': 'Вступите в проект, чтобы оспорить решение.',
  'The time to challenge this decision has passed.':
    'Время, когда это решение можно было оспорить, прошло.',
  "This proposal hasn't reached your node yet.": 'Это предложение ещё не дошло до вашего узла.',
  'Its list opens once members confirm it.': 'Список откроется, когда участники это подтвердят.',
  'This one has no list: take what you need.': 'Здесь нет списка: берите, что нужно.',
  "You're already on the list.": 'Вы уже в списке.',
  "Nothing's left at this hand-out.": 'На этой раздаче ничего не осталось.',
  'Only {l} left for them.': 'Для них осталось только {l}.',
  'People are ticked off while the hand-out is under way.':
    'Получивших отмечают, пока идёт раздача.',
  "They said they didn't get one. Talk it through; they can tick themselves.":
    'Человек сообщил, что ничего не получил. Обсудите это; отметить себя он может сам.',
  "They're already ticked off at this hand-out.": 'Этот человек уже отмечен на этой раздаче.',
  "They're not on the list.": 'Этого человека нет в списке.',
  "This isn't in stock.": 'Этого нет в наличии.',
  'Cannot link a record to itself.': 'Нельзя связать запись саму с собой.',
  'Keep the link label to 120 characters.': 'Подпись связи: не больше 120 символов.',
  'Link not found.': 'Связь не найдена.',
  'Only project members can perform this action.':
    'Это действие доступно только участникам проекта.',
  'Only the creator or co-organizers can link this event.':
    'Связывать это событие могут только создатель и соорганизаторы.',
  'Say why these should be linked.': 'Объясните, почему их стоит связать.',
  'A project can only move to its next phase.': 'Проект может перейти только в следующую фазу.',
  'A project can only return to an earlier planning phase.':
    'Проект может вернуться только в более раннюю фазу планирования.',
};
