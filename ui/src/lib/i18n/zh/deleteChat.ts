import type { Entry } from '../languages.ts';

/** Deleting a private chat for yourself (ADR 0197). */
export const deleteChat: Record<string, Entry> = {
  'Chat deleted': '聊天已删除',
  'A request in this chat still waits for an answer. Settle or cancel it first.':
    '这个聊天里还有一个请求在等待答复。请先处理或取消它。',
  'Also delete its messages': '同时删除其中的消息',
  'Checking…': '正在检查…',
  'Could not delete the chat.': '无法删除聊天。',
  'Delete anyway': '仍然删除',
  'Delete this chat?': '删除这个聊天？',
  'From all your devices': '从你的所有设备',
  'From all your devices. You can’t come back to this group afterwards.':
    '从你的所有设备删除。之后你无法再回到这个群组。',
  'Its messages and photos go from all your devices, and you can’t bring them back. A device that is off deletes them when you next open the app there.':
    '其中的消息和照片会从你的所有设备上删除，无法恢复。关机的设备会在你下次在那里打开应用时删除。',
  'The rest goes from all your devices, and you can’t bring it back.':
    '其余内容会从你的所有设备上删除，无法恢复。',
  'Until someone writes': '直到有人发消息',
  'You deleted the earlier messages. {name} still has them.':
    '你删除了之前的消息。{name} 仍然保留着。',
  'You deleted this chat.': '你删除了这个聊天。',
  "You'll stop getting its messages. Everyone else keeps theirs.":
    '你将不再收到其中的消息。其他人仍保留他们的。',
  "You'll stop getting its messages. You started it, so the longest-standing member takes over managing it.":
    '你将不再收到其中的消息。群组由你创建，因此将由加入最久的成员接管。',
  '{name} deleted the messages above. You still have them.':
    '{name} 删除了上面的消息。你仍然保留着。',
  '{name} keeps their copy. Files you saved stay too.':
    '{name} 会保留自己的副本。你保存的文件也会保留。',
  '{n} messages may not have reached {name} yet. If you delete now, they may never arrive.': {
    other: '{n} 条消息可能还没有送达 {name}。如果现在删除，可能永远不会送达。',
  },
};
