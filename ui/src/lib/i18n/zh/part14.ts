import type { Entry } from '../languages.ts';

export const part14: Record<string, Entry> = {
  'Join Social Production': '加入 Social Production',
  'Organise useful work with the people around you.': '和身边的人一起组织有用的工作。',
  'Account mode': '账户方式',
  'Waiting for your passkey…': '正在等待你的通行密钥…',
  'Log in with a passkey': '用通行密钥登录',
  'Link with a signed-in device': '与已登录的设备关联',
  'Just looking?': '只是看看？',
  'Keep browsing without an account': '不注册，继续浏览',
  Mine: '我的',
  Managers: '管理团体',
  'Holding bodies': '持有机构',
  Holders: '持有人',
  Funds: '专项资金',
  'Everything the network holds. Nothing here is ever sold.':
    '网络持有的一切。这里的东西永远不会出售。',
  'Add your home area to see whether a holding body covers it.':
    '填写你的所在地区，看看是否有持有机构覆盖。',
  'The commons and its funds are held by a non-profit for the place they’re in.':
    '共有资源和它的专项资金由所在地的非营利机构持有。',
  'Add your home area': '填写所在地区',
  'No holding body covers {place} yet.': '还没有持有机构覆盖{place}。',
  'No holding body covers your area yet.': '还没有持有机构覆盖你的地区。',
  'The commons and its funds need a non-profit that holds them for the network, so nothing can be added here until one is approved. You can start one: the guide walks you through it.':
    '共有资源和它的专项资金需要由一个非营利机构替网络持有，所以在有机构获批之前，这里无法添加任何东西。你可以发起一个：指南会一步步带你完成。',
  'Set up a holding body': '设立持有机构',
  'Legal name': '法定名称',
  'Legal form': '法律形式',
  'Registration number': '注册编号',
  'Where it may hold the commons': '可以在哪里持有共有资源',
  'Country or region codes, comma separated: "AU" for all of Australia, "AU-VIC" for Victoria.':
    '国家或地区代码，用逗号分隔：“AU”表示整个澳大利亚，“AU-VIC”表示维多利亚州。',
  'Constitution (link)': '章程（链接）',
  'All optional. Shown once the network approves the body. You and any purchaser can change them later on its page.':
    '全部可选。网络批准该机构后才会显示。你和任何采购员以后都可以在它的页面上更改。',
  'You become its founder and first purchaser: shown publicly on its page, and told when a fund is full and the item needs buying.':
    '你会成为它的创始人和第一位采购员：公开显示在它的页面上，并在专项资金筹满、需要购买物品时收到通知。',
  'On behalf of this body, I sign holding agreement v1 and confirm its clauses are in our constitution.':
    '我代表该机构签署持有协议第 1 版，并确认其条款已写入我们的章程。',
  'Send for a network vote': '提交全网投票',
  'No holding bodies have applied yet.': '还没有持有机构提出申请。',
  'At least 66% of the network supports it. Funds and commons items can be tied to it.':
    '网络中至少 66% 支持它。专项资金和共有物品可以归到它名下。',
  'A new application. The whole network votes, like a Platform decision.':
    '新的申请。由全网投票，和平台决定一样。',
  'Support fell below 66% for too long. Its commons items stay listed and must move to another approved body in the same jurisdiction.':
    '支持率低于 66% 的时间太长。它的共有物品仍会列出，但必须转给同一司法辖区内另一个获批的机构。',
  'This holding body isn’t listed (yet).': '这个持有机构（还）没有列出。',
  '{n}% support · {votes} votes': '支持率 {n}% · {votes} 票',
  '{n}% support · {votes} of {q} votes': '支持率 {n}% · {votes}/{q} 票',
  'needs 66%': '需要 66%',
  'needs 66% and {q} votes': '需要 66% 和 {q} 票',
  'Short of support: frozen on {date} unless it gets back to 66%.':
    '支持不足：如果不能回到 66%，将于 {date} 冻结。',
  'Your vote': '你的投票',
  Registration: '注册信息',
  'May hold in': '可持有地区',
  Agreement: '协议',
  'v{n} · applied {date}': '第 {n} 版 · {date} 申请',
  Constitution: '章程',
  'Open the commons management project': '打开共有资源管理项目',
  'The network approved this body. Open its project to start recording the commons.':
    '网络已批准这个机构。打开它的项目，开始登记共有资源。',
  'Once the network approves it, a purchaser opens its commons management project.':
    '网络批准后，由一位采购员开启它的共有资源管理项目。',
  'Showing {country}, from where you are.': '根据你的位置，正在显示{country}。',
  'No guide for your country yet, so this shows the United States.':
    '还没有你所在国家的指南，所以这里显示的是美国。',
  'A non-profit that legally holds things for the network. It never sells them, and members decide how they’re used.':
    '替网络在法律上持有物品的非营利机构。它从不出售这些物品，如何使用由成员决定。',
  Country: '国家',
  'Steps in {country}': '在{country}的步骤',
  'General guidance, not legal advice. Have a lawyer check your constitution.':
    '仅为一般指引，不是法律意见。请让律师审阅你们的章程。',
  'The holding agreement, v1': '持有协议，第 1 版',
  Apply: '申请',
  Insurance: '保险',
  'e.g. Public liability and tools, paid by a fund, renews March':
    '例如：公众责任险和工具险，由专项资金支付，三月续保',
  'None recorded': '没有登记',
  Change: '更改',
  'Sealed to {n} purchasers.': '已加密给 {n} 位采购员。',
  'Payment key': '支付密钥',
  'A read-only key is sealed to you, so this app can confirm Stripe payments.':
    '有一把只读密钥已加密给你，因此这个应用可以确认 Stripe 付款。',
  'Paste a restricted key from the body’s Stripe account with one permission, Checkout Sessions: Read. It is sealed to each purchaser; nobody else can read it. Opening a project’s Assets tab on this app then records the paid Stripe donations to its funds.':
    '请粘贴该机构 Stripe 账户中的受限密钥，只需一项权限：Checkout Sessions: Read。它会分别加密给每位采购员，其他人都无法读取。之后在这个应用中打开项目的“共有资源”标签页，就会把已付的 Stripe 捐款登记到它的专项资金。',
  'Restricted key': '受限密钥',
  'rk_live_…': 'rk_live_…',
  'Replace the key': '更换密钥',
  'Seal the key': '加密密钥',
  'Commons management project': '共有资源管理项目',
  Items: '物品',
  'Open the project': '打开项目',
  Money: '资金',
  'Every dollar belongs to one fund. No balance is kept.':
    '每一块钱都属于某一笔专项资金。不留余额。',
  'No funds yet.': '还没有专项资金。',
  'How to pay': '如何付款',
  'No payment details yet.': '还没有付款信息。',
  'Donors see these once the network approves this body.':
    '网络批准该机构后，捐款人就能看到这些信息。',
  'Money goes straight to the body’s own account. Its purchasers record each payment.':
    '钱直接进入该机构自己的账户。由它的采购员登记每笔付款。',
  'Change payment options': '更改付款方式',
  'Add payment options': '添加付款方式',
  'Purchasers · {n}': '采购员 · {n}',
  'They can spend from its bank account. They’re told when a fund is full and buy the item. Any purchaser can add others.':
    '他们可以动用机构的银行账户。专项资金筹满时会收到通知，并负责购买物品。任何采购员都可以添加其他人。',
  founder: '创始人',
  '{n} purchases': '{n} 次采购',
  'Make founder': '设为创始人',
  'Add a purchaser': '添加采购员',
  '+ Add a purchaser': '+ 添加采购员',
  'Remove {name} as a purchaser?': '移除采购员 {name}？',
  'Make {name} the founder?': '把 {name} 设为创始人？',
  'They can no longer spend from the body’s account. The change shows in its history.':
    '对方将不能再动用该机构的账户。这项更改会显示在它的历史中。',
  'Only the founder removes purchasers. You stay a purchaser.':
    '只有创始人可以移除采购员。你仍然是采购员。',
  'None yet. An approved holding body opens one from its page, and its members look after what it holds.':
    '还没有。获批的持有机构会从自己的页面开启一个，由其成员照管所持有的东西。',
  'You buy for · {n}': '由你采购 · {n}',
  '{n} funds are full and waiting for you': { other: '{n} 笔专项资金已筹满，等你采购' },
  'Nothing to buy right now': '目前没有要买的东西',
  'Payment options': '付款方式',
  '{n} to buy': '{n} 件待购买',
  'Your donations · {n}': '你的捐款 · {n}',
  '{group} · you gave {amount} on {date}': '{group} · 你于 {date} 捐了 {amount}',
  '{amount} back': '退回 {amount}',
  'Only donations you made with your name show here. A private donation’s donor is sealed so only the holding body can read it, for refunds.':
    '这里只显示你署名的捐款。匿名捐款的捐款人信息已加密，只有持有机构能读取，以便退款。',
  'for {space}': '用于 {space}',
  'for me': '给自己用',
  '{n} days late': '超期 {n} 天',
  'Waiting for a vote': '等待投票',
  'Only you see this tab. Groups see what they borrowed only on their own Commons tab.':
    '只有你能看到这个标签页。团体只能在自己的“共有资源”标签页中看到它们借了什么。',
  'Nothing borrowed, bought or given yet. Borrow from the network before buying.':
    '还没有借用、购买或赠予任何东西。买之前，先向网络借。',
  '{n} overdue · {name}': '{n} 件超期 · {name}',
  'Your next requests show this as a flag; nothing is blocked.':
    '你之后的请求会带有这个标记；不会阻止任何事。',
  'Open its hand-over': '打开它的交接记录',
  'With me · {n}': '在我这里 · {n}',
  'Hide past': '隐藏过去的',
  'Show past ({n})': '显示过去的（{n}）',
  'Nothing borrowed right now.': '目前没有借用任何东西。',
  'Waiting for a vote · {n}': '等待投票 · {n}',
  'Search the commons': '搜索共有资源',
  'Search {n} items': '搜索 {n} 件物品',
  'All types': '所有类型',
  Status: '状态',
  'Any group': '任何团体',
  'Nothing held yet. Things join the commons as gifts or through funds, kept by commons management projects.':
    '目前还没有持有任何东西。物品通过赠予或专项资金进入共有资源，由共有资源管理项目保管。',
  'Nothing matches. Try another word or filter.': '没有相符的结果。换个词或筛选条件试试。',
  '{from}–{to} of {n}': '第 {from}–{to} 项，共 {n} 项',
  Previous: '上一页',
  'No funds under way. Any project can start one from its Commons tab.':
    '没有正在进行的专项资金。任何项目都可以从自己的“共有资源”标签页发起。',
  'Where are its things kept?': '它的物品放在哪里？',
  'Search the storage place': '搜索存放地点',
  'It puts the project on the map, with lines to what it lends and gives.':
    '这会把项目放到地图上，并用线条连到它借出和赠予的地方。',
};
