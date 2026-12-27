import type { Entry } from '../languages.ts';

/** Places looked up only when asked, and what deleting an account leaves (ADR 0185). */
export const store: Record<string, Entry> = {
  'About where you are, for the map’s “Use my location” button. Never used in the background.':
    '你的大致位置，用于地图的“使用我的位置”按钮。绝不在后台使用。',
  'Delete your account any time in Settings. Nobody can act as you after that; your public posts stay, under your old name.':
    '你可以随时在设置中删除账号。之后没有人能以你的身份行事；你的公开帖子会以原来的名字保留。',
  'Device location': '设备定位',
  'If you also used the website, the seed keeps your private chats and sign-in records from there for {n} days, then deletes them for good.':
    '如果你也用过网站，种子节点会把那里的私密聊天和登录记录再保留 {n} 天，之后永久删除。',
  'No places match.': '没有相符的地点。',
  'Old keys that can’t do anything any more: in the app until you uninstall it, and on the seed if you used the website.':
    '已经毫无用处的旧密钥：在你卸载应用之前留在应用里；如果你用过网站，也会留在种子节点上。',
  'The 30 days are for people who used the website, where the seed holds a copy of their private chats. The phone and desktop apps remove theirs at once. Your other devices sign out when you next open them.':
    '30 天只针对用过网站的人：种子节点在那里保存着他们私密聊天的副本。手机和桌面应用会立即删除自己的副本。你的其他设备会在下次打开时退出登录。',
  'The seed keeps the private chats and sign-in records it holds for you for {n} days, then deletes them for good.':
    '种子节点替你保管的私密聊天和登录记录会再保留 {n} 天，之后永久删除。',
  'This device removes its copy of your account and your private chats.':
    '这台设备会删除它保存的账号副本和你的私密聊天。',
};
