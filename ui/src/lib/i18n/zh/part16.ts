import type { Entry } from '../languages.ts';

export const part16: Record<string, Entry> = {
  'Back to chats': '返回聊天列表',
  'Call {name}': '呼叫 {name}',
  'Chat menu': '聊天菜单',
  'Could not update the chat': '无法更新聊天',
  'Chat info': '聊天信息',
  'Delete chat': '删除聊天',
  'Could not leave the group.': '无法离开群组。',
  'Leave this group?': '离开这个群组？',
  "You'll stop getting its messages. You started it, so the longest-standing member takes over managing it. Someone in the group can add you back.":
    '你将不再收到它的消息。群组是你创建的，所以会由加入最久的成员接手管理。群组中的人可以再把你加回来。',
  "You'll stop getting its messages. Someone in the group can add you back.":
    '你将不再收到它的消息。群组中的人可以再把你加回来。',
  'Write a message...': '写消息…',
  'No messages yet.': '还没有消息。',
  'The message could not be sent.': '消息无法发送。',
  'No messages here yet.': '这里还没有消息。',
  'Not sent yet.': '尚未发送。',
  'Direct messages, group chats, and the same project or event chat rooms you already use elsewhere.':
    '私信、群聊，以及你在别处已经使用的项目或活动聊天室。',
  'Messages tabs': '消息标签页',
  Personal: '个人',
  Public: '公开',
  "Your chats didn't load": '你的聊天没有加载出来',
  'No messages yet': '还没有消息',
  'Start a chat with someone you work with.': '和一起做事的人聊聊吧。',
  'New message': '新消息',
  '{n} unread': '{n} 条未读',
  'Give the group a name.': '请给群组起个名字。',
  'The group could not be created.': '无法创建群组。',
  'New group': '新群组',
  'Creating the group…': '正在创建群组…',
  'Create group': '创建群组',
  '{n} selected': '已选 {n} 人',
  'Selected people': '已选人员',
  'Who would you like to add?': '你想添加谁？',
  'People could not be loaded.': '无法加载人员。',
  'Nobody else is here yet.': '这里还没有其他人。',
  'No public chats yet': '还没有公开聊天',
  'Join a project, event or request and its chat shows here, next to everyone taking part.':
    '加入项目、活动或请求后，它的聊天会显示在这里，参与的人都在其中。',
  'Event chat ·': '活动聊天 ·',
  'Meetup chat ·': '聚会聊天 ·',
  'Request chat ·': '请求聊天 ·',
  'Proposal chat ·': '提案聊天 ·',
  'This project is still loading. Try again in a moment.': '这个项目仍在加载。请稍后再试。',
  'Project chat ·': '项目聊天 ·',
  'Message members...': '给成员发消息…',
  'Message the project...': '给项目发消息…',
  'No event chat yet.': '还没有活动聊天。',
  'No project chat yet.': '还没有项目聊天。',
  'Direct message': '私信',
  'Group chat': '群聊',
  'A slice': '一部分',
  'Light: only your own data. This desktop asks other nodes for the rest.':
    '轻量：只保存你自己的数据。其余的由这台电脑向其他节点获取。',
  'A slice: your own data and a share of every public space, sized automatically.':
    '一部分：保存你自己的数据，以及每个公开空间的一份，大小自动决定。',
  'Everything: a whole copy of every public space and the feed index, so phones nearby can use this desktop.':
    '全部：完整保存每个公开空间和动态索引，附近的手机就可以使用这台电脑。',
  'This desktop': '这台电脑',
  'Version {v}': '版本 {v}',
  'up to date': '已是最新',
  'Updating…': '正在更新…',
  'Update to {v} and restart': '更新到 {v} 并重启',
  '{used} of {limit} limit': '已用 {used}，上限 {limit}',
  'How much this desktop holds': '这台电脑保存多少',
  'Set when the app was started; it can’t be changed here.': '在启动应用时已设定；无法在这里更改。',
  'Use at most': '最多使用',
  'Your own data and spaces you joined are always kept, whatever the limit.':
    '无论上限是多少，你自己的数据和你加入的空间都会保留。',
  'This desktop holds more than your limit. While the network is small, every always-on node keeps a full copy; once there are about 30, each keeps a share inside its limit.':
    '这台电脑保存的数据超过了你的上限。网络还小的时候，每个常开的节点都保存完整副本；达到约 30 个后，每个节点只在自己的上限内保存一部分。',
  'While the network is small, every always-on node keeps a full copy. Once there are about 30, each keeps a share inside its limit and they spread the rest between them.':
    '网络还小的时候，每个常开的节点都保存完整副本。达到约 30 个后，每个节点在自己的上限内保存一部分，其余由大家分担。',
  'Restarting…': '正在重启…',
  'Save and restart': '保存并重启',
  'Help the network': '帮助网络',
  'Not running': '未运行',
  'Run a bootstrap server on this computer, so new people can find the network even if the built-in servers stop. Others must be able to reach it: forward the port on your router (or use a server with its own address), and keep the app open.':
    '在这台电脑上运行引导服务器，这样即使内置服务器停止，新人也能找到网络。其他人必须能连上它：请在路由器上转发端口（或使用有独立地址的服务器），并保持应用打开。',
  'Running and announced at {url}': '正在运行，已在 {url} 公布',
  'Port on this computer': '这台电脑上的端口',
  'Address other people use': '其他人使用的地址',
  'Address other people use, e.g. http://203.0.113.5:8787':
    '其他人使用的地址，例如 http://203.0.113.5:8787',
  'How the network is doing, and what this device holds.':
    '网络的运行情况，以及这台设备保存了什么。',
  'Your account lives on a seed node.': '你的账户保存在种子节点上。',
  'Its keys and your chats are kept by the seed’s operator. Move to the app to keep them on your own phone or desktop, and to help hold the network.':
    '它的密钥和你的聊天由种子节点的运营者保管。改用应用，就能把它们保存在自己的手机或电脑上，并帮助维持网络。',
  'The network’s numbers aren’t available right now.': '目前无法获取网络数据。',
  'This app finds other people through a bootstrap server. It tries yours first, then the built-in list, and uses the first that answers.':
    '这个应用通过引导服务器找到其他人。它先尝试你的服务器，然后是内置列表，使用第一个有响应的。',
  'Your server': '你的服务器',
  None: '无',
  'A community copy of the bootstrap server. Saving restarts the app.':
    '由社区运行的引导服务器副本。保存后应用会重启。',
  'Server address': '服务器地址',
  'Use the built-in list': '使用内置列表',
  'Applied. The network is voting on this computer.': '已申请。网络正在对这台电脑投票。',
  'The keys aren’t valid JSON.': '密钥不是有效的 JSON。',
  'Saved. This computer relays from its next start.': '已保存。这台电脑会从下次启动时开始中继。',
  'Push relay': '推送中继',
  'Has keys': '已有密钥',
  'Wake people’s phones when their app is closed. Apply first; if the network approves this computer, you’ll be given the relay keys to paste here. Keep it on and online.':
    '在大家关闭应用时唤醒他们的手机。请先申请；如果网络批准这台电脑，你会收到中继密钥，粘贴到这里即可。请保持开机并联网。',
  'Relay name': '中继名称',
  'Where it runs': '运行地点',
  'Where it runs, e.g. Melbourne': '运行地点，例如墨尔本',
  'Relay keys': '中继密钥',
  'Relay keys (after approval)': '中继密钥（批准后）',
  'Save keys': '保存密钥',
  'Push relays': '推送中继',
  'Always-on computers that wake your phone when something arrives while the app is closed. They pass on sealed nudges they can’t read; the network votes on which to trust.':
    '常开的电脑，在应用关闭时有新内容到达就唤醒你的手机。它们转发的是自己无法读取的加密提醒；由网络投票决定信任哪些。',
  'No relays yet.': '还没有中继。',
  '{area} · the first relay': '{area} · 第一个中继',
  'Project activity and event invites from your network.': '来自你的网络的项目动态和活动邀请。',
  'Mark all read': '全部标为已读',
  'No notifications yet': '还没有通知',
  'Votes, replies, roles and invites from your projects show up here.':
    '你的项目中的投票、回复、角色和邀请会显示在这里。',
  Block: '屏蔽',
  'Block {name}?': '屏蔽 {name}？',
  'They won’t be told. You can unblock them any time in Settings.':
    '对方不会收到通知。你随时可以在设置中取消屏蔽。',
  'You stop seeing their posts, comments and messages. Spaces they’re in still show; their part is folded away.':
    '你不会再看到对方的帖子、评论和消息。对方所在的空间仍会显示，但其内容会被折叠。',
  'They can’t message you or add you to a chat. Your app turns their invitations away.':
    '对方不能给你发消息，也不能把你加进聊天。你的应用会拒绝其邀请。',
  'No notifications from anything they do.': '对方所做的任何事都不会通知你。',
  'Votes don’t change: theirs still count, and so do yours.':
    '投票不受影响：对方的票仍然计入，你的也是。',
  'On an open network anyone can read what’s public, so they can still see your public posts and spaces. Blocking keeps them out of your feed and your messages.':
    '在开放的网络上，谁都能读到公开的内容，所以对方仍能看到你的公开帖子和空间。屏蔽只是让对方不再出现在你的动态和消息中。',
  'Harassing people or posting spam? Mark them or report what they post as well.':
    '对方在骚扰别人或发布垃圾内容？也请标记对方，或举报其发布的内容。',
  'Re-review open': '复审进行中',
  'Bot review open': '机器人审查进行中',
  'People are voting on whether this account belongs to a real person. You can keep using the site meanwhile.':
    '大家正在投票判断此账户是否属于真人。在此期间你可以继续使用网站。',
  'People are voting on whether this account belongs to a real person.':
    '大家正在投票判断此账户是否属于真人。',
  '{bot} bot · {real} real': '{bot} 票机器人 · {real} 票真人',
  '{n} of {total} votes': '{n}/{total} 票',
  'needs {percent}% bot': '需要 {percent}% 认为是机器人',
  'Closes {date}': '{date} 截止',
  'Real person': '真人',
  Bot: '机器人',
  'Tap the other to change your vote.': '点按另一个选项可更改投票。',
  'Found to be a bot': '被认定为机器人',
  'A community review decided this account is a bot, so it is read-only.':
    '社区审查认定此账户是机器人，因此它是只读的。',
  'Ask for a re-review': '申请复审',
  'You can ask for one re-review from {date}.': '从 {date} 起，你可以申请一次复审。',
  'Edit profile': '编辑个人资料',
  'Change cover': '更换封面',
  'Add a cover': '添加封面',
};
