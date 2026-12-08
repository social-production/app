/** Distribution rules (ADR 0141). */
export const part62: Record<string, string> = {
  'How is it shared?': 'Как это распределяется?',
  'Members vote on the plan, rule included. It shows on Take part, with the queue or the draw.':
    'Участники голосуют за план вместе с правилом. Оно видно во вкладке «Участие» вместе с очередью или розыгрышем.',
  'First come, first served': 'В порядке очереди',
  'Requests are filled in order until it runs out.':
    'Запросы выполняются по порядку, пока не закончится.',
  Lottery: 'Лотерея',
  'People enter during a window, then a random draw, anyone can check, picks who gets one.':
    'Люди записываются в течение срока, затем случайный розыгрыш, который может проверить каждый, определяет, кто получит.',
  'Equal shares': 'Равные доли',
  'Everyone who signals before a cut-off gets an equal share of what is made.':
    'Каждый, кто откликнется до крайнего срока, получит равную долю сделанного.',
  'Open commons': 'Открытое общее',
  'Take what you need, on trust: a library, a pantry, a seed library. Borrowed things come back.':
    'Берите, что нужно, на доверии: библиотека, кладовая, библиотека семян. Взятое возвращается.',
  'Distribution rule': 'Правило распределения',
  'No rule': 'Без правила',
  'Simply published, or said in the description.': 'Просто опубликовано или описано в тексте.',
  'What’s shared': 'Что распределяется',
  'Veggie boxes': 'Ящики с овощами',
  'How many in all (optional)': 'Сколько всего (необязательно)',
  'How many': 'Сколько',
  'Entries close': 'Запись до',
  'Cut-off': 'Крайний срок',
  Draw: 'Розыгрыш',
  'Rotation breaks ties': 'Очерёдность при равенстве',
  'Whoever missed out last time goes first next time.':
    'Кто не получил в прошлый раз, идёт первым в следующий.',
  'Still to talk about: by need, and standing orders. Nothing is priced or weighted by hours worked.':
    'Ещё обсуждаем: по потребности и постоянные заказы. Ничего не оценивается в деньгах или часах работы.',
  'How it’s shared': 'Как распределяется',
  'about {n} each': 'примерно по {n}',
  '{n} days': '{n} дн.',
  '{n} hours': '{n} ч.',
  'under an hour': 'меньше часа',
  'Drawn {when}': 'Разыграно {when}',
  'Entries close {closes} · draw {draw}': 'Запись до {closes} · розыгрыш {draw}',
  'Signal by {when}': 'Откликнуться до {when}',
  'Filled in the order people asked': 'Выдаётся в порядке запросов',
  'Take what you need, on trust': 'Берите, что нужно, на доверии',
  'No queue and no draw. Borrow, bring it back when you’re done, and say if something breaks.':
    'Ни очереди, ни розыгрыша. Берите, возвращайте, когда закончите, и сообщайте о поломках.',
  'in all': 'всего',
  entered: 'записались',
  asked: 'попросили',
  left: 'осталось',
  each: 'каждому',
  'You’re number {n}: there’s one for you.': 'Вы {n}-й: для вас есть.',
  'You got one.': 'Вам досталось.',
  'You’re number {n} in the queue.': 'Вы {n}-й в очереди.',
  'Not this time. You’re at the front of the rotation for the next one.':
    'Не в этот раз. В следующий раз вы первый в очереди.',
  'Missed out last time? You go first (rotation).':
    'Не получили в прошлый раз? Вы идёте первым (очерёдность).',
  'Enter the draw': 'Участвовать в розыгрыше',
  'Signal for a share': 'Откликнуться на долю',
  'Ask for one': 'Попросить',
  'The draw is seeded from every entry, so any member’s app works it out the same way and nobody can pick the winners.':
    'Розыгрыш строится на всех записях, поэтому приложение любого участника получает тот же результат и никто не может выбрать победителей.',
  'missed out last time · first': 'не получил в прошлый раз · первым',
  'gets one': 'получает',
  waiting: 'ждёт',
  'and {n} more': 'и ещё {n}',
  'Sealed to {n} purchasers.': 'Зашифровано для покупателей: {n}.',
  'Payment key': 'Платёжный ключ',
  'A read-only key is sealed to you, so this app can confirm Stripe payments.':
    'Для вас зашифрован ключ только для чтения, поэтому приложение может подтверждать платежи Stripe.',
  'Paste a restricted key from the body’s Stripe account with one permission, Checkout Sessions: Read. It is sealed to each purchaser; nobody else can read it. Opening a project’s Assets tab on this app then records the paid Stripe donations to its funds.':
    'Вставьте ограниченный ключ из аккаунта Stripe организации с одним разрешением: Checkout Sessions — чтение. Он шифруется для каждого покупателя; никто другой его не прочтёт. Тогда при открытии вкладки «Активы» проекта в этом приложении оплаченные пожертвования Stripe в его сборы записываются сами.',
  'Restricted key': 'Ограниченный ключ',
  'Replace the key': 'Заменить ключ',
  'Seal the key': 'Зашифровать ключ',
  'Getting it there': 'Как доставить',
  'We collect': 'Заберём сами',
  Delivery: 'Доставка',
  'Fund it': 'Собрать на доставку',
  'Delivery of {what}': 'Доставка: {what}',
  'Once it passes, ask a delivery service from its Services page.':
    'Когда запрос примут, попросите службу доставки на её странице в разделе «Службы».',
  'Next you start a fund for the delivery, so people can chip in.':
    'Дальше вы откроете сбор на доставку, чтобы люди могли скинуться.',
  Insurance: 'Страховка',
  Change: 'Изменить',
  'None recorded': 'Не указана',
  'e.g. Public liability and tools, paid by a fund, renews March':
    'например: гражданская ответственность и инструменты, оплачивается из сбора, продление в марте',
  'This chat needs an invitation. Ask someone in it to invite you.':
    'Для этого чата нужно приглашение. Попросите кого-нибудь из участников пригласить вас.',
  'Members vote on the plan, rule included. People join a list on Take part; each hand-out activity serves it by this rule.':
    'Участники голосуют за план вместе с правилом. Люди записываются в список во вкладке «Участие»; каждая раздача обслуживает его по этому правилу.',
  'Each hand-out serves the list in the order people joined it.':
    'Каждая раздача обслуживает список в порядке записи.',
  'When a hand-out starts, a random draw anyone can check picks who on the list gets one. Later arrivals get any left over.':
    'Когда раздача начинается, случайный розыгрыш, который может проверить каждый, выбирает, кто из списка получит. Пришедшим позже — что останется.',
  'Everyone on the list when a hand-out starts gets an equal share of it. Later arrivals get any left over.':
    'Каждый, кто в списке к началу раздачи, получает равную долю. Пришедшим позже — что останется.',
  'Take what you need, on trust: a library, a pantry, a seed library. No list.':
    'Берите, что нужно, на доверии: библиотека, кладовая, библиотека семян. Без списка.',
  'How many each hand-out': 'Сколько на каждой раздаче',
  'How many each hand-out (optional)': 'Сколько на каждой раздаче (необязательно)',
  'People join a list on Take part whenever they like. Each hand-out activity, planned on a stage of this plan, serves the list by this rule. Whoever takes a role at the hand-out, or the receiver, ticks people off, which takes them off the list.':
    'Люди записываются в список во вкладке «Участие», когда захотят. Каждая раздача, запланированная на этапе этого плана, обслуживает список по этому правилу. Отмечают получивших те, кто взял роль на раздаче, или сам получатель, и тогда человек выходит из списка.',
  'Whoever missed out at the last hand-out is drawn first.':
    'Кто не получил на прошлой раздаче, участвует в розыгрыше первым.',
  '{n} each hand-out': 'по {n} на раздачу',
  'Next hand-out: {title}, {when}': 'Следующая раздача: {title}, {when}',
  'Hand-out under way: {title}': 'Идёт раздача: {title}',
  'Last hand-out: {title}, {when}': 'Прошлая раздача: {title}, {when}',
  'No hand-out planned yet': 'Раздача пока не запланирована',
  'No list and no draw. Borrow, bring it back when you’re done, and say if something breaks.':
    'Ни списка, ни розыгрыша. Берите, возвращайте, когда закончите, и сообщайте о поломках.',
  'on the list': 'в списке',
  'each hand-out': 'на раздачу',
  'You received one. Join the list again for the next.':
    'Вы получили. Запишитесь снова, чтобы получить в следующий раз.',
  'There’s one for you at this hand-out.': 'На этой раздаче есть для вас.',
  'Not this time. You stay on the list for the next hand-out.':
    'Не в этот раз. Вы остаётесь в списке до следующей раздачи.',
  'You’re number {n} on the list.': 'Вы {n}-й в списке.',
  'The draw is when the hand-out starts. Everyone on the list by then is in it.':
    'Розыгрыш — в начале раздачи. Участвуют все, кто к тому времени в списке.',
  'Leave the list': 'Выйти из списка',
  'I’d like one': 'Хочу получить',
  'You stay on the list until you receive one. The draw is seeded from every entry, so any member’s app works it out the same way and nobody can pick the winners.':
    'Вы остаётесь в списке, пока не получите. Розыгрыш строится на всех записях, поэтому приложение любого участника получит тот же результат, и никто не может выбрать победителей.',
  'You stay on the list until you receive one at a hand-out.':
    'Вы остаётесь в списке, пока не получите на раздаче.',
  'Leave the list?': 'Выйти из списка?',
  'You’ll lose your place. You can join again later, at the back of the list.':
    'Вы потеряете своё место. Позже можно записаться снова, в конец списка.',
  received: 'получил(а)',
  Undo: 'Отменить',
  Dispute: 'Оспорить',
  'How much did you take?': 'Сколько вы взяли?',
  'How much did {name} take?': 'Сколько взял(а) {name}?',
  'I received one': 'Я получил(а)',
  'No hand-out planned yet. Plan one on a stage of the distribution plan.':
    'Раздача пока не запланирована. Запланируйте её на этапе плана распределения.',
  'Say it didn’t happen?': 'Сказать, что этого не было?',
  'That tick is disputed, so you stay on the list.':
    'Эта отметка оспорена, поэтому вы остаётесь в списке.',
  'Up to {n} left for them.': 'Для них осталось до {n}.',
  'Withdraw dispute': 'Отозвать спор',
  'You joined after the start. Nothing spare yet.':
    'Вы записались после начала. Пока ничего не осталось.',
  'You joined after the start: you get some if any is left.':
    'Вы записались после начала: получите, если что-то останется.',
  'You joined after the start: {n} up for grabs.': 'Вы записались после начала: свободно {n}.',
  'You took a role at this hand-out: tick people off as they receive one.':
    'У вас роль на этой раздаче: отмечайте людей, когда они получают.',
  'You took {n}. Join the list again for the next hand-out.':
    'Вы взяли {n}. Запишитесь снова на следующую раздачу.',
  'You were ticked off as having received one. If you didn’t, this keeps you on the list.':
    'Вас отметили как получившего. Если вы не получили, вы останетесь в списке.',
  'about {n}': 'примерно {n}',
  'arrived later · if any left': 'пришёл позже · если останется',
  disputed: 'оспорено',
  'took {n}': 'взял(а) {n}',
  '{name} ticked themselves off. If they didn’t take one, this keeps them on the list.':
    '{name} отметил(а) себя сам(а). Если он(а) ничего не взял(а), он(а) останется в списке.',
};
