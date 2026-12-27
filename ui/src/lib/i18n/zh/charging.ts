import type { Entry } from '../languages.ts';

/** Help the network while charging (ADR 0183). */
export const charging: Record<string, Entry> = {
  'What this phone keeps': '这部手机保存的内容',
  'Your posts, projects and private chats, and what you opened.':
    '你的帖子、项目和私密聊天，以及你打开过的内容。',
  'Space used': '已用空间',
  'Help the network while charging': '充电时帮助网络',
  'Keeps a copy of everyone’s public posts and projects, so they stay available when computers are off. Only while this phone charges on Wi‑Fi.':
    '保存一份所有人的公开帖子和项目，这样电脑关机时大家仍能看到。仅在这部手机连接 Wi‑Fi 充电时进行。',
  'Starts when you charge on Wi‑Fi': '连接 Wi‑Fi 充电时开始',
  'Starts soon': '即将开始',
  'Helping now': '正在帮助',
  'For the network': '为网络保存',
  '{n} of {limit} GB': '{n} / {limit} GB',
  '{used} of {limit}': '{used} / {limit}',
  'Paused: the copy reached {limit}': '已暂停：副本已达到 {limit}',
  'Paused: this phone is low on space': '已暂停：这部手机空间不足',
  'Free up this space': '释放这些空间',
  'Remove copy': '删除副本',
  'Removing the copy…': '正在删除副本…',
  'suggested [size]': '建议',
  '{free} is free on this phone. Helping also pauses when the phone runs low on space.':
    '这部手机还有 {free} 可用空间。手机空间不足时也会暂停帮助。',
  'Remove the copy too?': '也删除副本吗？',
  'Remove the copy?': '删除副本吗？',
  'It takes {size} on this phone. Your own things are always kept.':
    '它在这部手机上占用 {size}。你自己的内容始终保留。',
  'It takes {size} on this phone. Helping turns off as well, or the copy would come straight back. Your own things are always kept.':
    '它在这部手机上占用 {size}。帮助也会关闭，否则副本会马上重新下载。你自己的内容始终保留。',
  'The app is still starting.': '应用仍在启动。',
  'Keep it': '保留',
};
