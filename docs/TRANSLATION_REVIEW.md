# Translations to check first

Every language except English and Russian was translated by machine (ADR 0166), using the words
agreed in [GLOSSARY.md](GLOSSARY.md). Nobody who speaks them natively has checked them yet.
These 30 strings matter most: a mistake in them could cost someone their account, their money,
their vote or their privacy. If you speak one of these languages, please start here.

To correct one, edit `ui/src/lib/i18n/<code>/` (search for the English), keep every `{slot}`
exactly as it is, run `node scripts/strings.mjs --check`, and correct it here too.

## Spanish (`es`)

### Account and recovery

| English | Translation |
| --- | --- |
| Your recovery phrase is your account | Tu frase de recuperación es tu cuenta |
| Nobody can reset it for you, not even the people who run the seed. Keep it somewhere safe. | Nadie puede restablecerla por ti, ni siquiera quienes mantienen el nodo semilla. Guárdala en un lugar seguro. |
| your account. Write them down and keep them safe: anyone with them can act as you, and without them a lost device means a lost account. | tu cuenta. Escríbelas y guárdalas bien: quien las tenga puede actuar en tu nombre y, sin ellas, perder el dispositivo es perder la cuenta. |
| Next you get 24 words. They are your account; keep them somewhere safe. | A continuación recibes 24 palabras. Son tu cuenta; guárdalas en un lugar seguro. |
| No account with this recovery phrase on this network. Check the words, or create a new account. | No hay ninguna cuenta con esta frase de recuperación en esta red. Revisa las palabras o crea una cuenta nueva. |
| Lost your 24 words and can’t sign in? Without them nobody can act for your account, the people who run the network included. Your posts stay as they are, and your account counts as inactive after 7 days. | ¿Has perdido tus 24 palabras y no puedes entrar? Sin ellas nadie puede actuar por tu cuenta, tampoco quienes mantienen la red. Tus publicaciones se quedan como están y tu cuenta pasa a contar como inactiva a los 7 días. |
| This device stays signed in until you sign out. An account from another site or app comes along — same identity. | Este dispositivo mantiene la sesión hasta que la cierres. Si vienes de otro sitio o app, tu cuenta viene contigo: es la misma identidad. |
| No other node lists it yet, and this computer may hold the only copy. If you sign out now, your profile and history could be lost: your words would bring back an empty account. Wait a few minutes and try again, or sign out anyway. | Ningún otro nodo la tiene todavía, y este ordenador podría tener la única copia. Si cierras sesión ahora, podrías perder tu perfil y tu historial: tus palabras recuperarían una cuenta vacía. Espera unos minutos e inténtalo de nuevo, o cierra sesión de todos modos. |
| Your account is closed for good: nobody, you included, can sign in or post as you again. | Tu cuenta se cierra para siempre: nadie, ni siquiera tú, podrá volver a entrar ni publicar en tu nombre. |
| The seed keeps the keys and private chats it holds for you for {n} days, then deletes them for good. | El nodo semilla conserva {n} días las claves y los chats privados que guarda por ti, y después los borra para siempre. |

### Voting and decisions

| English | Translation |
| --- | --- |
| You voted Yes | Votaste sí |
| A decision needs 66% yes, from enough members to be a fair sample of the group. | Una decisión necesita un 66% de síes, de miembros suficientes para ser una muestra justa del grupo. |
| A decision passes with at least 66% yes among the votes cast, once enough members have voted. How many is enough grows with the group but much more slowly than its size: it is the sample a pollster would need for a confident answer (Cochran’s formula, with a margin of error that tightens as the group grows), and never more than three quarters of the members. Small groups need most of their members; large ones need a representative share. | Una decisión se aprueba con al menos un 66% de síes entre los votos emitidos, cuando han votado miembros suficientes. Cuántos son suficientes crece con el grupo, pero mucho más despacio que su tamaño: es la muestra que necesitaría una encuesta para dar una respuesta fiable (la fórmula de Cochran, con un margen de error que se estrecha a medida que crece el grupo), y nunca más de tres cuartas partes de los miembros. Los grupos pequeños necesitan a la mayoría de sus miembros; los grandes, a una parte representativa. |
| Votes are final once cast. A vote counts unless the voter’s account had been found to be a bot when the proposal was made, and anyone can challenge a count that left eligible members out. | Los votos son definitivos. Un voto cuenta salvo que la cuenta ya se hubiera declarado bot cuando se hizo la propuesta, y cualquiera puede impugnar un recuento que dejó fuera a miembros con derecho a voto. |
| Members vote. Proposing counts as your Yes. | Votan los miembros. Proponer cuenta como tu sí. |
| Every account can join projects, talk, help and vote straight away. Full member is a label for accounts that two full members vouched for (or that stayed active for 30 days); the only extra it brings is marking accounts as bots. A full member can mark an account they believe is a bot; three marks open a public review, and if 66% of the voters agree, the account is paused and its votes stop counting. | Cualquier cuenta puede unirse a proyectos, conversar, ayudar y votar desde el principio. Miembro pleno es una etiqueta para cuentas avaladas por dos miembros plenos (o activas durante 30 días); lo único que añade es poder marcar cuentas como bots. Un miembro pleno puede marcar una cuenta que cree que es un bot; tres marcas abren una revisión pública y, si el 66% de quienes votan está de acuerdo, la cuenta queda en pausa y sus votos dejan de contar. |

### Money

| English | Translation |
| --- | --- |
| Straight to {body}’s own bank account (by card through Stripe, or by bank transfer), never to the network. It counts on the bar once it’s confirmed. If the fund misses {date}, you get it all back. It can only be spent on {title}. | Directamente a la cuenta bancaria de {body} (con tarjeta por Stripe o por transferencia), nunca a la red. Cuenta en la barra cuando se confirma. Si el fondo no llega antes del {date}, lo recuperas todo. Solo se puede gastar en {title}. |
| Straight to {body}’s own account, never to the network. It counts on the bar once its purchasers record it. If the fund misses {date}, you get it all back. It can only be spent on {title}. | Directamente a la cuenta de {body}, nunca a la red. Cuenta en la barra cuando sus responsables de compras lo registran. Si el fondo no llega antes del {date}, lo recuperas todo. Solo se puede gastar en {title}. |
| Fund money is spent only on its item, or returned to donors. | El dinero de un fondo se gasta solo en su artículo o se devuelve a los donantes. |
| Misses the deadline: everyone is refunded. Price goes up: members vote to enlarge it. Price goes down: members vote to refund the last donors or move the difference to another fund. | Si no llega a tiempo, se devuelve el dinero a todos. Si sube el precio, los miembros votan ampliar el fondo. Si baja, votan devolver el dinero a los últimos donantes o pasar la diferencia a otro fondo. |
| Money goes straight to the body’s own account. Its purchasers record each payment. | El dinero va directamente a la cuenta de la entidad. Sus responsables de compras registran cada pago. |
| People donate straight into {holder}’s account. The bar only counts confirmed money. | La gente dona directamente a la cuenta de {holder}. La barra solo cuenta el dinero confirmado. |
| Pay {amount} to {body} | Pagar {amount} a {body} |

### Privacy and safety

| English | Translation |
| --- | --- |
| On an open network anyone can read what’s public, so they can still see your public posts and spaces. Blocking keeps them out of your feed and your messages. | En una red abierta cualquiera puede leer lo público, así que podrá seguir viendo tus publicaciones y espacios públicos. Bloquear quita a esa persona de tu inicio y de tus mensajes. |
| Your profile and follows are public to everyone on the network. Approval decides whose follow counts; the hide switches decide what the app shows to whom. Everyone on the network can still reach it; the app just doesn't show it. | Tu perfil y a quién sigues son públicos para toda la red. La aprobación decide qué seguidores cuentan; los interruptores de ocultar deciden qué enseña la app y a quién. Cualquiera en la red puede llegar a ello igualmente; la app solo deja de mostrarlo. |
| Anyone will be able to find, read and join it: its details, plans, updates, history and chat. It can then use the network's public means of production and the commons. Members vote on it like any edit (66%). A public proposal can never become private again. | Cualquiera podrá encontrarlo, leerlo y unirse: sus detalles, planes, novedades, historial y chat. Podrá usar los medios de producción públicos de la red y los bienes comunes. Los miembros lo votan como cualquier edición (66%). Una propuesta pública nunca puede volver a ser privada. |
| Posts, votes and spaces are copied across many people’s devices and can’t be fully deleted. Private chats stay with their members. | Las publicaciones, los votos y los espacios se copian en los dispositivos de muchas personas y no se pueden borrar del todo. Los chats privados se quedan con sus miembros. |
| Off: a notification only says something is new, so your lock screen stays private. | Desactivado: la notificación solo dice que hay algo nuevo, así tu pantalla de bloqueo no revela nada. |
| Threats, harassment, hate, sharing someone's private details, or anything that puts someone in danger. | Amenazas, acoso, odio, difundir datos privados de alguien o cualquier cosa que ponga a una persona en peligro. |
| Members now review it. If they agree, it's hidden for everyone and the author is told why. Until then it carries an "Under review" label. | Ahora lo revisan los miembros. Si están de acuerdo, se oculta para todos y se explica el motivo a quien lo escribió. Hasta entonces lleva la etiqueta «En revisión». |

## Mandarin (Simplified Chinese) (`zh`)

### Account and recovery

| English | Translation |
| --- | --- |
| Your recovery phrase is your account | 你的恢复短语就是你的账户 |
| Nobody can reset it for you, not even the people who run the seed. Keep it somewhere safe. | 没有人能替你重置，运行种子节点的人也不行。请把它保存在安全的地方。 |
| your account. Write them down and keep them safe: anyone with them can act as you, and without them a lost device means a lost account. | 你的账户。请写下来并妥善保管：谁拿到它们，谁就能以你的身份行事；没有它们，丢了设备就等于丢了账户。 |
| Next you get 24 words. They are your account; keep them somewhere safe. | 接下来你会得到 24 个单词。它们就是你的账户，请保存在安全的地方。 |
| No account with this recovery phrase on this network. Check the words, or create a new account. | 这个网络上没有使用此恢复短语的账户。请检查单词，或创建新账户。 |
| Lost your 24 words and can’t sign in? Without them nobody can act for your account, the people who run the network included. Your posts stay as they are, and your account counts as inactive after 7 days. | 丢了 24 个单词，无法登录？没有它们，谁都无法操作你的账户，包括运行网络的人。你的帖子会保持原样，7 天后你的账户会被视为不活跃。 |
| This device stays signed in until you sign out. An account from another site or app comes along — same identity. | 这台设备会保持登录，直到你退出。来自其他网站或应用的账户也能一起过来，身份不变。 |
| No other node lists it yet, and this computer may hold the only copy. If you sign out now, your profile and history could be lost: your words would bring back an empty account. Wait a few minutes and try again, or sign out anyway. | 还没有其他节点列出它，这台电脑上可能是唯一的一份。如果现在退出登录，你的个人资料和历史可能会丢失：用你的单词只能找回一个空账户。请等几分钟再试，或者仍然退出。 |
| Your account is closed for good: nobody, you included, can sign in or post as you again. | 你的账户将永久关闭：包括你在内，谁都无法再以你的身份登录或发帖。 |
| The seed keeps the keys and private chats it holds for you for {n} days, then deletes them for good. | 种子节点替你保管的密钥和私密聊天会再保留 {n} 天，之后永久删除。 |

### Voting and decisions

| English | Translation |
| --- | --- |
| You voted Yes | 你投了赞成票 |
| A decision needs 66% yes, from enough members to be a fair sample of the group. | 一项决定需要 66% 赞成，而且投票的成员要足够多，能公正地代表整个群体。 |
| A decision passes with at least 66% yes among the votes cast, once enough members have voted. How many is enough grows with the group but much more slowly than its size: it is the sample a pollster would need for a confident answer (Cochran’s formula, with a margin of error that tightens as the group grows), and never more than three quarters of the members. Small groups need most of their members; large ones need a representative share. | 当足够多的成员投了票，并且至少 66% 赞成时，决定就通过。多少才算足够，会随群体变大而增加，但比人数增长慢得多：它相当于民意调查为得到可靠答案所需的样本（科克伦公式，误差范围随群体变大而收紧），并且从不超过成员的四分之三。小群体需要大多数成员；大群体需要有代表性的一部分。 |
| Votes are final once cast. A vote counts unless the voter’s account had been found to be a bot when the proposal was made, and anyone can challenge a count that left eligible members out. | 投票后不能更改。除非提案提出时投票者的账户已被认定为机器人，否则投票都会计入；如果统计遗漏了符合条件的成员，谁都可以提出质疑。 |
| Members vote. Proposing counts as your Yes. | 由成员投票。提议即算作你的赞成票。 |
| Every account can join projects, talk, help and vote straight away. Full member is a label for accounts that two full members vouched for (or that stayed active for 30 days); the only extra it brings is marking accounts as bots. A full member can mark an account they believe is a bot; three marks open a public review, and if 66% of the voters agree, the account is paused and its votes stop counting. | 每个账户都可以立即加入项目、交流、帮忙和投票。“正式成员”是对账户的称呼：由两位正式成员担保，或连续活跃 30 天即可获得；它唯一多出的权利是把账户标记为机器人。正式成员可以标记他们认为是机器人的账户；三个标记会开启公开审查，如果 66% 的投票者同意，该账户会被暂停，其投票不再计入。 |

### Money

| English | Translation |
| --- | --- |
| Straight to {body}’s own bank account (by card through Stripe, or by bank transfer), never to the network. It counts on the bar once it’s confirmed. If the fund misses {date}, you get it all back. It can only be spent on {title}. | 直接进入 {body} 自己的银行账户（通过 Stripe 刷卡或银行转账），绝不经过网络。确认后计入进度条。如果到 {date} 没筹满，会全额退还给你。这笔钱只能用于 {title}。 |
| Straight to {body}’s own account, never to the network. It counts on the bar once its purchasers record it. If the fund misses {date}, you get it all back. It can only be spent on {title}. | 直接进入 {body} 自己的账户，绝不经过网络。采购员登记后计入进度条。如果到 {date} 没筹满，会全额退还给你。这笔钱只能用于 {title}。 |
| Fund money is spent only on its item, or returned to donors. | 专项资金只能用于指定的物品，否则退还给捐款人。 |
| Misses the deadline: everyone is refunded. Price goes up: members vote to enlarge it. Price goes down: members vote to refund the last donors or move the difference to another fund. | 没赶上截止日期：全额退还给所有人。价格上涨：成员投票提高目标。价格下降：成员投票决定退还最后的捐款人，或把差额转给另一笔专项资金。 |
| Money goes straight to the body’s own account. Its purchasers record each payment. | 钱直接进入该机构自己的账户。由它的采购员登记每笔付款。 |
| People donate straight into {holder}’s account. The bar only counts confirmed money. | 大家直接捐到 {holder} 的账户。进度条只计算已确认的钱。 |
| Pay {amount} to {body} | 向 {body} 支付 {amount} |

### Privacy and safety

| English | Translation |
| --- | --- |
| On an open network anyone can read what’s public, so they can still see your public posts and spaces. Blocking keeps them out of your feed and your messages. | 在开放的网络上，谁都能读到公开的内容，所以对方仍能看到你的公开帖子和空间。屏蔽只是让对方不再出现在你的动态和消息中。 |
| Your profile and follows are public to everyone on the network. Approval decides whose follow counts; the hide switches decide what the app shows to whom. Everyone on the network can still reach it; the app just doesn't show it. | 你的个人资料和关注对网络上的所有人公开。审批决定谁的关注有效；隐藏开关决定应用向谁显示什么。网络上的所有人仍然可以获取到这些内容，应用只是不显示。 |
| Anyone will be able to find, read and join it: its details, plans, updates, history and chat. It can then use the network's public means of production and the commons. Members vote on it like any edit (66%). A public proposal can never become private again. | 谁都可以找到、阅读并加入它：包括详情、计划、动态、历史和聊天。之后它可以使用网络的公共生产资料和共有资源。成员会像对待其他修改一样投票（66%）。公开的提案永远不能再变回私密。 |
| Posts, votes and spaces are copied across many people’s devices and can’t be fully deleted. Private chats stay with their members. | 帖子、投票和空间会复制到许多人的设备上，无法彻底删除。私密聊天只留在参与者那里。 |
| Off: a notification only says something is new, so your lock screen stays private. | 关闭后：通知只说有新内容，锁屏上不会泄露隐私。 |
| Threats, harassment, hate, sharing someone's private details, or anything that puts someone in danger. | 威胁、骚扰、仇恨、泄露他人隐私，或任何使人陷入危险的内容。 |
| Members now review it. If they agree, it's hidden for everyone and the author is told why. Until then it carries an "Under review" label. | 现在由成员审查。如果他们同意，内容会对所有人隐藏，并告知作者原因。在那之前会带有“审查中”标签。 |
