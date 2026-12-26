import type { Entry } from '../languages.ts';

export const part27: Record<string, Entry> = {
  "Pick one of the ways this project's plan allows.": '请从这个项目的计划允许的方式中选择一种。',
  "Only the receiver disputes someone else's tick.": '只有领取者本人可以对别人的勾选提出异议。',
  'Only whoever took a role at this hand-out disputes it.':
    '只有在这次分发中担任角色的人可以提出异议。',
  'Only whoever took a role at this hand-out takes things back.':
    '只有在这次分发中担任角色的人可以收回东西。',
  'Only whoever took a role at this hand-out ticks people off.':
    '只有在这次分发中担任角色的人可以勾选领取者。',
  'That tick is gone.': '那次勾选已经不存在了。',
  'Undo your own tick instead.': '请改为撤销你自己的勾选。',
  'A value is at most {LABEL_MAX} characters.': '一项价值最多 {LABEL_MAX} 个字符。',
  'Importance is between 1 and 10.': '重要程度在 1 到 10 之间。',
  'Join the project to add values.': '加入项目后才能添加价值。',
  'Join the project to rate its values.': '加入项目后才能评价它的价值。',
  "Organizer-controlled events don't use proposal values.": '由组织者管理的活动不使用提案价值。',
  'That value is already listed.': '这项价值已经列出了。',
  "This value hasn't reached your node yet.": '这项价值还没有到达你的节点。',
  'Values can only be added during the proposal phase.': '只能在“提案”阶段添加价值。',
  'Values can only be voted on during the proposal phase.': '只能在“提案”阶段对价值投票。',
  'Write the value first.': '请先写下价值。',
  "A community review found this account is a bot, so it can't vote or propose.":
    '社区审查认定此账户是机器人，因此它不能投票或提议。',
  'A proposal takes this once its plan has made it a project or a service.':
    '提案有了计划、成为项目或服务之后，才能这样做。',
  'Add a reason before submitting this phase change.': '提交这项阶段变更前请填写理由。',
  "Help requests don't take proposals.": '求助请求不接受提案。',
  'Join the project to vote.': '加入项目后才能投票。',
  'Only the creator or co-organizers can manage this organizer-controlled event.':
    '只有创建者或共同组织者可以管理这个由组织者管理的活动。',
  'Only the service creator can update personal service request settings':
    '只有服务创建者可以更新个人服务的请求设置',
  "Personal services don't take proposals.": '个人服务不接受提案。',
  'This project has no charter yet.': '这个项目还没有章程。',
  'This vote has closed.': '这项投票已经结束。',
  "Threads and posts don't take proposals.": '讨论帖和帖子不接受提案。',
  "You've changed this vote as often as you can. Your last vote counts.":
    '你更改这次投票的次数已达上限。以你最后一次投票为准。',
  'At most {MAX_SPACES} spaces at a time.': '一次最多 {MAX_SPACES} 个空间。',
  'Only organizers can invite people to a private event.': '只有组织者可以邀请人参加私密活动。',
  "Organizer-controlled events don't use proposal signals.": '由组织者管理的活动不使用提案信号。',
  "Cannot revoke the event creator's organizer authority.": '不能撤销活动创建者的组织者权限。',
  'Only organizers can {what} organizers.': '只有组织者可以{what}组织者。',
  'Only private events have co-organizers.': '只有私密活动才有共同组织者。',
  'The creator is already an organizer.': '创建者已经是组织者了。',
  "That isn't a project.": '那不是一个项目。',
  'Which project? This space has no charter yet.': '哪个项目？这个空间还没有章程。',
  'A recovery phrase is 32 bytes.': '恢复短语为 32 字节。',
  'Log-in cancelled.': '登录已取消。',
  'The app is waiting for membrane proofs.': '应用正在等待成员证明。',
  'This device already has an account. Sign out first.': '这台设备已经有账户了。请先退出登录。',
  'Choose the port you forwarded (1-65535).': '请选择你转发的端口（1-65535）。',
  'Only the desktop app can help the network this way.': '只有桌面应用可以这样帮助网络。',
  'The address must look like http://203.0.113.5:8787 or https://boot.example.org':
    '地址格式应为 http://203.0.113.5:8787 或 https://boot.example.org',
  "Use the address other people reach, not this computer's own.":
    '请使用其他人能访问的地址，而不是这台电脑自己的地址。',
  "Stripe can't be reached: {e}": '无法连接 Stripe：{e}',
  'Stripe refused the key ({}). It needs read access to Checkout Sessions.':
    'Stripe 拒绝了这个密钥（{}）。它需要 Checkout Sessions 的读取权限。',
  "This build doesn't update itself.": '这个版本不会自行更新。',
  "Update the app from your phone's app store.": '请从手机的应用商店更新。',
  'Accepting requests': '接受请求',
  'Open spots': '空缺名额',
  'Social Production seed': 'Social Production 种子节点',
  'A recovery seed is exactly 32 bytes.': '恢复种子必须正好是 32 字节。',
  'No account with this phrase on this site. Check the words, or use Restore.':
    '这个网站上没有使用此短语的账户。请检查单词，或使用“恢复”。',
  'No account with this recovery phrase on this network.': '这个网络上没有使用此恢复短语的账户。',
  'Sign-in failed: {e}': '登录失败：{e}',
  'The sign-up check expired. Please try again.': '注册验证已过期。请重试。',
  "This passkey isn't registered here. Sign in with your recovery phrase.":
    '这个通行密钥没有在这里注册。请用你的恢复短语登录。',
  'This recovery phrase already has an account. Sign in instead.':
    '这个恢复短语已经有账户了。请直接登录。',
  'Too many sign-in attempts from this network today.': '今天来自这个网络的登录尝试太多。',
  'Too many sign-ups from this network today.': '今天来自这个网络的注册太多。',
  'Please sign in again.': '请重新登录。',
  'Not an agent key.': '这不是代理密钥。',
  'That code has expired or was already used. Ask for a new one.':
    '这个代码已过期或已被使用。请获取新的。',
  'Too many tries from this network today.': '今天来自这个网络的尝试太多。',
  "This account can't be restored: the network holds proof that it was used on two devices at once.":
    '无法恢复这个账户：网络上有证据表明它曾同时在两台设备上使用。',
  "Your account's history is still on its way from the network. Try again in a minute.":
    '你账户的历史仍在从网络传来。请一分钟后再试。',
  'Passkey not accepted: {e}': '通行密钥未被接受：{e}',
  'Sign in to continue.': '登录后继续。',
  "This project isn't on this node yet.": '这个项目还没有到达这个节点。',
  'Too many reads from this address today. Sign in to keep going.':
    '今天来自这个地址的读取太多。登录后即可继续。',
  "The signature doesn't match this account.": '签名与这个账户不符。',
  'This account moved to the desktop app. {how}': '这个账户已移到桌面应用。{how}',
  "This computer's clock is too far off. Check the date and time.":
    '这台电脑的时钟偏差太大。请检查日期和时间。',
  'Too many requests from this network today.': '今天来自这个网络的请求太多。',
  'Use it there, or choose “Use it here instead” if you no longer use it on that computer.':
    '请在那里使用；如果不再在那台电脑上使用，请选择“改为在这里使用”。',
  'Use it there, or log in with your recovery phrase to use it here instead.':
    '请在那里使用，或用你的恢复短语登录，改为在这里使用。',
  'Something new on Social Production': 'Social Production 上有新内容',
  'Read [action]': '阅读',
  'Open [state]': '进行中',
  'Open [access]': '开放',
  'Light [storage]': '轻量',
  'Post [action]': '发布',
  'Telling the network your account is closed…': '正在告知网络你的账户已注销…',
  'This can take a few minutes. Keep the app open.': '这可能需要几分钟。请保持应用打开。',
  'Saving your private chats…': '正在保存你的私密聊天…',
  'Your account is saved. {n} private chats or events haven’t fully reached the other people in them yet. They may need to open the app first.':
    {
      other:
        '你的账户已保存。还有 {n} 个私密聊天或活动没有完整传到其中的其他人那里。他们可能需要先打开应用。',
    },
  'Saving your account to the network…': '正在把你的账户保存到网络…',
  'Signing out removes your account from this device, so other computers need a full copy first. This can take a few minutes. Keep the app open.':
    '退出登录会把你的账户从这台设备上移除，所以要先让其他电脑拥有完整副本。这可能需要几分钟。请保持应用打开。',
  'Others may still see your account': '其他人可能仍会看到你的账户',
  'The network may not know yet that your account is closed. If you sign out now, it may never find out.':
    '网络可能还不知道你的账户已注销。如果现在退出登录，它可能永远不会知道。',
  'You could lose private chats for good': '你可能会永久失去私密聊天',
  'Your account is saved, but this device may hold the only copy of some private chats or events. If you sign out now, what you wrote there may be lost for good.':
    '你的账户已保存，但某些私密聊天或活动的唯一副本可能就在这台设备上。如果现在退出登录，你在其中写的内容可能会永久丢失。',
  'You could lose your account for good': '你可能会永久失去账户',
  'This device may hold the only full copy. If you sign out now, your profile, history and chats may be lost for good. Your 24 words won’t bring them back.':
    '唯一的完整副本可能就在这台设备上。如果现在退出登录，你的个人资料、历史记录和聊天可能会永久丢失。你的 24 个单词也无法找回它们。',
  'Stay signed in': '保持登录',
  productive: '高效',
  'Still loading': '仍在加载',
  'The server has just restarted. This can take about five minutes.':
    '服务器刚刚重启。这可能需要大约五分钟。',
  'A non-profit that legally holds things for the network. It never sells them, and it doesn’t decide how they’re used. The people who use this app organise that together, and anyone can join in.':
    '替网络在法律上持有物品的非营利机构。它从不出售这些物品，也不决定如何使用。这由使用本应用的人一起安排，任何人都可以参与。',
  'None yet. An approved holding body opens one from its page. Anyone can join it and help look after the things.':
    '还没有。获批的持有机构会在自己的页面上开设。任何人都可以加入，一起照看这些物品。',
  'The network is still loading. Try again in a few minutes.': '网络仍在加载。请几分钟后再试。',
  Advanced: '高级',
  'Meeting point in use': '正在使用的汇合点',
  Working: '正常',
  'Not answering': '没有回应',
  'Use a different meeting point first': '优先使用其他汇合点',
  'Starts with https://. Leave it empty to use the built-in list.':
    '以 https:// 开头。留空则使用内置列表。',
  'Only your own things. This computer asks others for the rest.':
    '只保存你自己的内容。其余的由这台电脑向其他电脑索取。',
  'Your own things, plus a share of what’s public. Private chats stay with the people in them.':
    '你自己的内容，加上一部分公开内容。私密聊天只留在参与者那里。',
  'Your own things and all of what’s public, so phones nearby can use this computer. Private chats stay with the people in them.':
    '你自己的内容和全部公开内容，这样附近的手机可以使用这台电脑。私密聊天只留在参与者那里。',
  'You have the newest version.': '你已是最新版本。',
  'How much this computer keeps': '这台电脑保存多少',
  'On now': '已开启',
  'Not working': '未正常工作',
  'Members said yes': '成员已同意',
  'Members are voting': '成员正在投票',
  'There’s no company behind this network. It runs on people’s computers. Here’s how yours can help, easiest first.':
    '这个网络背后没有公司。它运行在大家的电脑上。以下是你的电脑可以帮忙的方式，从最简单的开始。',
  'Leave this app open': '让本应用保持打开',
  'While it’s open, this computer keeps a copy of the public data and shares it with others.':
    '应用打开时，这台电脑会保存一份公开数据并分享给其他人。',
  'This computer only keeps your own things. Choose “A slice” below to share the public data too.':
    '这台电脑只保存你自己的内容。要同时分享公开数据，请在下方选择“一部分”。',
  'Keep more': '保存更多',
  'Choose how much space to give. You’re using {size}.': '选择提供多少空间。你正在使用 {size}。',
  'Choose how much': '选择多少',
  'Be a meeting point': '成为汇合点',
  'New people’s apps need a place to ask “who’s here?”. Yours can be one of those places. Takes some setting up.':
    '新用户的应用需要一个地方询问“有谁在？”。你的电脑可以是其中之一。需要做一些设置。',
  'Set it up': '开始设置',
  'Wake people’s phones': '唤醒大家的手机',
  'Tells a phone that something new arrived while its app is closed. You never see what it is. Members vote on who can do this.':
    '在手机应用关闭时，告诉它有新内容到达。你永远看不到内容是什么。谁可以这样做由成员投票决定。',
};
