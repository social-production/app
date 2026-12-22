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
