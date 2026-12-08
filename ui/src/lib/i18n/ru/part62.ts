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
  'Entries close after': 'Запись закрывается через',
  'Cut-off after': 'Крайний срок через',
  'Draw after': 'Розыгрыш через',
  days: 'дн.',
  'Counted from when the project moves into its activity: that is when it is made and shared. Up to {n} days.':
    'Отсчёт идёт с перехода проекта к деятельности: тогда всё и производится, и распределяется. Не больше {n} дн.',
  'Requests open when the project moves into its activity.':
    'Заявки открываются, когда проект переходит к деятельности.',
  'Opens when the activity starts': 'Откроется, когда начнётся деятельность',
  'Entries close {closes} after the activity starts; the draw is {draw} after.':
    'Запись закрывается через {closes} после начала деятельности; розыгрыш — через {draw}.',
  'Signal for a share up to {closes} after the activity starts.':
    'Откликнуться на долю можно в течение {closes} после начала деятельности.',
  'Requests open when the activity starts, filled in order.':
    'Заявки откроются с началом деятельности и будут выполняться по очереди.',
  'Take what you need, on trust, once the activity starts.':
    'Когда деятельность начнётся, берите что нужно, на доверии.',
  "Shares open when the project's activity starts.":
    'Доли открываются, когда начинается деятельность проекта.',
  '1 day': '1 день',
  '{n} minutes': '{n} мин.',
};
