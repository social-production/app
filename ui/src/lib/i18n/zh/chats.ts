import type { Entry } from '../languages.ts';

/** Reading a chat back to its start, and saved copies of it (ADR 0169, 0171). */
export const chats: Record<string, Entry> = {
  'Older messages': '更早的消息',
  'Loading older messages…': '正在加载更早的消息…',
  "Older messages didn't load.": '更早的消息没有加载出来。',
  'This is the start of the chat.': '聊天从这里开始。',
  '{n} older messages are on devices that are offline now.': {
    other: '{n} 条更早的消息在目前离线的设备上。',
  },
  '{n} messages aren’t in it, because nobody who has them is online. Try again later.': {
    other: '有 {n} 条消息未包含在内，因为拥有它们的人都不在线。请稍后再试。',
  },
  'New posts': '新帖子',
  'A new version is ready': '有新版本',
  'Your phone downloads it and asks you to confirm.': '手机会下载新版本，并请你确认安装。',
  'The app restarts to finish.': '完成后应用会重新启动。',
  'Update [app]': '更新',
  'Not now': '以后再说',
};
