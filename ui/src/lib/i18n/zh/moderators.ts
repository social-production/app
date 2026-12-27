import type { Entry } from '../languages.ts';

/** Moderators removing child abuse material (ADR 0184). */
export const moderators: Record<string, Entry> = {
  '1 of {n}': '1/{n}',
  'Activity [log]': '记录',
  'Adverts, scams, or the same thing again and again.': '广告、诈骗，或反复发布同样的内容。',
  'Child abuse': '虐待儿童',
  'Child abuse reported': '收到虐待儿童举报',
  'Comment by {name}': '{name} 的评论',
  'Cover it again': '重新遮住',
  'Event by {name}': '{name} 的活动',
  'Hidden: reported for child abuse': '已隐藏：被举报虐待儿童',
  'If a child is in danger now, call the police first.': '如果有儿童正处于危险中，请先报警。',
  'It isn’t child abuse': '这不是虐待儿童',
  'It’s gone for everyone. If it was a mistake, more than half of the moderators can put it back.':
    '所有人都已看不到它。如果是误判，超过半数的管理员可以将其恢复。',
  'Keep it removed': '保持移除',
  'Members can see who removed it and when under Platform › Moderators › Activity.':
    '成员可以在“平台 › 管理员 › 记录”中查看是谁在何时移除的。',
  'Members voted {yes} yes, {no} no': '成员投票：{yes} 票赞成，{no} 票反对',
  'Merge the changes members approved on platform software projects. Members’ votes decide everything else, with one exception.':
    '合并成员在平台软件项目中批准的更改。其他一切由成员投票决定，只有一个例外。',
  'Message by {name}': '{name} 的消息',
  'Moderators have been told': '已通知管理员',
  'Moderators put a comment back': '管理员恢复了一条评论',
  'Moderators put a message back': '管理员恢复了一条消息',
  'Moderators put a post back': '管理员恢复了一篇帖子',
  'Moderators put a project back': '管理员恢复了一个项目',
  'Moderators put a request back': '管理员恢复了一个请求',
  'Moderators put a thread back': '管理员恢复了一个讨论帖',
  'Moderators put an event back': '管理员恢复了一个活动',
  'Moderators put it back: {yes} of {n} agreed it was a mistake.':
    '管理员已恢复：{n} 人中有 {yes} 人认为是误判。',
  'Nothing urgent': '没有紧急事项',
  'Nothing yet': '暂无内容',
  'Post by {name}': '{name} 的帖子',
  'Project by {name}': '{name} 的项目',
  'Put it back': '恢复',
  'Reason: child abuse': '原因：虐待儿童',
  'Remove now': '立即移除',
  'Removed by a moderator': '已被管理员移除',
  'Removed for child abuse': '因虐待儿童被移除',
  'Removed for everyone. It’s listed under Moderators › Activity.':
    '已对所有人移除，并列入“管理员 › 记录”。',
  'Reports of child abuse come here straight away for moderators.':
    '虐待儿童的举报会立即送到这里，由管理员处理。',
  'Request by {name}': '{name} 的请求',
  'See the decision': '查看决定',
  'See the vote': '查看投票',
  'See what moderators did': '查看管理员做了什么',
  'See who and when': '查看是谁、何时',
  'Sexual or abusive material involving a child. A moderator is told straight away.':
    '涉及儿童的色情或虐待内容。会立即通知管理员。',
  'Something needs a moderator now.': '有内容现在需要管理员处理。',
  'The activity couldn’t load.': '记录加载失败。',
  'The one exception': '唯一的例外',
  'The words and pictures stay covered. You can decide from the report, or uncover them yourself.':
    '文字和图片保持遮盖。你可以根据举报作出决定，也可以自己揭开查看。',
  'There is nothing left to show.': '没有可显示的内容了。',
  'Thread by {name}': '{name} 的讨论帖',
  'Threats, harassment, or anything that puts someone in danger.':
    '威胁、骚扰，或任何让他人陷入危险的内容。',
  'Today, {time}': '今天 {time}',
  'Uncover the message': '揭开消息',
  'Uncover the post': '揭开帖子',
  'Urgent report': '紧急举报',
  'What did you see? (optional)': '你看到了什么？（选填）',
  'What moderators remove, put back and merge is listed here for everyone.':
    '管理员移除、恢复和合并的内容都列在这里，所有人可见。',
  'What they said': '举报人的说明',
  'Your answer is recorded. The report ends once more than half of the moderators agree.':
    '你的回答已记录。超过半数的管理员同意后，举报即结束。',
  'child abuse': '虐待儿童',
  '{name} merged “{title}”': '{name} 合并了“{title}”',
  '{name} removed a comment': '{name} 移除了一条评论',
  '{name} removed a message': '{name} 移除了一条消息',
  '{name} removed a post': '{name} 移除了一篇帖子',
  '{name} removed a project': '{name} 移除了一个项目',
  '{name} removed a request': '{name} 移除了一个请求',
  '{name} removed a thread': '{name} 移除了一个讨论帖',
  '{name} removed an event': '{name} 移除了一个活动',
  '{yes} of {n} agreed it was a mistake': '{n} 人中有 {yes} 人认为是误判',
  '{yes} of {n} moderators want it back · {needed} needed':
    '{n} 名管理员中有 {yes} 名希望恢复 · 需要 {needed} 名',
  "Members' votes decide this report.": '此举报由成员投票决定。',
  "Moderators can't act in private spaces.": '管理员不能在私密空间中操作。',
  'Only founders and moderators people have voted for can remove this.':
    '只有创始人和获得投票的管理员才能移除它。',
  'Only founders and moderators people have voted for decide this.':
    '只有创始人和获得投票的管理员才能决定此事。',
  "That isn't removed.": '它没有被移除。',
  "That removal isn't here yet. Try again in a moment.": '该移除记录尚未到达这里。请稍后再试。',
  "This isn't here yet. Try again in a moment.": '它尚未到达这里。请稍后再试。',
  'This report is too long to send.': '此举报太长，无法发送。',
  'Reported by {n} people': { other: '{n} 人举报' },
  'Moderators already answered this report.': '管理员已处理过此举报。',
  'You removed this before and it was put back, so another moderator decides now.':
    '你之前移除过它，后来被恢复，所以现在由其他管理员决定。',
  'Sexual or abusive material involving a child. Moderators can’t see private chats: enough reports hide it here, and the people here decide.':
    '涉及儿童的性内容或虐待内容。管理员看不到私人聊天：举报人数足够时会在这里隐藏，由这里的人决定。',
  'Once enough people here report it, it’s hidden. The people here decide whether it goes.':
    '这里有足够多的人举报后，它就会被隐藏。是否移除由这里的人决定。',
  'One of them can remove it at once. Until then, enough reports hide it.':
    '他们中的任何一位都可以立即移除。在此之前，举报人数足够时它会被隐藏。',
  'Founders, and moderators with enough votes (at least three), can remove reported child abuse material alone, at once. Anyone can read what they removed under Activity, and more than half of them can put it back.':
    '创始人，以及获得足够票数（至少三票）的管理员，可以单独立即移除被举报的虐待儿童内容。任何人都可以在“历史”中查看他们移除了什么，他们当中超过半数的人可以恢复它。',
  'Enough people reported it, so its words and pictures are hidden. You can vote on the report without seeing them.':
    '举报的人数已经足够，所以文字和图片已被隐藏。你不必看到它们也可以对举报投票。',
  'Hidden once {n} people say yes': '有 {n} 人投“是”后隐藏',
  'Voted out': '投票罢免',
  'Once as many people have voted as a seat needs, and at least three, less than 66% yes ends it at once. This goes for founders too.':
    '投票人数达到一个席位所需的票数且至少三人后，如果“是”低于 66%，席位立即终止。创始人也一样。',
};
