import type { Entry } from '../languages.ts';

/** The words of what the owner agreed to on 26 Dec 2026 (#636): borrowing, requests, follows. */
export const agreed: Record<string, Entry> = {
  'Ask to borrow': '申请借用',
  'Ask to borrow {n} items': '申请借用 {n} 件物品',
  'Both sides said yes': '双方都同意了',
  'Both sides vote on it': '双方都投票',
  'Look for what the network already has first. What you ask to borrow is voted on in Take part.':
    '先看看网络里已经有什么。你申请借用的东西在“参与”中投票。',
  'Nothing here can be borrowed yet.': '这里还没有可以借用的东西。',
  "Only the person asking adds a request's activity.": '只有提出请求的人可以为它添加活动安排。',
  "Requests don't take proposals.": '请求不接受提案。',
  'Someone else has asked for this for overlapping dates. Both go to a vote; the first to pass gets it.':
    '有人也申请了重叠日期的借用。两者都会投票，先通过的获得。',
  'When you ask to borrow again, the others see this as a flag; nothing is blocked.':
    '你下次申请借用时，其他人会看到这个标记；不会阻止任何事。',
  'You borrow it in your name and answer for it until it’s back. The lending group sees only “A private event”.':
    '你以自己的名义借用，归还之前由你负责。借出方只会看到“私密活动”。',
  'You can answer in Notifications or on your profile.': '你可以在“通知”或你的个人主页上回应。',
  '{n} people want to follow you.': { other: '{n} 人想关注你。' },
  'Your profile': '你的个人主页',
};
