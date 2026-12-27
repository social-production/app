import type { Entry } from '../languages.ts';

/** The words of the fixes to what the platform map found odd (PR #631). */
export const oddities: Record<string, Entry> = {
  'A topic people follow and post in': '大家关注并发帖的一个话题',
  'Cancel this request?': '取消这个请求？',
  'Create the channel “{name}”': '创建频道“{name}”',
  'Create the community “{name}”': '创建社区“{name}”',
  'From the map’s centre. Set a starting place in Settings.':
    '从地图中心算起。可在设置中填写起始地点。',
  'From {area}, your starting place.': '从你的起始地点 {area} 算起。',
  'Frozen holding body': '持有机构已冻结',
  'Hide chat': '隐藏聊天',
  'Hide this chat?': '隐藏这个聊天？',
  'Holding body': '持有机构',
  'I have these, and I’ll follow the organizer’s safety instructions.':
    '这些我都有，我会遵守组织者的安全说明。',
  'It goes from your profile at once. You can add a cover again any time.':
    '它会立即从你的个人主页消失。你随时可以重新添加封面。',
  'It leaves your list until someone writes in it again. Nothing is deleted, and everyone else keeps it.':
    '它会从你的列表中消失，直到有人再次发言。不会删除任何内容，其他人仍会保留它。',
  'Make organizer': '设为组织者',
  'New channel': '新频道',
  'New community': '新社区',
  'New private event': '新的私密活动',
  'New thread': '新讨论帖',
  'Open channels and communities': '打开频道和社区',
  'Organized by': '组织者',
  Organizer: '组织者',
  Organizers: '组织者',
  'Organizers can invite people and plan activities with you.':
    '组织者可以和你一起邀请人员、安排活动。',
  'People who belong together': '彼此相连的一群人',
  'Remove as organizer': '取消组织者身份',
  'Remove your cover?': '移除你的封面？',
  'Remove your photo?': '移除你的照片？',
  'Remove {name} from the group?': '将 {name} 移出群组？',
  'Search, then pick a place from the list.': '先搜索，再从列表中选一个地点。',
  'Show first': '优先显示',
  'Sign in to read the comments': '登录后可阅读评论',
  'Starting place': '起始地点',
  'The members see that you no longer need it. To ask again, send a new request.':
    '成员会看到你不再需要它。如需再次请求，请发送新的请求。',
  'The town you live in, on your profile for everyone to see. The commons uses it to say who looks after things there.':
    '你居住的城镇，会显示在你的个人主页上，所有人可见。共有资源用它来说明当地由谁照管物品。',
  'They stop getting its messages. Someone in the group can add them back.':
    '对方将不再收到群组消息。群组中的人可以重新添加对方。',
  'Where the Region feed and the map open. Only this device knows it.':
    '“地区”动态和地图打开时所在的位置。只有这台设备知道。',
  'Your profile shows your first letter instead. You can add a photo again any time.':
    '你的个人主页会改为显示首字。你随时可以重新添加照片。',
  "{n} members who joined before this was proposed aren't counted. Challenge the count in the Take part tab.":
    { other: '有 {n} 位在提出此事之前加入的成员没有被计入。可在“参与”标签页中质疑统计。' },
};
