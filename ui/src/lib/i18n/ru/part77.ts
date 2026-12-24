/** Russian, part of the catalogue (ADR 0114; see ../ru.ts). Machine translation (ADR 0166). */
import type { Entry } from '../languages.ts';

export const part77: Record<string, Entry> = {
  'A project converts after its Proposal phase and before it closes.':
    'Преобразовать проект можно после фазы «Предложение» и до закрытия.',
  'A vote is already open — approve or reject it first.':
    'Голосование уже открыто — сначала одобрите или отклоните его.',
  'Add a reason before submitting this conversion.':
    'Укажите причину, прежде чем отправлять это преобразование.',
  'Add a reason before submitting this return request.':
    'Укажите причину, прежде чем отправлять этот запрос на возврат.',
  'An approved plan is required before advancing this project phase.':
    'Чтобы перейти к следующей фазе, проекту нужен одобренный план.',
  'It has already moved: it is in {} now.': 'Переход уже состоялся: сейчас фаза «{}».',
  "Organizer-controlled events can't return to Proposal.":
    'События под управлением организаторов не могут вернуться в фазу «Предложение».',
  'Planning opens once support is above 66% of all signals.':
    'Планирование откроется, когда поддержка превысит 66% всех сигналов.',
  'A rating is between 1 and 5.': 'Оценка: от 1 до 5.',
  'Join the project to rate its plans.': 'Вступите в проект, чтобы оценивать его планы.',
  'Only plans are rated.': 'Оценивать можно только планы.',
  'Plans can only be submitted during the matching lifecycle phase.':
    'Отправлять планы можно только в подходящей для них фазе.',
  "This plan hasn't reached your node yet.": 'Этот план ещё не дошёл до вашего узла.',
  'This project mode does not take this kind of plan.':
    'Проекты этого типа не принимают такие планы.',
  'Unknown plan criterion.': 'Неизвестный критерий плана.',
  'On #platform projects platform moderators merge; there is no capability to grant':
    'В проектах #platform сливают модераторы платформы, поэтому право слияния здесь не выдают',
  'Only members with merge capability can record merges':
    'Записывать слияния могут только участники с правом слияния',
  'Only platform moderators record merges on #platform projects':
    'Слияния в проектах #platform записывают только модераторы платформы',
  'Only project members can perform this action': 'Это действие доступно только участникам проекта',
  'Pull request must be approved before merge recording':
    'Прежде чем записать слияние, пул-реквест нужно одобрить',
  'Related pull request not found': 'Связанный пул-реквест не найден',
  'Software governance requires a software project': 'Это доступно только в программных проектах',
  'It can only follow a batch of this project.':
    'Это может идти только после партии этого проекта.',
  'Members are already voting on this arrival.': 'Участники уже голосуют об этом поступлении.',
  "Members check what's in stock.": 'Участники проверяют, что есть в наличии.',
  'Only a delivery to this project arrives.': 'Поступить может только доставка в этот проект.',
  'Pick one of the ways the distribution plan allows.':
    'Выберите один из способов, которые допускает план распределения.',
  "Pick one of the ways this project's plan allows.":
    'Выберите один из способов, которые допускает план этого проекта.',
  "Only the receiver disputes someone else's tick.":
    'Оспорить чужую отметку может только сам получатель.',
  'Only whoever took a role at this hand-out disputes it.':
    'Оспорить это могут только те, у кого была роль на этой раздаче.',
  'Only whoever took a role at this hand-out takes things back.':
    'Принимать вещи обратно могут только те, у кого была роль на этой раздаче.',
  'Only whoever took a role at this hand-out ticks people off.':
    'Отмечать людей могут только те, у кого была роль на этой раздаче.',
  'That tick is gone.': 'Этой отметки больше нет.',
  'Undo your own tick instead.': 'Лучше отмените свою отметку.',
  'A value is at most {LABEL_MAX} characters.': 'Ценность: не больше {LABEL_MAX} символов.',
  'Importance is between 1 and 10.': 'Важность: от 1 до 10.',
  'Join the project to add values.': 'Вступите в проект, чтобы добавлять ценности.',
  'Join the project to rate its values.': 'Вступите в проект, чтобы оценивать его ценности.',
  "Organizer-controlled events don't use proposal values.":
    'В событиях под управлением организаторов нет ценностей предложения.',
  'That value is already listed.': 'Эта ценность уже есть в списке.',
  "This value hasn't reached your node yet.": 'Эта ценность ещё не дошла до вашего узла.',
  'Values can only be added during the proposal phase.':
    'Добавлять ценности можно только в фазе «Предложение».',
  'Values can only be voted on during the proposal phase.':
    'Голосовать за ценности можно только в фазе «Предложение».',
  'Write the value first.': 'Сначала напишите ценность.',
  "A community review found this account is a bot, so it can't vote or propose.":
    'Проверка сообщества признала этот аккаунт ботом, поэтому он не может голосовать и предлагать.',
  'A proposal takes this once its plan has made it a project or a service.':
    'Это доступно предложению, когда план сделает его проектом или услугой.',
  'Add a reason before submitting this phase change.':
    'Укажите причину, прежде чем отправлять эту смену фазы.',
  "Help requests don't take proposals.": 'В запросах помощи нельзя вносить предложения.',
  'Join the project to vote.': 'Вступите в проект, чтобы голосовать.',
  'Only the creator or co-organizers can manage this organizer-controlled event.':
    'Управлять этим событием могут только создатель и соорганизаторы.',
  'Only the service creator can update personal service request settings':
    'Настройки запросов личной услуги может менять только её создатель',
  "Personal services don't take proposals.": 'В личных услугах нельзя вносить предложения.',
  'This project has no charter yet.': 'Описания этого проекта пока нет.',
  "Threads and posts don't take proposals.": 'В обсуждениях и постах нельзя вносить предложения.',
  "You've changed this vote as often as you can. Your last vote counts.":
    'Вы уже изменили этот голос максимальное число раз. Учитывается последний голос.',
  'At most {MAX_SPACES} spaces at a time.': 'Не больше {MAX_SPACES} пространств за раз.',
  'Only organizers can invite people to a private event.':
    'Приглашать людей на закрытое событие могут только организаторы.',
  "Organizer-controlled events don't use proposal signals.":
    'В событиях под управлением организаторов нет сигналов предложения.',
  "Cannot revoke the event creator's organizer authority.":
    'Нельзя отозвать права организатора у создателя события.',
  'Only organizers can {what} organizers.': 'Только организаторы могут {what} организаторов.',
  'Only private events have co-organizers.': 'Соорганизаторы бывают только у закрытых событий.',
  'The creator is already an organizer.': 'Создатель уже организатор.',
  "That isn't a project.": 'Это не проект.',
  'Which project? This space has no charter yet.':
    'Какой проект? У этого пространства пока нет описания.',
  'A recovery phrase is 32 bytes.': 'Фраза восстановления — это 32 байта.',
  'Log-in cancelled.': 'Вход отменён.',
  'The app is waiting for membrane proofs.': 'Приложение ждёт подтверждений членства.',
  'This device already has an account. Sign out first.':
    'На этом устройстве уже есть аккаунт. Сначала выйдите из него.',
  'Choose the port you forwarded (1-65535).': 'Укажите порт, который вы пробросили (1–65535).',
  'Only the desktop app can help the network this way.':
    'Помогать сети таким способом может только приложение для компьютера.',
  'The address must look like http://203.0.113.5:8787 or https://boot.example.org':
    'Адрес должен выглядеть так: http://203.0.113.5:8787 или https://boot.example.org',
  "Use the address other people reach, not this computer's own.":
    'Укажите адрес, по которому компьютер доступен другим, а не его локальный адрес.',
  "Stripe can't be reached: {e}": 'Не удалось связаться со Stripe: {e}',
  'Stripe refused the key ({}). It needs read access to Checkout Sessions.':
    'Stripe отклонил ключ ({}). Ему нужен доступ на чтение к Checkout Sessions.',
  "This build doesn't update itself.": 'Эта сборка не обновляется сама.',
  "Update the app from your phone's app store.":
    'Обновите приложение в магазине приложений телефона.',
  'Accepting requests': 'Принимает запросы',
  'Open spots': 'Есть места',
  'Social Production seed': 'Seed-узел Social Production',
  'A recovery seed is exactly 32 bytes.': 'Ключ восстановления — это ровно 32 байта.',
  'No account with this phrase on this site. Check the words, or use Restore.':
    'На этом сайте нет аккаунта с такой фразой. Проверьте слова или восстановите аккаунт.',
  'No account with this recovery phrase on this network.':
    'В этой сети нет аккаунта с такой фразой восстановления.',
  'Sign-in failed: {e}': 'Не удалось войти: {e}',
  'The sign-up check expired. Please try again.':
    'Проверка при регистрации устарела. Попробуйте ещё раз.',
  "This passkey isn't registered here. Sign in with your recovery phrase.":
    'Этот ключ доступа здесь не зарегистрирован. Войдите с фразой восстановления.',
  'This recovery phrase already has an account. Sign in instead.':
    'С этой фразой восстановления уже есть аккаунт. Войдите в него.',
  'Too many sign-in attempts from this network today.':
    'Сегодня из этой сети было слишком много попыток входа.',
  'Too many sign-ups from this network today.':
    'Сегодня из этой сети было слишком много регистраций.',
  'Please sign in again.': 'Войдите снова.',
  'Not an agent key.': 'Это не ключ участника.',
  'That code has expired or was already used. Ask for a new one.':
    'Код устарел или уже использован. Попросите новый.',
  'Too many tries from this network today.': 'Сегодня из этой сети было слишком много попыток.',
  "This account can't be restored: the network holds proof that it was used on two devices at once.":
    'Этот аккаунт нельзя восстановить: в сети есть доказательство, что им пользовались на двух устройствах одновременно.',
  "Your account's history is still on its way from the network. Try again in a minute.":
    'История вашего аккаунта ещё приходит из сети. Попробуйте через минуту.',
  'Passkey not accepted: {e}': 'Ключ доступа не принят: {e}',
  'Sign in to continue.': 'Войдите, чтобы продолжить.',
  "This project isn't on this node yet.": 'Этого проекта пока нет на этом узле.',
  'Too many reads from this address today. Sign in to keep going.':
    'Сегодня с этого адреса слишком много просмотров. Войдите, чтобы продолжить.',
  "The signature doesn't match this account.": 'Подпись не подходит к этому аккаунту.',
  'This account moved to the desktop app. {how}':
    'Этот аккаунт переехал в приложение для компьютера. {how}',
  "This computer's clock is too far off. Check the date and time.":
    'Часы этого компьютера сильно отстают или спешат. Проверьте дату и время.',
  'Too many requests from this network today.': 'Сегодня из этой сети слишком много запросов.',
  'Use it there, or choose “Use it here instead” if you no longer use it on that computer.':
    'Пользуйтесь им там или выберите «Использовать здесь», если на том компьютере он больше не нужен.',
  'Use it there, or log in with your recovery phrase to use it here instead.':
    'Пользуйтесь им там или войдите с фразой восстановления, чтобы пользоваться им здесь.',
  'Something new on Social Production': 'Что-то новое в Social Production',
  productive: 'производственный',
  'Still loading': 'Всё ещё загружается',
  'The server has just restarted. This can take about five minutes.':
    'Сервер только что перезапустился. Это может занять около пяти минут.',
  'A non-profit that legally holds things for the network. It never sells them, and it doesn’t decide how they’re used. The people who use this app organise that together, and anyone can join in.':
    'Некоммерческая организация, за которой вещи юридически закреплены для сети. Она никогда их не продаёт и не решает, как ими пользоваться. Это вместе организуют люди, которые пользуются приложением, и присоединиться может любой.',
  'None yet. An approved holding body opens one from its page. Anyone can join it and help look after the things.':
    'Пока нет. Одобренный держатель открывает такой проект на своей странице. Любой может присоединиться и помогать заботиться о вещах.',
  'The network is still loading. Try again in a few minutes.':
    'Сеть ещё загружается. Попробуйте через несколько минут.',
  Advanced: 'Дополнительно',
  'Meeting point in use': 'Сейчас используется точка встречи',
  Working: 'Работает',
  'Not answering': 'Не отвечает',
  'Use a different meeting point first': 'Сначала пробовать другую точку встречи',
  'Starts with https://. Leave it empty to use the built-in list.':
    'Начинается с https://. Оставьте пустым, чтобы использовать встроенный список.',
  'Only your own things. This computer asks others for the rest.':
    'Только ваши данные. Остальное этот компьютер спрашивает у других.',
  'Your own things, plus a share of what’s public. Private chats stay with the people in them.':
    'Ваши данные и часть публичных. Личные чаты остаются у их участников.',
  'Your own things and all of what’s public, so phones nearby can use this computer. Private chats stay with the people in them.':
    'Ваши данные и все публичные, чтобы телефоны рядом могли пользоваться этим компьютером. Личные чаты остаются у их участников.',
  'You have the newest version.': 'У вас последняя версия.',
  'How much this computer keeps': 'Сколько хранит этот компьютер',
  'On now': 'Включено',
  'Not working': 'Не работает',
  'Members said yes': 'Участники проголосовали «за»',
};
