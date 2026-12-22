/** Russian, part of the catalogue (ADR 0114; see ../ru.ts). Machine translation (ADR 0166). */
import type { Entry } from '../languages.ts';

export const part75: Record<string, Entry> = {
  Confirmation: 'Подтверждение',
  'by {name}': 'от {name}',
  'after {name}': 'после {name}',
  'Did a blocked pull request prompt this?':
    'Это понадобилось из-за заблокированного пул-реквеста?',
  'No, just move the repository': 'Нет, просто перенести репозиторий',
  'Blocked PR: {id}': 'Заблокированный PR: {id}',
  Person: 'Человек',
  'Type your name exactly as it shows on your profile.':
    'Введите своё имя точно так, как оно указано в профиле.',
  'Could not deactivate this account.': 'Не удалось деактивировать этот аккаунт.',
  Roboto: 'Roboto',
  "System follows your device's light or dark setting.":
    '«Системная» следует светлой или тёмной теме вашего устройства.',
  'From {name}': 'От {name}',
  'Device paired.': 'Устройство связано.',
  "Copy this device's key": 'Скопировать ключ этого устройства',
  'uhCAk…': 'uhCAk…',
  'Request sent. Confirm it on your main account.':
    'Запрос отправлен. Подтвердите его в основном аккаунте.',
  "Your profile and follows are public to everyone on the network. Approval decides whose follow counts; the hide switches decide what the app shows to whom. Everyone on the network can still reach it; the app just doesn't show it.":
    'Ваш профиль и подписки видны всем в сети. Одобрение решает, чья подписка учитывается, а переключатели скрытия — что и кому показывает приложение. Любой в сети всё равно может получить эти данные; приложение просто их не показывает.',
  'Get the categories above on this device, even when the app is closed.':
    'Получайте уведомления по категориям выше на этом устройстве, даже когда приложение закрыто.',
  'This browser can’t get notifications. On an iPhone or iPad, add Social Production to your Home Screen and open it from there.':
    'Этот браузер не может получать уведомления. На iPhone или iPad добавьте Social Production на экран «Домой» и откройте оттуда.',
  'No default location yet.': 'Места по умолчанию пока нет.',
  "This device's": 'Как на устройстве',
  'Save image': 'Сохранить изображение',
  'Open profile': 'Открыть профиль',
  'My activity': 'Моя активность',
  'Could not load channels and communities.': 'Не удалось загрузить каналы и сообщества.',
  'channels or communities': 'каналы или сообщества',
  'Search {things}': 'Поиск: {things}',
  'No {things} yet.': 'Пока нет: {things}.',
  'Joined {name}': 'Вы уже участник: {name}',
  'Start "{name}" yourself': 'Создать «{name}» самостоятельно',
  'No account with this recovery phrase on this network. Check the words.':
    'В этой сети нет аккаунта с такой фразой восстановления. Проверьте слова.',
  'Please sign in again first.': 'Сначала войдите снова.',
  'No node configured (VITE_SP_GATEWAYS).': 'Не настроен ни один узел (VITE_SP_GATEWAYS).',
  'This account has no project cell.': 'У этого аккаунта нет ячейки проекта.',
  'this device': 'это устройство',
  'Not signed in.': 'Вы не вошли в аккаунт.',
  'Not running in the app.': 'Это работает только в приложении.',
  'The app did not open the account.': 'Приложение не открыло аккаунт.',
  'The site is updating. Please try again in a minute.':
    'Сайт обновляется. Попробуйте ещё раз через минуту.',
  'IndexedDB unavailable': 'IndexedDB недоступна',
  'IndexedDB request failed': 'Ошибка запроса к IndexedDB',
  'No passkey was created.': 'Ключ доступа не создан.',
  'No passkey was chosen.': 'Ключ доступа не выбран.',
  'That recovery phrase is not valid.': 'Эта фраза восстановления неверна.',
  'The address must start with https://': 'Адрес должен начинаться с https://',
  'No inbox cell.': 'Нет ячейки входящих.',
  'Map tiles could not be loaded from the internet (Carto basemaps). Local auth and feeds can still work — check DNS, firewall, VPN, or ad-blockers if the rest of the app is fine.':
    'Не удалось загрузить карту из интернета (подложки Carto). Вход и ленты могут работать и дальше — если с остальным приложением всё в порядке, проверьте DNS, брандмауэр, VPN или блокировщик рекламы.',
  'Map tiles could not be loaded.': 'Не удалось загрузить карту.',
  '{n}/{total} committed': 'Записались: {n}/{total}',
  'Join this project first.': 'Сначала вступите в этот проект.',
  'No one is called {name}.': 'Нет никого с именем {name}.',
  'This file is still on its way. Try again in a moment.':
    'Этот файл ещё в пути. Попробуйте чуть позже.',
  'Near you': 'Рядом с вами',
  'In your channels': 'В ваших каналах',
  'In {name}': 'В «{name}»',
  'The passkey step was cancelled or timed out.':
    'Вход по ключу доступа отменён или истекло время.',
  'This account was deactivated, so it can no longer sign in.':
    'Этот аккаунт деактивирован, войти в него больше нельзя.',
  'Another project': 'Другой проект',
  "The other project's side of this link hasn't arrived yet.":
    'Данные о связи со стороны другого проекта ещё не пришли.',
  'Could not search places right now.': 'Сейчас не удалось выполнить поиск мест.',
  'Too many searches. Wait a moment and try again.':
    'Слишком много поисков. Подождите немного и попробуйте ещё раз.',
  'Too many IP location requests. Wait a moment and try again.':
    'Слишком много запросов местоположения по IP. Подождите немного и попробуйте ещё раз.',
  'IP location is unavailable on localhost. Use search or device location, or try again from a network address.':
    'Определение по IP недоступно на localhost. Используйте поиск или местоположение устройства либо попробуйте с сетевого адреса.',
  'IP location is unavailable right now.': 'Определение местоположения по IP сейчас недоступно.',
  'New members can start 10 projects per 7 days; full members have no limit.':
    'Новые участники могут начать 10 проектов за 7 дней; у полноправных участников нет ограничений.',
  "That project isn't listed (yet). Try again in a moment.":
    'Этого проекта (пока) нет в списке. Попробуйте чуть позже.',
  'That project has no charter yet.': 'Описания этого проекта пока нет.',
  'That handle is already used by a channel or community':
    'Это имя уже занято каналом или сообществом',
  'Say how much, and how it’s shared.': 'Укажите, сколько и как это распределяется.',
  'Files must be 10MB or smaller': 'Файлы должны быть не больше 10 МБ',
  'Photos must be 1MB or smaller': 'Фото должны быть не больше 1 МБ',
  'The file is empty': 'Файл пустой',
  'Use a JPEG, PNG, or WebP photo': 'Используйте фото в формате JPEG, PNG или WebP',
  'Videos are not supported yet': 'Видео пока не поддерживаются',
  'You can attach up to {ATTACHMENTS_MAX} files': 'Можно прикрепить файлов: до {ATTACHMENTS_MAX}',
  'A call lasts at most a day': 'Звонок длится не больше суток',
  'A call needs a short id': 'Звонку нужен короткий идентификатор',
  'Only a completed call has a length': 'Длительность есть только у состоявшегося звонка',
  'Unknown call outcome': 'Неизвестный результат звонка',
  "Username can't start or end with a space":
    'Имя пользователя не может начинаться или заканчиваться пробелом',
  'Username cannot contain spaces': 'В имени пользователя не может быть пробелов',
  'Username must be {HANDLE_MIN}–{HANDLE_MAX} characters':
    'Имя пользователя: от {HANDLE_MIN} до {HANDLE_MAX} символов',
  'Username must be {USERNAME_MIN}–{USERNAME_MAX} characters':
    'Имя пользователя: от {USERNAME_MIN} до {USERNAME_MAX} символов',
  'Propose severing this link.': 'Предложить разорвать эту связь.',
  'Does the plan clearly explain what will happen and why?':
    'Ясно ли план объясняет, что произойдёт и зачем?',
  'Does this plan seem realistically achievable?': 'Выглядит ли этот план реально выполнимым?',
  'Is the access and request approach appropriate?': 'Подходит ли порядок доступа и запросов?',
  'Is the location appropriate and accessible?': 'Место подходит и доступно?',
  'Is the proposed production approach appropriate?':
    'Подходит ли предложенный способ производства?',
  'Is the repository/setup clear enough?': 'Достаточно ли понятны репозиторий и настройка?',
  'Is the timing and schedule realistic?': 'Реальны ли сроки и расписание?',
  "Maintain and upgrade the network's software: review pull requests, merge them and publish updates.":
    'Поддерживать и обновлять программы сети: рассматривать пул-реквесты, сливать их и выпускать обновления.',
  'Network software': 'Программы сети',
  'A reason is at most {REASON_MAX} characters': 'Причина: не больше {REASON_MAX} символов',
  'A request names its service': 'В запросе нужно указать услугу',
  'A request needs a title of at most {TITLE_MAX} characters':
    'Запросу нужно название: не больше {TITLE_MAX} символов',
  'A request needs details of at most {BODY_MAX} characters':
    'Запросу нужно описание: не больше {BODY_MAX} символов',
  'Only a decline has a reason': 'Причину указывают только при отклонении',
  'The finish time must be after the start time':
    'Время окончания должно быть позже времени начала',
  'Unknown request status': 'Неизвестный статус запроса',
  'A reason is required for governed request settings changes':
    'Чтобы изменить настройки запросов голосованием, укажите причину',
  'Only service projects support service requests': 'Запросы услуг принимают только проекты-услуги',
  'Unknown request mode': 'Неизвестный режим запросов',
  'A merge ID': 'ID слияния',
  'A merge link': 'Ссылка на слияние',
  "A pull request's ID": 'ID пул-реквеста',
  "A pull request's link": 'Ссылка на пул-реквест',
  "A pull request's summary": 'Краткое описание пул-реквеста',
  "A pull request's title": 'Название пул-реквеста',
  'The replacement repository': 'Новый репозиторий',
  'Vote needed': 'Нужно голосование',
  'Calls are only in direct chats.': 'Звонить можно только в личных чатах.',
  'That is not part of a file.': 'Это не часть файла.',
  'A chat has at most {MEMBERS_MAX} people.':
    'Участников в чате может быть не больше {MEMBERS_MAX}.',
  'A direct chat is between two people.': 'Личный чат — только для двух человек.',
  'A group needs at least one manager.': 'Группе нужен хотя бы один управляющий.',
  'Creator cannot remove self': 'Создатель не может удалить себя',
  'Only group chats can be left. Delete a direct chat instead.':
    'Выйти можно только из группового чата. Личный чат можно удалить.',
  'Only people in the group can manage it.': 'Управлять группой могут только её участники.',
  'Only the person who started this chat can invite people.':
    'Приглашать людей может только тот, кто начал этот чат.',
  'That photo is too large. Try a smaller one.': 'Фото слишком большое. Попробуйте поменьше.',
  'Invitations go through the inbox cell.': 'Приглашения отправляются через ячейку входящих.',
  "That chat's name is too long to send.": 'Название чата слишком длинное для отправки.',
  "That isn't a chat or a private event.": 'Это не чат и не закрытое событие.',
  'Message body is required': 'Введите текст сообщения',
};
