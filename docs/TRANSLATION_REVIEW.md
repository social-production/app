# The translations that matter most

Every language except English and Russian was translated by machine (ADR 0166), using the words
agreed in [GLOSSARY.md](GLOSSARY.md). No native speaker has checked them; the owner
decided on 23 Dec 2026 that they may go live without that. These 30 strings matter most: a mistake in them could cost someone their account, their money,
their vote or their privacy. If you speak one of these languages, corrections are welcome: start here.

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
| No other node lists it yet, and this computer may hold the only copy. If you sign out now, your profile and history could be lost: your words would bring back an empty account. Wait a few minutes and try again, or sign out anyway. | Ningún otro nodo la tiene todavía, y esta computadora podría tener la única copia. Si cierras sesión ahora, podrías perder tu perfil y tu historial: tus palabras recuperarían una cuenta vacía. Espera unos minutos e inténtalo de nuevo, o cierra sesión de todos modos. |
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

## French (`fr`)

### Account and recovery

| English | Translation |
| --- | --- |
| Your recovery phrase is your account | Votre phrase de récupération est votre compte |
| Nobody can reset it for you, not even the people who run the seed. Keep it somewhere safe. | Personne ne peut la réinitialiser pour vous, pas même les gens qui gèrent le nœud de départ. Gardez-la en lieu sûr. |
| your account. Write them down and keep them safe: anyone with them can act as you, and without them a lost device means a lost account. | votre compte. Notez-les et gardez-les en lieu sûr : toute personne qui les a peut agir à votre place, et sans eux, un appareil perdu veut dire un compte perdu. |
| Next you get 24 words. They are your account; keep them somewhere safe. | Vous recevrez ensuite 24 mots. Ils sont votre compte ; gardez-les en lieu sûr. |
| No account with this recovery phrase on this network. Check the words, or create a new account. | Aucun compte avec cette phrase de récupération sur ce réseau. Vérifiez les mots ou créez un nouveau compte. |
| Lost your 24 words and can’t sign in? Without them nobody can act for your account, the people who run the network included. Your posts stay as they are, and your account counts as inactive after 7 days. | Vous avez perdu vos 24 mots et ne pouvez pas vous connecter ? Sans eux, personne ne peut agir pour votre compte, pas même les gens qui gèrent le réseau. Vos publications restent telles quelles, et votre compte est considéré comme inactif après 7 jours. |
| This device stays signed in until you sign out. An account from another site or app comes along — same identity. | Cet appareil reste connecté jusqu’à ce que vous vous déconnectiez. Un compte d’un autre site ou d’une autre application vous suit : même identité. |
| No other node lists it yet, and this computer may hold the only copy. If you sign out now, your profile and history could be lost: your words would bring back an empty account. Wait a few minutes and try again, or sign out anyway. | Aucun autre nœud ne le connaît encore, et cet ordinateur a peut-être la seule copie. Si vous vous déconnectez maintenant, votre profil et votre historique pourraient être perdus : vos mots feraient revenir un compte vide. Attendez quelques minutes et réessayez, ou déconnectez-vous quand même. |
| Your account is closed for good: nobody, you included, can sign in or post as you again. | Votre compte est fermé définitivement : personne, pas même vous, ne peut plus s’y connecter ni publier en votre nom. |
| The seed keeps the keys and private chats it holds for you for {n} days, then deletes them for good. | Le nœud de départ garde pendant {n} jours les clés et les conversations privées qu’il conserve pour vous, puis les supprime définitivement. |

### Voting and decisions

| English | Translation |
| --- | --- |
| You voted Yes | Vous avez voté Oui |
| A decision needs 66% yes, from enough members to be a fair sample of the group. | Une décision demande 66 % de oui, d’assez de membres pour représenter équitablement le groupe. |
| A decision passes with at least 66% yes among the votes cast, once enough members have voted. How many is enough grows with the group but much more slowly than its size: it is the sample a pollster would need for a confident answer (Cochran’s formula, with a margin of error that tightens as the group grows), and never more than three quarters of the members. Small groups need most of their members; large ones need a representative share. | Une décision est adoptée avec au moins 66 % de oui parmi les votes exprimés, une fois qu’assez de membres ont voté. Ce nombre augmente avec le groupe, mais bien plus lentement que sa taille : c’est l’échantillon qu’il faudrait à un institut de sondage pour une réponse fiable (formule de Cochran, avec une marge d’erreur qui se resserre quand le groupe grandit), et jamais plus des trois quarts des membres. Les petits groupes ont besoin de la plupart de leurs membres ; les grands, d’une part représentative. |
| Votes are final once cast. A vote counts unless the voter’s account had been found to be a bot when the proposal was made, and anyone can challenge a count that left eligible members out. | Les votes sont définitifs une fois exprimés. Un vote compte sauf si le compte avait déjà été reconnu comme bot au moment de la proposition, et tout le monde peut contester un décompte qui a oublié des membres éligibles. |
| Members vote. Proposing counts as your Yes. | Les membres votent. Proposer compte comme votre Oui. |
| Every account can join projects, talk, help and vote straight away. Full member is a label for accounts that two full members vouched for (or that stayed active for 30 days); the only extra it brings is marking accounts as bots. A full member can mark an account they believe is a bot; three marks open a public review, and if 66% of the voters agree, the account is paused and its votes stop counting. | Chaque compte peut tout de suite rejoindre des projets, discuter, aider et voter. Membre à part entière désigne les comptes que deux membres à part entière ont parrainés (ou restés actifs pendant 30 jours) ; la seule chose en plus est de pouvoir marquer des comptes comme bots. Un membre à part entière peut marquer un compte qu’il pense être un bot ; trois marques ouvrent un examen public, et si 66 % des votes le confirment, le compte est mis en pause et ses votes ne comptent plus. |

### Money

| English | Translation |
| --- | --- |
| Straight to {body}’s own bank account (by card through Stripe, or by bank transfer), never to the network. It counts on the bar once it’s confirmed. If the fund misses {date}, you get it all back. It can only be spent on {title}. | Directement sur le compte bancaire de {body} (par carte via Stripe, ou par virement), jamais au réseau. Votre don compte dans la barre une fois confirmé. Si la cagnotte n’aboutit pas pour le {date}, vous récupérez tout. L’argent ne peut servir qu’à ceci : {title}. |
| Straight to {body}’s own account, never to the network. It counts on the bar once its purchasers record it. If the fund misses {date}, you get it all back. It can only be spent on {title}. | Directement sur le compte de {body}, jamais au réseau. Votre don compte dans la barre une fois enregistré par ses responsables des achats. Si la cagnotte n’aboutit pas pour le {date}, vous récupérez tout. L’argent ne peut servir qu’à ceci : {title}. |
| Fund money is spent only on its item, or returned to donors. | L’argent d’une cagnotte est dépensé uniquement pour son objet, ou rendu aux personnes qui ont donné. |
| Misses the deadline: everyone is refunded. Price goes up: members vote to enlarge it. Price goes down: members vote to refund the last donors or move the difference to another fund. | Si la date limite est manquée : tout le monde est remboursé. Si le prix monte : les membres votent pour augmenter la cagnotte. Si le prix baisse : les membres votent pour rembourser les derniers dons ou verser la différence à une autre cagnotte. |
| Money goes straight to the body’s own account. Its purchasers record each payment. | L’argent va directement sur le compte de l’organisme. Ses responsables des achats enregistrent chaque paiement. |
| People donate straight into {holder}’s account. The bar only counts confirmed money. | Les gens donnent directement sur le compte de {holder}. La barre ne compte que l’argent confirmé. |
| Pay {amount} to {body} | Payer {amount} à {body} |

### Privacy and safety

| English | Translation |
| --- | --- |
| On an open network anyone can read what’s public, so they can still see your public posts and spaces. Blocking keeps them out of your feed and your messages. | Sur un réseau ouvert, tout le monde peut lire ce qui est public : cette personne peut donc toujours voir vos publications et espaces publics. Le blocage la tient à l’écart de votre fil et de vos messages. |
| Your profile and follows are public to everyone on the network. Approval decides whose follow counts; the hide switches decide what the app shows to whom. Everyone on the network can still reach it; the app just doesn't show it. | Votre profil et vos abonnements sont publics pour tout le réseau. L’approbation décide quels abonnements comptent ; les options de masquage décident ce que l’application montre et à qui. Tout le monde sur le réseau peut quand même y accéder ; l’application ne l’affiche simplement pas. |
| Anyone will be able to find, read and join it: its details, plans, updates, history and chat. It can then use the network's public means of production and the commons. Members vote on it like any edit (66%). A public proposal can never become private again. | Tout le monde pourra trouver, lire et rejoindre cette proposition : ses détails, plans, actualités, historique et chat. Elle pourra alors utiliser les moyens de production publics du réseau et les communs. Les membres votent comme pour toute modification (66 %). Une proposition publique ne peut plus jamais redevenir privée. |
| Posts, votes and spaces are copied across many people’s devices and can’t be fully deleted. Private chats stay with their members. | Les publications, les votes et les espaces sont copiés sur les appareils de nombreuses personnes et ne peuvent pas être entièrement supprimés. Les conversations privées restent chez leurs membres. |
| Off: a notification only says something is new, so your lock screen stays private. | Désactivé : une notification dit seulement qu’il y a du nouveau, et votre écran verrouillé reste privé. |
| Threats, harassment, hate, sharing someone's private details, or anything that puts someone in danger. | Menaces, harcèlement, haine, partage d’informations privées de quelqu’un, ou tout ce qui met une personne en danger. |
| Members now review it. If they agree, it's hidden for everyone and the author is told why. Until then it carries an "Under review" label. | Les membres l’examinent maintenant. S’ils sont d’accord, c’est masqué pour tout le monde et la personne qui l’a écrit en connaît la raison. D’ici là, la mention « En cours d’examen » est affichée. |

## Hindi (`hi`)

### Account and recovery

| English | Translation |
| --- | --- |
| Your recovery phrase is your account | आपका रिकवरी वाक्यांश ही आपका अकाउंट है |
| Nobody can reset it for you, not even the people who run the seed. Keep it somewhere safe. | इसे आपके लिए कोई रीसेट नहीं कर सकता, सीड चलाने वाले भी नहीं। इसे किसी सुरक्षित जगह रखें। |
| your account. Write them down and keep them safe: anyone with them can act as you, and without them a lost device means a lost account. | आपका अकाउंट हैं। इन्हें लिख लें और सुरक्षित रखें: जिसके पास ये हों, वह आपके नाम से कुछ भी कर सकता है, और इनके बिना डिवाइस खोने का मतलब है अकाउंट खोना। |
| Next you get 24 words. They are your account; keep them somewhere safe. | अब आपको 24 शब्द मिलेंगे। वही आपका अकाउंट हैं; उन्हें किसी सुरक्षित जगह रखें। |
| No account with this recovery phrase on this network. Check the words, or create a new account. | इस नेटवर्क पर इस रिकवरी वाक्यांश का कोई अकाउंट नहीं है। शब्द जाँचें, या नया अकाउंट बनाएँ। |
| Lost your 24 words and can’t sign in? Without them nobody can act for your account, the people who run the network included. Your posts stay as they are, and your account counts as inactive after 7 days. | 24 शब्द खो गए और साइन इन नहीं हो पा रहा? उनके बिना आपके अकाउंट से कोई कुछ नहीं कर सकता, नेटवर्क चलाने वाले भी नहीं। आपकी पोस्ट जैसी हैं वैसी ही रहती हैं, और 7 दिन बाद आपका अकाउंट असक्रिय गिना जाता है। |
| This device stays signed in until you sign out. An account from another site or app comes along — same identity. | साइन आउट करने तक इस डिवाइस पर साइन इन बना रहता है। किसी दूसरी साइट या ऐप का अकाउंट भी साथ आ जाता है — पहचान वही रहती है। |
| No other node lists it yet, and this computer may hold the only copy. If you sign out now, your profile and history could be lost: your words would bring back an empty account. Wait a few minutes and try again, or sign out anyway. | अभी किसी और नोड की सूची में यह नहीं है, और हो सकता है इसकी अकेली कॉपी इसी कंप्यूटर पर हो। अभी साइन आउट करने पर आपकी प्रोफ़ाइल और इतिहास खो सकते हैं: आपके शब्दों से एक खाली अकाउंट वापस आएगा। कुछ मिनट रुककर फिर कोशिश करें, या फिर भी साइन आउट करें। |
| Your account is closed for good: nobody, you included, can sign in or post as you again. | आपका अकाउंट हमेशा के लिए बंद हो जाएगा: कोई भी, आप भी नहीं, दोबारा आपके नाम से साइन इन या पोस्ट नहीं कर पाएगा। |
| The seed keeps the keys and private chats it holds for you for {n} days, then deletes them for good. | सीड के पास आपकी जो कुंजियाँ और निजी चैट रखी हैं, वे {n} दिन तक रहेंगी, फिर हमेशा के लिए डिलीट हो जाएँगी। |

### Voting and decisions

| English | Translation |
| --- | --- |
| You voted Yes | आपने हाँ का वोट दिया |
| A decision needs 66% yes, from enough members to be a fair sample of the group. | फ़ैसले के लिए 66% हाँ चाहिए, और इतने सदस्यों के वोट कि वे समूह का सही नमूना हों। |
| A decision passes with at least 66% yes among the votes cast, once enough members have voted. How many is enough grows with the group but much more slowly than its size: it is the sample a pollster would need for a confident answer (Cochran’s formula, with a margin of error that tightens as the group grows), and never more than three quarters of the members. Small groups need most of their members; large ones need a representative share. | फ़ैसला तब पास होता है जब काफ़ी सदस्य वोट दे चुके हों और पड़े हुए वोटों में कम से कम 66% हाँ हों। कितने काफ़ी हैं, यह संख्या समूह के साथ बढ़ती है, पर उसके आकार से बहुत धीमे: यह उतना ही नमूना है जितना किसी सर्वेक्षक को भरोसेमंद जवाब के लिए चाहिए (कोक्रन का सूत्र, जिसमें समूह बढ़ने के साथ त्रुटि की गुंजाइश घटती है), और कभी भी तीन-चौथाई सदस्यों से ज़्यादा नहीं। छोटे समूहों को अपने ज़्यादातर सदस्य चाहिए; बड़े समूहों को एक प्रतिनिधि हिस्सा। |
| Votes are final once cast. A vote counts unless the voter’s account had been found to be a bot when the proposal was made, and anyone can challenge a count that left eligible members out. | वोट देने के बाद उसे बदला नहीं जा सकता। वोट गिना जाता है, जब तक कि प्रस्ताव बनने के समय वोट देने वाले का अकाउंट बॉट न पाया जा चुका हो, और जिस गिनती में योग्य सदस्य छूट गए हों, उसे कोई भी चुनौती दे सकता है। |
| Members vote. Proposing counts as your Yes. | सदस्य वोट देते हैं। प्रस्ताव देना आपकी हाँ माना जाता है। |
| Every account can join projects, talk, help and vote straight away. Full member is a label for accounts that two full members vouched for (or that stayed active for 30 days); the only extra it brings is marking accounts as bots. A full member can mark an account they believe is a bot; three marks open a public review, and if 66% of the voters agree, the account is paused and its votes stop counting. | हर अकाउंट तुरंत प्रोजेक्ट से जुड़ सकता है, बात कर सकता है, मदद कर सकता है और वोट दे सकता है। “पूर्ण सदस्य” उन अकाउंट का लेबल है जिन पर दो पूर्ण सदस्यों ने भरोसा जताया हो (या जो 30 दिन सक्रिय रहे हों); इससे सिर्फ़ एक चीज़ और मिलती है, अकाउंट पर बॉट का निशान लगाना। पूर्ण सदस्य उस अकाउंट पर निशान लगा सकता है जिसे वह बॉट मानता हो; तीन निशान लगने पर सार्वजनिक जाँच शुरू होती है, और अगर वोट देने वालों में 66% सहमत हों, तो अकाउंट रोक दिया जाता है और उसके वोट गिने जाना बंद हो जाते हैं। |

### Money

| English | Translation |
| --- | --- |
| Straight to {body}’s own bank account (by card through Stripe, or by bank transfer), never to the network. It counts on the bar once it’s confirmed. If the fund misses {date}, you get it all back. It can only be spent on {title}. | सीधे {body} के अपने बैंक खाते में (Stripe से कार्ड द्वारा, या बैंक ट्रांसफ़र से), नेटवर्क को कभी नहीं। पुष्टि होते ही यह बार में गिना जाता है। अगर कोष {date} तक पूरा नहीं हुआ, तो आपको पूरा पैसा वापस मिलेगा। इसे सिर्फ़ {title} पर खर्च किया जा सकता है। |
| Straight to {body}’s own account, never to the network. It counts on the bar once its purchasers record it. If the fund misses {date}, you get it all back. It can only be spent on {title}. | सीधे {body} के अपने खाते में, नेटवर्क को कभी नहीं। इसके खरीदारों के दर्ज करते ही यह बार में गिना जाता है। अगर कोष {date} तक पूरा नहीं हुआ, तो आपको पूरा पैसा वापस मिलेगा। इसे सिर्फ़ {title} पर खर्च किया जा सकता है। |
| Fund money is spent only on its item, or returned to donors. | कोष का पैसा सिर्फ़ उसी चीज़ पर खर्च होता है, या दाताओं को लौटा दिया जाता है। |
| Misses the deadline: everyone is refunded. Price goes up: members vote to enlarge it. Price goes down: members vote to refund the last donors or move the difference to another fund. | आखिरी तारीख निकल जाए: सबको रिफ़ंड मिलता है। कीमत बढ़े: कोष बढ़ाने पर सदस्य वोट देते हैं। कीमत घटे: आखिरी दाताओं को रिफ़ंड देने या बचा पैसा किसी दूसरे कोष में डालने पर सदस्य वोट देते हैं। |
| Money goes straight to the body’s own account. Its purchasers record each payment. | पैसा सीधे संस्था के अपने खाते में जाता है। हर भुगतान इसके खरीदार दर्ज करते हैं। |
| People donate straight into {holder}’s account. The bar only counts confirmed money. | लोग सीधे {holder} के खाते में दान देते हैं। बार में सिर्फ़ पुष्टि हो चुका पैसा गिना जाता है। |
| Pay {amount} to {body} | {body} को {amount} का भुगतान करें |

### Privacy and safety

| English | Translation |
| --- | --- |
| On an open network anyone can read what’s public, so they can still see your public posts and spaces. Blocking keeps them out of your feed and your messages. | खुले नेटवर्क पर जो सार्वजनिक है उसे कोई भी पढ़ सकता है, इसलिए वे आपकी सार्वजनिक पोस्ट और स्पेस फिर भी देख सकते हैं। ब्लॉक करने से वे आपके फ़ीड और मैसेज से दूर रहते हैं। |
| Your profile and follows are public to everyone on the network. Approval decides whose follow counts; the hide switches decide what the app shows to whom. Everyone on the network can still reach it; the app just doesn't show it. | आपकी प्रोफ़ाइल और फ़ॉलो नेटवर्क पर सबके लिए सार्वजनिक हैं। मंज़ूरी तय करती है कि किसका फ़ॉलो गिना जाए; छिपाने वाले स्विच तय करते हैं कि ऐप किसे क्या दिखाए। नेटवर्क पर हर कोई फिर भी इस तक पहुँच सकता है; ऐप बस इसे दिखाता नहीं। |
| Anyone will be able to find, read and join it: its details, plans, updates, history and chat. It can then use the network's public means of production and the commons. Members vote on it like any edit (66%). A public proposal can never become private again. | कोई भी इसे ढूँढ, पढ़ और इससे जुड़ सकेगा: इसकी जानकारी, योजनाएँ, अपडेट, इतिहास और चैट। तब यह नेटवर्क के सार्वजनिक उत्पादन के साधनों और साझा संपत्ति का इस्तेमाल कर सकेगा। किसी भी बदलाव की तरह सदस्य इस पर वोट देते हैं (66%)। सार्वजनिक प्रस्ताव फिर कभी निजी नहीं हो सकता। |
| Posts, votes and spaces are copied across many people’s devices and can’t be fully deleted. Private chats stay with their members. | पोस्ट, वोट और स्पेस की कॉपी बहुत-से लोगों के डिवाइस पर रहती हैं और उन्हें पूरी तरह डिलीट नहीं किया जा सकता। निजी चैट अपने सदस्यों के पास रहती हैं। |
| Off: a notification only says something is new, so your lock screen stays private. | बंद: सूचना सिर्फ़ बताती है कि कुछ नया है, ताकि आपकी लॉक स्क्रीन निजी रहे। |
| Threats, harassment, hate, sharing someone's private details, or anything that puts someone in danger. | धमकी, उत्पीड़न, नफ़रत, किसी की निजी जानकारी फैलाना, या ऐसी कोई भी चीज़ जो किसी को खतरे में डाले। |
| Members now review it. If they agree, it's hidden for everyone and the author is told why. Until then it carries an "Under review" label. | अब सदस्य इसे परखेंगे। अगर वे सहमत हुए, तो यह सबके लिए छिप जाएगा और लिखने वाले को वजह बताई जाएगी। तब तक इस पर “जाँच जारी” का लेबल रहेगा। |

## Portuguese (Brazil) (`pt`)

### Account and recovery

| English | Translation |
| --- | --- |
| Your recovery phrase is your account | Sua frase de recuperação é a sua conta |
| Nobody can reset it for you, not even the people who run the seed. Keep it somewhere safe. | Ninguém pode redefini-la para você, nem mesmo quem opera a semente. Guarde-a em um lugar seguro. |
| your account. Write them down and keep them safe: anyone with them can act as you, and without them a lost device means a lost account. | a sua conta. Anote-as e guarde-as em segurança: quem as tiver pode agir como você e, sem elas, perder o dispositivo é perder a conta. |
| Next you get 24 words. They are your account; keep them somewhere safe. | Agora você recebe 24 palavras. Elas são a sua conta; guarde-as em um lugar seguro. |
| No account with this recovery phrase on this network. Check the words, or create a new account. | Nenhuma conta com esta frase de recuperação nesta rede. Confira as palavras ou crie uma conta nova. |
| Lost your 24 words and can’t sign in? Without them nobody can act for your account, the people who run the network included. Your posts stay as they are, and your account counts as inactive after 7 days. | Perdeu suas 24 palavras e não consegue entrar? Sem elas ninguém pode agir pela sua conta, nem mesmo quem opera a rede. Suas publicações ficam como estão, e sua conta conta como inativa após 7 dias. |
| This device stays signed in until you sign out. An account from another site or app comes along — same identity. | Este dispositivo continua conectado até você sair da conta. Uma conta de outro site ou app vem junto, com a mesma identidade. |
| No other node lists it yet, and this computer may hold the only copy. If you sign out now, your profile and history could be lost: your words would bring back an empty account. Wait a few minutes and try again, or sign out anyway. | Nenhum outro nó a lista ainda, e este computador pode ter a única cópia. Se você sair da conta agora, seu perfil e seu histórico podem ser perdidos: suas palavras trariam de volta uma conta vazia. Espere alguns minutos e tente de novo, ou saia mesmo assim. |
| Your account is closed for good: nobody, you included, can sign in or post as you again. | Sua conta é encerrada para sempre: ninguém, nem você, pode voltar a entrar ou publicar em seu nome. |
| The seed keeps the keys and private chats it holds for you for {n} days, then deletes them for good. | O nó semente mantém por {n} dias as chaves e os chats privados que guarda para você e depois os apaga para sempre. |

### Voting and decisions

| English | Translation |
| --- | --- |
| You voted Yes | Você votou Sim |
| A decision needs 66% yes, from enough members to be a fair sample of the group. | Uma decisão precisa de 66% de sim, de membros suficientes para ser uma amostra justa do grupo. |
| A decision passes with at least 66% yes among the votes cast, once enough members have voted. How many is enough grows with the group but much more slowly than its size: it is the sample a pollster would need for a confident answer (Cochran’s formula, with a margin of error that tightens as the group grows), and never more than three quarters of the members. Small groups need most of their members; large ones need a representative share. | Uma decisão passa com pelo menos 66% de sim entre os votos dados, depois que membros suficientes votarem. Quantos são suficientes cresce com o grupo, mas bem mais devagar que o tamanho dele: é a amostra de que uma pesquisa de opinião precisaria para uma resposta confiável (a fórmula de Cochran, com uma margem de erro que diminui conforme o grupo cresce), e nunca mais que três quartos dos membros. Grupos pequenos precisam da maioria dos seus membros; os grandes, de uma parte representativa. |
| Votes are final once cast. A vote counts unless the voter’s account had been found to be a bot when the proposal was made, and anyone can challenge a count that left eligible members out. | Os votos são definitivos depois de dados. Um voto conta, a menos que a conta de quem votou já tivesse sido considerada um bot quando a proposta foi feita, e qualquer pessoa pode contestar uma contagem que deixou de fora membros com direito a voto. |
| Members vote. Proposing counts as your Yes. | Os membros votam. Propor conta como seu Sim. |
| Every account can join projects, talk, help and vote straight away. Full member is a label for accounts that two full members vouched for (or that stayed active for 30 days); the only extra it brings is marking accounts as bots. A full member can mark an account they believe is a bot; three marks open a public review, and if 66% of the voters agree, the account is paused and its votes stop counting. | Qualquer conta pode participar de projetos, conversar, ajudar e votar desde o início. Membro pleno é a etiqueta das contas que receberam aval de dois membros plenos (ou que ficaram ativas por 30 dias); a única coisa a mais que ela traz é marcar contas como bots. Um membro pleno pode marcar uma conta que acredita ser um bot; três marcas abrem uma análise pública e, se 66% dos votantes concordarem, a conta é pausada e seus votos deixam de contar. |

### Money

| English | Translation |
| --- | --- |
| Straight to {body}’s own bank account (by card through Stripe, or by bank transfer), never to the network. It counts on the bar once it’s confirmed. If the fund misses {date}, you get it all back. It can only be spent on {title}. | Direto para {body}, na conta bancária da própria entidade (com cartão pela Stripe ou por transferência bancária), nunca para a rede. Conta na barra depois de confirmado. Se o fundo não chegar lá até {date}, você recebe tudo de volta. Só pode ser gasto com {title}. |
| Straight to {body}’s own account, never to the network. It counts on the bar once its purchasers record it. If the fund misses {date}, you get it all back. It can only be spent on {title}. | Direto para {body}, na conta da própria entidade, nunca para a rede. Conta na barra quando quem faz as compras da entidade registrar. Se o fundo não chegar lá até {date}, você recebe tudo de volta. Só pode ser gasto com {title}. |
| Fund money is spent only on its item, or returned to donors. | O dinheiro de um fundo só é gasto no item dele ou devolvido a quem doou. |
| Misses the deadline: everyone is refunded. Price goes up: members vote to enlarge it. Price goes down: members vote to refund the last donors or move the difference to another fund. | Se não cumprir o prazo: todos recebem reembolso. Se o preço subir: os membros votam para aumentar o fundo. Se o preço cair: os membros votam para reembolsar as últimas doações ou passar a diferença para outro fundo. |
| Money goes straight to the body’s own account. Its purchasers record each payment. | O dinheiro vai direto para a conta da própria entidade. Quem faz as compras dela registra cada pagamento. |
| People donate straight into {holder}’s account. The bar only counts confirmed money. | As pessoas doam direto para {holder}, na conta bancária da entidade. A barra só conta dinheiro confirmado. |
| Pay {amount} to {body} | Pagar {amount} para {body} |

### Privacy and safety

| English | Translation |
| --- | --- |
| On an open network anyone can read what’s public, so they can still see your public posts and spaces. Blocking keeps them out of your feed and your messages. | Em uma rede aberta, qualquer pessoa pode ler o que é público, então ela ainda pode ver suas publicações e seus espaços públicos. Bloquear a mantém fora do seu feed e das suas mensagens. |
| Your profile and follows are public to everyone on the network. Approval decides whose follow counts; the hide switches decide what the app shows to whom. Everyone on the network can still reach it; the app just doesn't show it. | Seu perfil e quem você segue são públicos para todos na rede. A aprovação decide quem conta como seguidor; os botões de ocultar decidem o que o app mostra e a quem. Todos na rede ainda podem chegar a isso; o app só não mostra. |
| Anyone will be able to find, read and join it: its details, plans, updates, history and chat. It can then use the network's public means of production and the commons. Members vote on it like any edit (66%). A public proposal can never become private again. | Qualquer pessoa poderá encontrá-la, lê-la e participar: detalhes, planos, atualizações, histórico e chat. Ela poderá então usar os meios públicos de produção da rede e os bens comuns. Os membros votam como em qualquer edição (66%). Uma proposta pública nunca mais pode voltar a ser privada. |
| Posts, votes and spaces are copied across many people’s devices and can’t be fully deleted. Private chats stay with their members. | Publicações, votos e espaços são copiados em dispositivos de muitas pessoas e não podem ser totalmente apagados. Chats privados ficam com seus membros. |
| Off: a notification only says something is new, so your lock screen stays private. | Desativado: a notificação só diz que há algo novo, para que sua tela de bloqueio continue privada. |
| Threats, harassment, hate, sharing someone's private details, or anything that puts someone in danger. | Ameaças, assédio, ódio, divulgação de dados privados de alguém ou qualquer coisa que coloque alguém em perigo. |
| Members now review it. If they agree, it's hidden for everyone and the author is told why. Until then it carries an "Under review" label. | Agora os membros analisam. Se concordarem, o conteúdo é ocultado para todos e quem o criou é informado do motivo. Até lá, ele leva a etiqueta “Em análise”. |

## Indonesian (`id`)

### Account and recovery

| English | Translation |
| --- | --- |
| Your recovery phrase is your account | Frasa pemulihanmu adalah akunmu |
| Nobody can reset it for you, not even the people who run the seed. Keep it somewhere safe. | Tidak ada yang bisa meresetnya untukmu, termasuk orang yang menjalankan seed. Simpan di tempat yang aman. |
| your account. Write them down and keep them safe: anyone with them can act as you, and without them a lost device means a lost account. | akunmu. Tulis dan simpan baik-baik: siapa pun yang memilikinya bisa bertindak sebagai kamu, dan tanpanya, kehilangan perangkat berarti kehilangan akun. |
| Next you get 24 words. They are your account; keep them somewhere safe. | Berikutnya kamu mendapat 24 kata. Itulah akunmu; simpan di tempat yang aman. |
| No account with this recovery phrase on this network. Check the words, or create a new account. | Tidak ada akun dengan frasa pemulihan ini di jaringan ini. Periksa kata-katanya, atau buat akun baru. |
| Lost your 24 words and can’t sign in? Without them nobody can act for your account, the people who run the network included. Your posts stay as they are, and your account counts as inactive after 7 days. | Kehilangan 24 katamu dan tidak bisa masuk? Tanpa kata-kata itu tidak ada yang bisa bertindak atas nama akunmu, termasuk orang yang menjalankan jaringan. Postinganmu tetap seperti adanya, dan akunmu dihitung tidak aktif setelah 7 hari. |
| This device stays signed in until you sign out. An account from another site or app comes along — same identity. | Perangkat ini tetap masuk sampai kamu keluar. Akun dari situs atau aplikasi lain ikut terbawa — identitasnya sama. |
| No other node lists it yet, and this computer may hold the only copy. If you sign out now, your profile and history could be lost: your words would bring back an empty account. Wait a few minutes and try again, or sign out anyway. | Belum ada node lain yang mencantumkannya, dan komputer ini mungkin menyimpan satu-satunya salinan. Kalau kamu keluar sekarang, profil dan riwayatmu bisa hilang: kata-katamu hanya akan mengembalikan akun kosong. Tunggu beberapa menit dan coba lagi, atau tetap keluar. |
| Your account is closed for good: nobody, you included, can sign in or post as you again. | Akunmu ditutup selamanya: tidak ada yang bisa masuk atau memposting sebagai kamu lagi, termasuk kamu sendiri. |
| The seed keeps the keys and private chats it holds for you for {n} days, then deletes them for good. | Server seed menyimpan kunci dan obrolan privat yang dipegangnya untukmu selama {n} hari, lalu menghapusnya selamanya. |

### Voting and decisions

| English | Translation |
| --- | --- |
| You voted Yes | Kamu memilih Ya |
| A decision needs 66% yes, from enough members to be a fair sample of the group. | Sebuah keputusan butuh 66% ya, dari cukup banyak anggota untuk mewakili kelompok secara adil. |
| A decision passes with at least 66% yes among the votes cast, once enough members have voted. How many is enough grows with the group but much more slowly than its size: it is the sample a pollster would need for a confident answer (Cochran’s formula, with a margin of error that tightens as the group grows), and never more than three quarters of the members. Small groups need most of their members; large ones need a representative share. | Sebuah keputusan lolos dengan minimal 66% ya dari suara yang masuk, setelah cukup banyak anggota memberi suara. Berapa yang cukup bertambah seiring besarnya kelompok, tetapi jauh lebih lambat daripada ukurannya: jumlahnya setara dengan sampel yang dibutuhkan lembaga survei untuk jawaban yang meyakinkan (rumus Cochran, dengan batas kesalahan yang makin ketat saat kelompok membesar), dan tidak pernah lebih dari tiga perempat anggota. Kelompok kecil butuh sebagian besar anggotanya; kelompok besar butuh bagian yang mewakili. |
| Votes are final once cast. A vote counts unless the voter’s account had been found to be a bot when the proposal was made, and anyone can challenge a count that left eligible members out. | Suara yang sudah diberikan bersifat final. Sebuah suara dihitung kecuali akun pemilihnya sudah dinyatakan bot saat usulan dibuat, dan siapa saja bisa mengajukan keberatan atas hitungan yang melewatkan anggota yang berhak. |
| Members vote. Proposing counts as your Yes. | Anggota memberi suara. Mengusulkan dihitung sebagai Ya darimu. |
| Every account can join projects, talk, help and vote straight away. Full member is a label for accounts that two full members vouched for (or that stayed active for 30 days); the only extra it brings is marking accounts as bots. A full member can mark an account they believe is a bot; three marks open a public review, and if 66% of the voters agree, the account is paused and its votes stop counting. | Setiap akun bisa langsung bergabung ke proyek, mengobrol, membantu, dan memberi suara. Anggota penuh adalah sebutan untuk akun yang dijamin oleh dua anggota penuh (atau yang aktif selama 30 hari); satu-satunya tambahan yang didapat adalah bisa menandai akun sebagai bot. Anggota penuh bisa menandai akun yang mereka yakini bot; tiga tanda membuka tinjauan publik, dan kalau 66% pemilih setuju, akun itu dijeda dan suaranya tidak lagi dihitung. |

### Money

| English | Translation |
| --- | --- |
| Straight to {body}’s own bank account (by card through Stripe, or by bank transfer), never to the network. It counts on the bar once it’s confirmed. If the fund misses {date}, you get it all back. It can only be spent on {title}. | Langsung ke rekening bank {body} sendiri (dengan kartu lewat Stripe, atau transfer bank), tidak pernah ke jaringan. Donasimu dihitung di bilah setelah dikonfirmasi. Kalau dana ini tidak tercapai sampai {date}, semua uangmu kembali. Uangnya hanya bisa dipakai untuk {title}. |
| Straight to {body}’s own account, never to the network. It counts on the bar once its purchasers record it. If the fund misses {date}, you get it all back. It can only be spent on {title}. | Langsung ke rekening {body} sendiri, tidak pernah ke jaringan. Donasimu dihitung di bilah setelah dicatat petugas pembeliannya. Kalau dana ini tidak tercapai sampai {date}, semua uangmu kembali. Uangnya hanya bisa dipakai untuk {title}. |
| Fund money is spent only on its item, or returned to donors. | Uang dana hanya dipakai untuk barangnya, atau dikembalikan ke donatur. |
| Misses the deadline: everyone is refunded. Price goes up: members vote to enlarge it. Price goes down: members vote to refund the last donors or move the difference to another fund. | Lewat tenggat: uang semua orang dikembalikan. Harga naik: anggota memberi suara untuk memperbesar dana. Harga turun: anggota memberi suara untuk mengembalikan uang donatur terakhir atau memindahkan selisihnya ke dana lain. |
| Money goes straight to the body’s own account. Its purchasers record each payment. | Uang langsung masuk ke rekening lembaga itu sendiri. Petugas pembeliannya mencatat setiap pembayaran. |
| People donate straight into {holder}’s account. The bar only counts confirmed money. | Orang berdonasi langsung ke rekening {holder}. Bilah hanya menghitung uang yang sudah dikonfirmasi. |
| Pay {amount} to {body} | Bayar {amount} ke {body} |

### Privacy and safety

| English | Translation |
| --- | --- |
| On an open network anyone can read what’s public, so they can still see your public posts and spaces. Blocking keeps them out of your feed and your messages. | Di jaringan terbuka siapa saja bisa membaca yang publik, jadi orang ini masih bisa melihat postingan dan ruang publikmu. Memblokir membuatnya tidak muncul di feed dan pesanmu. |
| Your profile and follows are public to everyone on the network. Approval decides whose follow counts; the hide switches decide what the app shows to whom. Everyone on the network can still reach it; the app just doesn't show it. | Profilmu dan siapa yang kamu ikuti bersifat publik bagi semua orang di jaringan. Persetujuan menentukan siapa yang dihitung sebagai pengikut; tombol sembunyikan menentukan apa yang ditampilkan aplikasi kepada siapa. Semua orang di jaringan masih bisa mengaksesnya; aplikasi hanya tidak menampilkannya. |
| Anyone will be able to find, read and join it: its details, plans, updates, history and chat. It can then use the network's public means of production and the commons. Members vote on it like any edit (66%). A public proposal can never become private again. | Siapa saja akan bisa menemukan, membaca, dan bergabung: detail, rencana, kabar, riwayat, dan obrolannya. Setelah itu usulan ini bisa memakai alat produksi publik jaringan dan milik bersama. Anggota memberi suara seperti untuk edit lainnya (66%). Usulan publik tidak akan pernah bisa jadi privat lagi. |
| Posts, votes and spaces are copied across many people’s devices and can’t be fully deleted. Private chats stay with their members. | Postingan, suara, dan ruang disalin ke perangkat banyak orang dan tidak bisa dihapus sepenuhnya. Obrolan privat tetap berada pada anggotanya. |
| Off: a notification only says something is new, so your lock screen stays private. | Nonaktif: notifikasi hanya memberi tahu ada yang baru, jadi layar kuncimu tetap privat. |
| Threats, harassment, hate, sharing someone's private details, or anything that puts someone in danger. | Ancaman, pelecehan, kebencian, menyebarkan data pribadi seseorang, atau apa pun yang membahayakan orang. |
| Members now review it. If they agree, it's hidden for everyone and the author is told why. Until then it carries an "Under review" label. | Sekarang anggota meninjaunya. Kalau mereka setuju, ini disembunyikan untuk semua orang dan pembuatnya diberi tahu alasannya. Sampai saat itu, ada label “Sedang ditinjau” di sini. |

## Bengali (`bn`)

### Account and recovery

| English | Translation |
| --- | --- |
| Your recovery phrase is your account | আপনার পুনরুদ্ধার বাক্যাংশই আপনার অ্যাকাউন্ট |
| Nobody can reset it for you, not even the people who run the seed. Keep it somewhere safe. | এটি আপনার জন্য কেউ রিসেট করতে পারে না, সিড যাঁরা চালান তাঁরাও নন। এটি নিরাপদ কোথাও রাখুন। |
| your account. Write them down and keep them safe: anyone with them can act as you, and without them a lost device means a lost account. | আপনার অ্যাকাউন্ট। এগুলো লিখে নিরাপদে রাখুন: যাঁর কাছে এগুলো আছে তিনিই আপনার হয়ে কাজ করতে পারেন, আর এগুলো ছাড়া ডিভাইস হারানো মানে অ্যাকাউন্ট হারানো। |
| Next you get 24 words. They are your account; keep them somewhere safe. | এরপর আপনি 24টি শব্দ পাবেন। এগুলোই আপনার অ্যাকাউন্ট; নিরাপদ কোথাও রাখুন। |
| No account with this recovery phrase on this network. Check the words, or create a new account. | এই নেটওয়ার্কে এই পুনরুদ্ধার বাক্যাংশের কোনো অ্যাকাউন্ট নেই। শব্দগুলো দেখুন, অথবা নতুন অ্যাকাউন্ট খুলুন। |
| Lost your 24 words and can’t sign in? Without them nobody can act for your account, the people who run the network included. Your posts stay as they are, and your account counts as inactive after 7 days. | 24টি শব্দ হারিয়ে ফেলেছেন এবং সাইন ইন করতে পারছেন না? সেগুলো ছাড়া কেউ আপনার অ্যাকাউন্টের হয়ে কিছু করতে পারে না, নেটওয়ার্ক যাঁরা চালান তাঁরাও নন। আপনার পোস্ট যেমন আছে তেমনই থাকে, আর 7 দিন পর আপনার অ্যাকাউন্ট অসক্রিয় বলে গণ্য হয়। |
| This device stays signed in until you sign out. An account from another site or app comes along — same identity. | আপনি সাইন আউট না করা পর্যন্ত এই ডিভাইস সাইন ইন থাকবে। অন্য সাইট বা অ্যাপের অ্যাকাউন্টও সঙ্গে আসে — একই পরিচয়। |
| No other node lists it yet, and this computer may hold the only copy. If you sign out now, your profile and history could be lost: your words would bring back an empty account. Wait a few minutes and try again, or sign out anyway. | অন্য কোনো নোডের তালিকায় এটি এখনো নেই, আর একমাত্র কপিটি হয়তো এই কম্পিউটারেই আছে। এখন সাইন আউট করলে আপনার প্রোফাইল ও ইতিহাস হারিয়ে যেতে পারে: আপনার শব্দগুলো দিয়ে তখন একটি খালি অ্যাকাউন্ট ফিরবে। কয়েক মিনিট অপেক্ষা করে আবার চেষ্টা করুন, অথবা তবু সাইন আউট করুন। |
| Your account is closed for good: nobody, you included, can sign in or post as you again. | আপনার অ্যাকাউন্ট চিরতরে বন্ধ হবে: আপনিসহ কেউই আর এই পরিচয়ে সাইন ইন বা পোস্ট করতে পারবেন না। |
| The seed keeps the keys and private chats it holds for you for {n} days, then deletes them for good. | সিড আপনার জন্য যে চাবি ও ব্যক্তিগত চ্যাট রাখে, সেগুলো {n} দিন রাখবে, তারপর চিরতরে মুছে ফেলবে। |

### Voting and decisions

| English | Translation |
| --- | --- |
| You voted Yes | আপনি হ্যাঁ ভোট দিয়েছেন |
| A decision needs 66% yes, from enough members to be a fair sample of the group. | একটি সিদ্ধান্তের জন্য 66% হ্যাঁ দরকার, এমন সংখ্যক সদস্যের কাছ থেকে যা গ্রুপের ন্যায্য নমুনা হওয়ার মতো যথেষ্ট। |
| A decision passes with at least 66% yes among the votes cast, once enough members have voted. How many is enough grows with the group but much more slowly than its size: it is the sample a pollster would need for a confident answer (Cochran’s formula, with a margin of error that tightens as the group grows), and never more than three quarters of the members. Small groups need most of their members; large ones need a representative share. | যথেষ্ট সদস্য ভোট দেওয়ার পর, দেওয়া ভোটের অন্তত 66% হ্যাঁ হলে সিদ্ধান্ত পাস হয়। কতজন যথেষ্ট তা গ্রুপের সঙ্গে বাড়ে, তবে গ্রুপের আকারের চেয়ে অনেক ধীরে: একজন জরিপকারীর আত্মবিশ্বাসী উত্তরের জন্য যত বড় নমুনা লাগে ততটাই (কোকরানের সূত্র, গ্রুপ বড় হলে ভুলের সীমা ছোট হয়), আর কখনোই সদস্যদের চার ভাগের তিন ভাগের বেশি নয়। ছোট গ্রুপে বেশির ভাগ সদস্যকেই লাগে; বড় গ্রুপে লাগে প্রতিনিধিত্বমূলক একটি অংশ। |
| Votes are final once cast. A vote counts unless the voter’s account had been found to be a bot when the proposal was made, and anyone can challenge a count that left eligible members out. | একবার দেওয়া ভোট চূড়ান্ত। একটি ভোট গণনা হয়, যদি না প্রস্তাব করার সময় ভোটদাতার অ্যাকাউন্ট বট বলে জানা গিয়ে থাকে, আর গণনায় ভোটের যোগ্য সদস্যরা বাদ পড়লে যে কেউ তা নিয়ে আপত্তি জানাতে পারেন। |
| Members vote. Proposing counts as your Yes. | সদস্যরা ভোট দেন। প্রস্তাব দেওয়া আপনার হ্যাঁ হিসেবে গণ্য হয়। |
| Every account can join projects, talk, help and vote straight away. Full member is a label for accounts that two full members vouched for (or that stayed active for 30 days); the only extra it brings is marking accounts as bots. A full member can mark an account they believe is a bot; three marks open a public review, and if 66% of the voters agree, the account is paused and its votes stop counting. | প্রতিটি অ্যাকাউন্ট সঙ্গে সঙ্গেই প্রকল্পে যোগ দিতে, কথা বলতে, সাহায্য করতে ও ভোট দিতে পারে। “পূর্ণ সদস্য” হলো সেসব অ্যাকাউন্টের পরিচয়, যাদের প্রতি দুজন পূর্ণ সদস্য আস্থা জানিয়েছেন (অথবা যেগুলো 30 দিন সক্রিয় থেকেছে); এতে বাড়তি শুধু একটি সুযোগ মেলে: অ্যাকাউন্টকে বট হিসেবে চিহ্নিত করা। একজন পূর্ণ সদস্য কোনো অ্যাকাউন্টকে বট মনে করলে চিহ্নিত করতে পারেন; তিনটি চিহ্ন পড়লে একটি প্রকাশ্য পর্যালোচনা শুরু হয়, আর ভোটদাতাদের 66% একমত হলে অ্যাকাউন্টটি স্থগিত হয় এবং তার ভোট আর গণনা হয় না। |

### Money

| English | Translation |
| --- | --- |
| Straight to {body}’s own bank account (by card through Stripe, or by bank transfer), never to the network. It counts on the bar once it’s confirmed. If the fund misses {date}, you get it all back. It can only be spent on {title}. | সরাসরি {body}-এর নিজের ব্যাংক অ্যাকাউন্টে (Stripe দিয়ে কার্ডে, অথবা ব্যাংক ট্রান্সফারে), কখনোই নেটওয়ার্কের কাছে নয়। নিশ্চিত হলে এটি বারে যোগ হয়। {date}-এর মধ্যে তহবিল পূরণ না হলে আপনি পুরো টাকা ফেরত পাবেন। এটি শুধু {title}-এর জন্যই খরচ করা যাবে। |
| Straight to {body}’s own account, never to the network. It counts on the bar once its purchasers record it. If the fund misses {date}, you get it all back. It can only be spent on {title}. | সরাসরি {body}-এর নিজের অ্যাকাউন্টে, কখনোই নেটওয়ার্কের কাছে নয়। এর ক্রয়কারীরা নথিভুক্ত করলে এটি বারে যোগ হয়। {date}-এর মধ্যে তহবিল পূরণ না হলে আপনি পুরো টাকা ফেরত পাবেন। এটি শুধু {title}-এর জন্যই খরচ করা যাবে। |
| Fund money is spent only on its item, or returned to donors. | তহবিলের টাকা শুধু তার নির্দিষ্ট জিনিসের জন্য খরচ হয়, নয়তো দাতাদের ফেরত দেওয়া হয়। |
| Misses the deadline: everyone is refunded. Price goes up: members vote to enlarge it. Price goes down: members vote to refund the last donors or move the difference to another fund. | শেষ তারিখের মধ্যে না হলে: সবাই টাকা ফেরত পান। দাম বাড়লে: সদস্যরা তহবিল বাড়ানো নিয়ে ভোট দেন। দাম কমলে: সদস্যরা ভোট দেন শেষের দাতাদের টাকা ফেরত হবে, না বাড়তি টাকা অন্য তহবিলে যাবে। |
| Money goes straight to the body’s own account. Its purchasers record each payment. | টাকা সরাসরি সংস্থার নিজের অ্যাকাউন্টে যায়। এর ক্রয়কারীরা প্রতিটি পেমেন্ট নথিভুক্ত করেন। |
| People donate straight into {holder}’s account. The bar only counts confirmed money. | লোকজন সরাসরি {holder}-এর অ্যাকাউন্টে দান করেন। বারে শুধু নিশ্চিত হওয়া টাকা গণনা হয়। |
| Pay {amount} to {body} | {body}-কে {amount} দিন |

### Privacy and safety

| English | Translation |
| --- | --- |
| On an open network anyone can read what’s public, so they can still see your public posts and spaces. Blocking keeps them out of your feed and your messages. | উন্মুক্ত নেটওয়ার্কে যা প্রকাশ্য তা যে কেউ পড়তে পারেন, তাই তিনি আপনার প্রকাশ্য পোস্ট ও স্পেস তবু দেখতে পাবেন। ব্লক করলে তিনি আপনার ফিড ও বার্তার বাইরে থাকেন। |
| Your profile and follows are public to everyone on the network. Approval decides whose follow counts; the hide switches decide what the app shows to whom. Everyone on the network can still reach it; the app just doesn't show it. | আপনার প্রোফাইল ও অনুসরণ নেটওয়ার্কের সবার কাছে প্রকাশ্য। অনুমোদন ঠিক করে কার অনুসরণ গণ্য হবে; লুকানোর সুইচগুলো ঠিক করে অ্যাপ কাকে কী দেখাবে। নেটওয়ার্কের সবাই তবু এগুলোতে পৌঁছাতে পারেন; অ্যাপ শুধু তা দেখায় না। |
| Anyone will be able to find, read and join it: its details, plans, updates, history and chat. It can then use the network's public means of production and the commons. Members vote on it like any edit (66%). A public proposal can never become private again. | যে কেউ এটি খুঁজে পেতে, পড়তে ও এতে যোগ দিতে পারবেন: এর বিবরণ, পরিকল্পনা, আপডেট, ইতিহাস ও চ্যাট। তখন এটি নেটওয়ার্কের প্রকাশ্য উৎপাদনের উপায় ও যৌথ সম্পদ ব্যবহার করতে পারবে। যে কোনো সম্পাদনার মতোই সদস্যরা এতে ভোট দেন (66%)। প্রকাশ্য প্রস্তাব আর কখনো ব্যক্তিগত হতে পারে না। |
| Posts, votes and spaces are copied across many people’s devices and can’t be fully deleted. Private chats stay with their members. | পোস্ট, ভোট ও স্পেস বহু মানুষের ডিভাইসে কপি হয় এবং পুরোপুরি মুছে ফেলা যায় না। ব্যক্তিগত চ্যাট তার সদস্যদের কাছেই থাকে। |
| Off: a notification only says something is new, so your lock screen stays private. | বন্ধ: নোটিফিকেশন শুধু জানায় যে নতুন কিছু আছে, তাই আপনার লক স্ক্রিন গোপন থাকে। |
| Threats, harassment, hate, sharing someone's private details, or anything that puts someone in danger. | হুমকি, হয়রানি, বিদ্বেষ, কারও ব্যক্তিগত তথ্য ছড়ানো, বা এমন কিছু যা কাউকে বিপদে ফেলে। |
| Members now review it. If they agree, it's hidden for everyone and the author is told why. Until then it carries an "Under review" label. | সদস্যরা এখন এটি পর্যালোচনা করবেন। তাঁরা একমত হলে এটি সবার কাছ থেকে লুকানো হবে এবং লেখককে কারণ জানানো হবে। ততক্ষণ এতে “পর্যালোচনায়” লেখা থাকবে। |

## Arabic (`ar`)

### Account and recovery

| English | Translation |
| --- | --- |
| Your recovery phrase is your account | عبارة الاسترداد هي حسابك |
| Nobody can reset it for you, not even the people who run the seed. Keep it somewhere safe. | لا أحد يستطيع إعادة تعيينها لك، ولا حتى من يشغّلون عقدة البذرة. يجب حفظها في مكان آمن. |
| your account. Write them down and keep them safe: anyone with them can act as you, and without them a lost device means a lost account. | حسابك. يجب كتابتها وحفظها في مكان آمن: كل من يحصل عليها يستطيع التصرف باسمك، ومن دونها يعني فقدان الجهاز فقدان الحساب. |
| Next you get 24 words. They are your account; keep them somewhere safe. | بعد ذلك تصلك 24 كلمة. إنها حسابك؛ يجب حفظها في مكان آمن. |
| No account with this recovery phrase on this network. Check the words, or create a new account. | لا يوجد حساب بعبارة الاسترداد هذه على هذه الشبكة. يُرجى التحقق من الكلمات، أو إنشاء حساب جديد. |
| Lost your 24 words and can’t sign in? Without them nobody can act for your account, the people who run the network included. Your posts stay as they are, and your account counts as inactive after 7 days. | هل فقدت كلماتك الـ24 ولا يمكنك تسجيل الدخول؟ من دونها لا يستطيع أحد التصرف باسم حسابك، بمن في ذلك من يشغّلون الشبكة. تبقى منشوراتك كما هي، ويُعد حسابك غير نشط بعد 7 أيام. |
| This device stays signed in until you sign out. An account from another site or app comes along — same identity. | يبقى الدخول مسجَّلًا على هذا الجهاز حتى تسجيل الخروج. وينتقل معك حسابك من موقع أو تطبيق آخر — الهوية نفسها. |
| No other node lists it yet, and this computer may hold the only copy. If you sign out now, your profile and history could be lost: your words would bring back an empty account. Wait a few minutes and try again, or sign out anyway. | لا تدرجه أي عقدة أخرى بعد، وقد تكون النسخة الوحيدة على هذا الحاسوب. إذا سجّلت الخروج الآن، فقد يضيع ملفك الشخصي وسجلك: ستعيد كلماتك حسابًا فارغًا. يُرجى الانتظار بضع دقائق وإعادة المحاولة، أو تسجيل الخروج على أي حال. |
| Your account is closed for good: nobody, you included, can sign in or post as you again. | يُغلق حسابك نهائيًا: لن يتمكن أحد، ولا حتى أنت، من تسجيل الدخول أو النشر باسمك مرة أخرى. |
| The seed keeps the keys and private chats it holds for you for {n} days, then deletes them for good. | تحتفظ عقدة البذرة بما لديها من مفاتيحك ودردشاتك الخاصة لمدة {n} يومًا، ثم تحذفها نهائيًا. |

### Voting and decisions

| English | Translation |
| --- | --- |
| You voted Yes | صوتك: نعم |
| A decision needs 66% yes, from enough members to be a fair sample of the group. | يحتاج القرار إلى 66% «نعم»، من عدد كافٍ من الأعضاء ليكونوا عينة عادلة من المجموعة. |
| A decision passes with at least 66% yes among the votes cast, once enough members have voted. How many is enough grows with the group but much more slowly than its size: it is the sample a pollster would need for a confident answer (Cochran’s formula, with a margin of error that tightens as the group grows), and never more than three quarters of the members. Small groups need most of their members; large ones need a representative share. | ينجح القرار بنسبة 66% «نعم» على الأقل من الأصوات المُدلى بها، بعد أن يصوّت عدد كافٍ من الأعضاء. ويزداد العدد الكافي مع نمو المجموعة لكن أبطأ بكثير من حجمها: إنه العينة التي يحتاجها مُجري استطلاعات الرأي للحصول على نتيجة موثوقة (صيغة كوكران، مع هامش خطأ يضيق كلما كبرت المجموعة)، ولا يتجاوز أبدًا ثلاثة أرباع الأعضاء. تحتاج المجموعات الصغيرة إلى معظم أعضائها، وتحتاج الكبيرة إلى نسبة تمثيلية. |
| Votes are final once cast. A vote counts unless the voter’s account had been found to be a bot when the proposal was made, and anyone can challenge a count that left eligible members out. | الأصوات نهائية بعد الإدلاء بها. يُحتسب الصوت ما لم يكن قد تبيّن أن حساب المصوّت بوت عند تقديم المقترح، ويمكن لأي شخص الطعن في عد أغفل أعضاء يحق لهم التصويت. |
| Members vote. Proposing counts as your Yes. | يصوّت الأعضاء. ويُحسب تقديم الاقتراح صوتًا منك بنعم. |
| Every account can join projects, talk, help and vote straight away. Full member is a label for accounts that two full members vouched for (or that stayed active for 30 days); the only extra it brings is marking accounts as bots. A full member can mark an account they believe is a bot; three marks open a public review, and if 66% of the voters agree, the account is paused and its votes stop counting. | يمكن لكل حساب الانضمام إلى المشاريع والحديث والمساعدة والتصويت فورًا. «عضو كامل» وصف للحسابات التي زكّاها عضوان كاملان (أو بقيت نشطة لمدة 30 يومًا)؛ والميزة الإضافية الوحيدة هي وضع علامة «بوت» على الحسابات. يمكن للعضو الكامل وضع علامة على حساب يعتقد أنه بوت؛ وثلاث علامات تفتح مراجعة عامة، وإذا وافق 66% من المصوّتين يُوقف الحساب ولا تعود أصواته تُحتسب. |

### Money

| English | Translation |
| --- | --- |
| Straight to {body}’s own bank account (by card through Stripe, or by bank transfer), never to the network. It counts on the bar once it’s confirmed. If the fund misses {date}, you get it all back. It can only be spent on {title}. | مباشرة إلى الحساب المصرفي الخاص بـ{body} (بالبطاقة عبر Stripe أو بتحويل مصرفي)، ولا تذهب أبدًا إلى الشبكة. تُحتسب في شريط التقدم بعد تأكيدها. إذا لم يكتمل الصندوق بحلول {date}، يعود إليك المبلغ كاملًا. ولا يمكن إنفاقها إلا على {title}. |
| Straight to {body}’s own account, never to the network. It counts on the bar once its purchasers record it. If the fund misses {date}, you get it all back. It can only be spent on {title}. | مباشرة إلى الحساب الخاص بـ{body}، ولا تذهب أبدًا إلى الشبكة. تُحتسب في شريط التقدم بعد أن يسجلها مسؤولو الشراء فيها. إذا لم يكتمل الصندوق بحلول {date}، يعود إليك المبلغ كاملًا. ولا يمكن إنفاقها إلا على {title}. |
| Fund money is spent only on its item, or returned to donors. | لا تُنفق أموال الصندوق إلا على الغرض المخصص لها، أو تُعاد إلى المتبرعين. |
| Misses the deadline: everyone is refunded. Price goes up: members vote to enlarge it. Price goes down: members vote to refund the last donors or move the difference to another fund. | إذا فات الموعد النهائي: تُرد الأموال إلى الجميع. إذا ارتفع السعر: يصوّت الأعضاء على زيادة الصندوق. إذا انخفض السعر: يصوّت الأعضاء على رد الأموال إلى آخر المتبرعين أو نقل الفرق إلى صندوق آخر. |
| Money goes straight to the body’s own account. Its purchasers record each payment. | يذهب المال مباشرة إلى حساب الجهة نفسها. ويسجل مسؤولو الشراء فيها كل دفعة. |
| People donate straight into {holder}’s account. The bar only counts confirmed money. | يتبرع الناس مباشرة إلى حساب {holder}. ولا يحتسب شريط التقدم إلا المال المؤكد. |
| Pay {amount} to {body} | دفع {amount} إلى {body} |

### Privacy and safety

| English | Translation |
| --- | --- |
| On an open network anyone can read what’s public, so they can still see your public posts and spaces. Blocking keeps them out of your feed and your messages. | في شبكة مفتوحة يمكن لأي شخص قراءة ما هو عام، لذا يظل بإمكان هذا الشخص رؤية منشوراتك ومساحاتك العامة. الحظر يُبعده عن خلاصتك ورسائلك. |
| Your profile and follows are public to everyone on the network. Approval decides whose follow counts; the hide switches decide what the app shows to whom. Everyone on the network can still reach it; the app just doesn't show it. | ملفك الشخصي ومتابعاتك عامة لكل من في الشبكة. تحدد الموافقة من تُحتسب متابعته؛ وتحدد مفاتيح الإخفاء ما يعرضه التطبيق ولمن. ويظل بإمكان كل من في الشبكة الوصول إليه؛ لكن التطبيق لا يعرضه. |
| Anyone will be able to find, read and join it: its details, plans, updates, history and chat. It can then use the network's public means of production and the commons. Members vote on it like any edit (66%). A public proposal can never become private again. | سيتمكن أي شخص من العثور عليه وقراءته والانضمام إليه: تفاصيله وخططه وتحديثاته وسجله ودردشته. وعندها يمكنه استخدام وسائل الإنتاج العامة للشبكة والموارد المشتركة. يصوّت الأعضاء على ذلك مثل أي تعديل (66%). ولا يمكن أبدًا أن يعود المقترح العام خاصًا. |
| Posts, votes and spaces are copied across many people’s devices and can’t be fully deleted. Private chats stay with their members. | تُنسخ المنشورات والأصوات والمساحات على أجهزة أشخاص كثيرين ولا يمكن حذفها كليًا. أما الدردشات الخاصة فتبقى لدى أعضائها. |
| Off: a notification only says something is new, so your lock screen stays private. | عند الإيقاف: يقول الإشعار فقط إن هناك شيئًا جديدًا، فتبقى شاشة القفل خاصة. |
| Threats, harassment, hate, sharing someone's private details, or anything that puts someone in danger. | تهديد أو مضايقة أو كراهية أو نشر تفاصيل خاصة بشخص ما أو أي شيء يعرّض أحدًا للخطر. |
| Members now review it. If they agree, it's hidden for everyone and the author is told why. Until then it carries an "Under review" label. | يراجعه الأعضاء الآن. إذا وافقوا عليه، يُخفى المحتوى عن الجميع ويُبلَّغ صاحبه بالسبب. وحتى ذلك الحين يحمل عبارة «قيد المراجعة». |
