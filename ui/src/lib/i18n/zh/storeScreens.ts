import type { Entry } from '../languages.ts';

/** Privacy policy, child safety rules, joining at 18 and deleting an account (docs/mockups/store-ready.html). */
export const storeScreens: Record<string, Entry> = {
  'A copy of everything public. For people who use the website also: their private chats, when they signed up and were last active, their passkeys (the public half), and what each browser says it is. For people who allow notifications: an address for each device.':
    '所有公开内容的副本。对于使用网站的人，还有：他们的私密聊天、注册时间和最近活跃时间、通行密钥（公开的那一半），以及每个浏览器对自身的说明。对于允许通知的人：每台设备的一个地址。',
  'A place you search for, or the spot to be named, goes to OpenStreetMap’s Nominatim service. The map’s pictures come from CARTO or MapLibre, who see your internet address and which part of the map you look at.':
    '你搜索的地点，或需要查出名称的位置，会发送给 OpenStreetMap 的 Nominatim 服务。地图图片来自 CARTO 或 MapLibre，它们会看到你的网络地址，以及你在看地图的哪一部分。',
  Age: '年龄',
  'Any sexual content involving someone under 18, also when it is drawn or made by a computer. Approaching a child sexually, or asking a child for pictures. Threatening a child with pictures. Sharing where to find such material.':
    '任何涉及未满 18 岁者的性内容，包括绘制的或由电脑生成的。以性为目的接近儿童，或向儿童索要图片。用图片威胁儿童。分享在哪里可以找到这类材料。',
  'Anyone can read these, also without an account, with your username on them: your profile; public projects, events, requests, posts, comments and project chats, with their photos, files and places; your votes, ratings and roles; who you follow and vouch for; reports you make about public posts; what you borrow or give in the commons; and donations, unless you give privately.':
    '任何人都能看到以下内容，没有账户也可以，并且会显示你的用户名：你的个人资料；公开的项目、活动、请求、帖子、评论和项目聊天，以及其中的照片、文件和地点；你的投票、评分和角色；你关注谁、为谁担保；你对公开帖子的举报；你在共有资源中借用或给出的东西；以及捐款，除非你选择私密捐款。',
  'Anyone on the network can see that one account invited another, but not to what. Anyone in a chat can save a copy of it.':
    '网络上的任何人都能看到一个账户邀请了另一个账户，但看不到邀请加入的是什么。聊天中的任何人都可以保存一份聊天副本。',
  'Block them. You can also report a message in the chat.':
    '屏蔽对方。你也可以在聊天中举报某条消息。',
  'Call the police first. In Australia the number is 000.': '请先报警。在澳大利亚，电话是 000。',
  'Camera, microphone and files': '相机、麦克风和文件',
  'Changes to this policy are posted here.': '本政策的变更会在这里公布。',
  'Child safety rules': '儿童安全规则',
  'Choose it below on their profile, tap ⋮, then Report.':
    '在对方个人资料下方找到并选择它，点按 ⋮，然后点按“举报”。',
  'Close my account anyway': '仍然关闭我的账户',
  'Closing your account': '正在关闭你的账户',
  'Computers in the network connect to each other, so the ones yours connects to can see your internet address. When you open the feed, search or look at the map, computers of other members or the seed answer, and get your search words or the place you are looking at.':
    '网络中的电脑彼此相连，因此与你的电脑相连的电脑能看到你的网络地址。当你打开动态、搜索或查看地图时，由其他成员的电脑或种子节点作出回应，它们会收到你的搜索词或你正在查看的地点。',
  'Copies on other people’s devices can’t be called back, so telling the police matters.':
    '其他人设备上的副本无法收回，所以报警很重要。',
  'Copies on other people’s devices. Nobody can call those back.':
    '其他人设备上的副本。谁也无法收回。',
  'Could not delete this account.': '无法删除这个账户。',
  'Delete your account any time in Settings. Your profile and your own posts go with it.':
    '你随时可以在“设置”中删除账户。你的个人资料和你自己的帖子会一并删除。',
  'Deleted account': '已删除的账户',
  'Deleting your account': '删除你的账户',
  'Direct messages, groups, private communities and private events are held only by their members’ devices, and are encrypted while they travel.':
    '私信、群组、私密社区和私密活动只保存在其成员的设备上，并在传输过程中加密。',
  'Donations go to a legal organisation that the network approved, through its own payment page or bank account. We never receive the money or see your card. The amount is public, and so is your name unless you give privately.':
    '捐款会通过网络批准的合法组织自己的付款页面或银行账户，直接交给该组织。我们从不接收这笔钱，也看不到你的银行卡。金额是公开的，你的名字也是，除非你选择私密捐款。',
  'Don’t share it, not even to warn others. Tap ⋮ on it, then Report. Then write to {contact} and say where it is, without sending the material itself.':
    '不要转发，即使是为了提醒别人也不要。点按该内容上的 ⋮，然后点按“举报”。再写信给 {contact}，说明它在哪里，但不要发送材料本身。',
  'Emptying your profile': '正在清空你的个人资料',
  'For good. Here is exactly what goes and what stays.':
    '永久删除。以下是会消失和会保留的全部内容。',
  'I am 18 or older': '我已年满 18 岁',
  'If a child is in danger now': '如果有儿童正处于危险之中',
  'If you have lost your 24 words and are signed in nowhere, nobody can delete the account for you, because nobody else has the key.':
    '如果你丢了 24 个单词，又没有在任何地方登录，就没有人能替你删除账户，因为其他人都没有密钥。',
  'If you see it': '如果你看到了',
  'In Settings, under Account, choose Delete account. Your profile is emptied, your posts, threads and comments are taken down, and the account is closed for good. If you used the website, the seed deletes your private chats and sign-in records 30 days later.':
    '在“设置”的“账户”下，选择“删除账户”。你的个人资料会被清空，你的帖子、讨论帖和评论会被撤下，账户会永久关闭。如果你用过网站，种子节点会在 30 天后删除你的私密聊天和登录记录。',
  'In a call, the other person’s device can see your internet address, and a Google server helps the two devices find each other.':
    '通话时，对方的设备能看到你的网络地址，并有一台 Google 服务器帮助两台设备找到彼此。',
  'Calls use a relay, a computer in the network that passes the sound on. It sees the internet addresses of both devices but can’t hear the call. “Only call directly” in Settings keeps your calls away from relays.':
    '通话会使用中继，也就是网络中转送声音的电脑。它能看到两台设备的网络地址，但听不到通话内容。在设置中开启“仅直接通话”后，你的通话不会经过中继。',
  'In the apps, each device makes a key of its own and keeps it. On the website, the seed runs one device of your account for you and holds its key.':
    '在应用中，每台设备都会生成并保管自己的密钥。在网站上，种子节点替你运行你账户的一台设备，并持有它的密钥。',
  'It isn’t a real person': '这不是真人',
  'Its letters (fonts) come from Google, which sees your internet address. Your sign-in, settings and drafts are kept in your browser. There are no advertising or tracking cookies.':
    '网站的字体来自 Google，Google 会看到你的网络地址。你的登录信息、设置和草稿保存在你的浏览器中。没有广告或跟踪 Cookie。',
  'Keep the app open. If it closes, it carries on when you open it again.':
    '请保持应用打开。如果应用关闭，再次打开时会继续进行。',
  'Last updated: {date}. Operator: {name}. Contact: {contact}.':
    '最后更新：{date}。运营者：{name}。联系方式：{contact}。',
  'Mark the account as a bot. Members review it.': '把这个账户标记为机器人。成员会进行审查。',
  'Messages or calls to me': '发给我的消息或打给我的通话',
  'Never allowed': '绝对禁止',
  'Not possible right now.': '目前无法进行。',
  'Only if you allow them, your device gets an address from Google, your UnifiedPush app or your browser’s maker, and gives it to the seed and up to two other computers that members approved. When you turn notifications off, sign out or delete your account, the address is taken back.':
    '只有在你允许通知时，你的设备才会从 Google、你的 UnifiedPush 应用或你的浏览器厂商获得一个地址，并把它交给种子节点和最多两台由成员批准的其他电脑。当你关闭通知、退出登录或删除账户时，这个地址会被收回。',
  'Other people’s devices keep copies of all this. You can edit or delete a post, and the app then stops showing it, but the record stays on the network.':
    '其他人的设备会保留所有这些内容的副本。你可以编辑或删除帖子，之后应用就不再显示它，但记录仍会留在网络上。',
  Payments: '付款',
  'Privacy policy': '隐私政策',
  'Projects, events and requests you started stay, without your name, and so do your votes and the messages you sent to others. Other people’s devices may keep copies of what was public, and nobody can call those back.':
    '你发起的项目、活动和请求会保留，但不再显示你的名字；你的投票和你发给别人的消息也是如此。其他人的设备可能保留着曾经公开的内容的副本，谁也无法收回。',
  'Projects, events and requests you started, and your votes, under the name “Deleted account”. Other people take part in them.':
    '你发起的项目、活动和请求，以及你的投票，会显示在“已删除的账户”这个名字下。其中有其他人参与。',
  'Public things are public for good. We don’t sell data, show ads, or use analytics or tracking.':
    '公开的内容会永久公开。我们不出售数据，不展示广告，也不使用分析或跟踪。',
  'Public too are technical records the network needs: your public key and one for each of your devices, that you were active (at most once an hour), and your app’s version and storage setting.':
    '网络所需的技术记录也是公开的：你的公钥和你每台设备各自的公钥、你曾经活跃（最多每小时记录一次），以及你的应用版本和存储设置。',
  'Report {name}': '举报 {name}',
  'Rules and privacy': '规则与隐私',
  'Sexual content involving children, scams, and anything else that is against the law.':
    '涉及儿童的性内容、诈骗，以及其他任何违法内容。',
  'Signing out': '正在退出登录',
  'Social Production is a peer-to-peer network. What you publish is stored by the computers taking part, including yours. The operator runs the website and one server that is always on, the seed.':
    'Social Production 是一个点对点网络。你发布的内容由参与其中的电脑保存，包括你自己的。运营者负责运行网站和一台始终在线的服务器，即种子节点。',
  'Social Production is for people aged 18 and over. Everyone confirms this when they join.':
    'Social Production 面向年满 18 岁的人。每个人加入时都要确认这一点。',
  'Something they wrote or posted': '对方写的或发布的内容',
  'Taking down your posts and comments': '正在撤下你的帖子和评论',
  'The app asks where you are only when you tap to use it, and only roughly. It never follows you or asks in the background.':
    '只有当你点按使用位置时，应用才会询问你在哪里，而且只获取大致位置。它从不跟踪你，也不会在后台询问。',
  'The camera is used only to scan QR codes, and the microphone only in calls, which are encrypted and never recorded. Only the photos and files you choose are used. Photos are made smaller first, which removes the location a camera may have saved in them. Other files are sent as they are.':
    '相机只用于扫描二维码，麦克风只用于通话；通话经过加密，从不录音。只会使用你选择的照片和文件。照片会先缩小，这样会去掉相机可能保存在其中的位置信息。其他文件按原样发送。',
  'The short version': '简短版',
  'Their name, picture or bio, or something illegal': '对方的名字、图片或简介，或违法内容',
  'There is one exception. If a member uses the website, the seed holds that member’s copy, and the operator would technically be able to read it. [We don’t: to be confirmed.]':
    '有一个例外。如果某位成员使用网站，种子节点会持有该成员的那份副本，运营者在技术上能够读取它。[我们不会这样做：有待确认。]',
  'This account was deleted. Its votes, and projects others are in, stay.':
    '这个账户已被删除。它的投票，以及有其他人参与的项目，会保留。',
  'What a notification says is sealed so that only your device can open it, and the seed if you use the website. Those in between see that something was sent to your device, and by which account.':
    '通知的内容是密封的，只有你的设备能打开；如果你使用网站，种子节点也能打开。中间的各方能看到有东西发送到了你的设备，以及是哪个账户发送的。',
  'What is it about?': '你要举报什么？',
  'What is private': '哪些是私密的',
  'What is public': '哪些是公开的',
  'What other computers can see': '其他电脑能看到什么',
  'What the seed keeps': '种子节点保存什么',
  'What we do': '我们会做什么',
  'Who to contact': '联系谁',
  'Write to {contact}. If someone is in danger now, call the police first.':
    '请写信给 {contact}。如果有人正处于危险之中，请先报警。',
  'You blocked them. You can also report a message in the chat.':
    '你已屏蔽对方。你也可以在聊天中举报某条消息。',
  'You can see and change what you published in the app, and save a copy of your chats in Settings. For anything the seed holds, or to complain, write to {contact}. We answer within [30 days]. In Australia you can also turn to the Office of the Australian Information Commissioner (oaic.gov.au).':
    '你可以在应用中查看和更改你发布的内容，并在“设置”中保存一份聊天副本。如果涉及种子节点持有的任何内容，或者你想投诉，请写信给 {contact}。我们会在 [30 天] 内答复。在澳大利亚，你也可以联系澳大利亚信息专员办公室（Office of the Australian Information Commissioner，oaic.gov.au）。',
  'You marked this account as a bot.': '你已把这个账户标记为机器人。',
  'Your account': '你的账户',
  'Your account is made from 24 words. There is no email address, phone number or password, and nobody can reset it for you.':
    '你的账户由 24 个单词生成。没有电子邮件地址、电话号码或密码，也没有人能替你重置。',
  'Your account, for good: nobody, you included, can sign in or post as you again.':
    '你的账户，永久删除：包括你自己在内，谁都无法再以你的身份登录或发帖。',
  'Your default place stays on your device. A place you add to something public is public.':
    '你的默认地点只保存在你的设备上。你添加到公开内容中的地点是公开的。',
  'Your internet address is kept in memory only, for at most a day, to limit sign-ups and searches. The hosting company may keep connection logs of its own. The servers are in {country}.':
    '你的网络地址只保存在内存中，最多一天，用来限制注册和搜索次数。托管公司可能会保留自己的连接日志。服务器位于{country}。',
  'Your name, pictures, bio and area.': '你的名字、图片、简介和所在地区。',
  'Your public posts, threads and comments, from every page of the app.':
    '你的公开帖子、讨论帖和评论，会从应用的每个页面消失。',
  'Your rights': '你的权利',
  '[We remove what we can from our own server and from view in the app, and report it to the authorities as the law requires.]':
    '[我们会从自己的服务器和应用的显示中移除能够移除的内容，并依照法律要求向有关部门报告。]',
  '{done} of {total}': '{done} / {total}',
  '{n} couldn’t be taken down: the places they are in aren’t answering now. Once your account is closed, nobody can take them down.':
    '有 {n} 项无法撤下：它们所在的地方现在没有回应。账户关闭后，就没有人能撤下它们了。',
  'Choose Child abuse as the reason. Moderators are then told straight away, except about private chats, which they can’t see.':
    '举报原因请选择“虐待儿童”。这样会立即通知管理员，但私密聊天除外，因为他们看不到。',
};
