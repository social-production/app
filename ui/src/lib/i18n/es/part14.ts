import type { Entry } from '../languages.ts';

export const part14: Record<string, Entry> = {
  'Join Social Production': 'Únete a Social Production',
  'Organise useful work with the people around you.':
    'Organiza trabajo útil con la gente de tu entorno.',
  'Account mode': 'Modo de cuenta',
  'Waiting for your passkey…': 'Esperando tu llave de acceso…',
  'Log in with a passkey': 'Entrar con una llave de acceso',
  'Link with a signed-in device': 'Vincular con un dispositivo que ya tiene sesión',
  'Just looking?': '¿Solo estás mirando?',
  'Keep browsing without an account': 'Seguir explorando sin cuenta',
  Mine: 'Lo mío',
  Managers: 'Gestores',
  'Holding bodies': 'Entidades titulares',
  Holders: 'Titulares',
  Funds: 'Fondos',
  'Everything the network holds. Nothing here is ever sold.':
    'Todo lo que tiene la red. Aquí nunca se vende nada.',
  'Add your home area to see whether a holding body covers it.':
    'Añade tu zona para ver si la cubre una entidad titular.',
  'The commons and its funds are held by a non-profit for the place they’re in.':
    'Los bienes comunes y sus fondos los tiene una entidad sin ánimo de lucro del lugar donde están.',
  'Add your home area': 'Añadir tu zona',
  'No holding body covers {place} yet.': 'Todavía ninguna entidad titular cubre {place}.',
  'No holding body covers your area yet.': 'Todavía ninguna entidad titular cubre tu zona.',
  'The commons and its funds need a non-profit that holds them for the network, so nothing can be added here until one is approved. You can start one: the guide walks you through it.':
    'Los bienes comunes y sus fondos necesitan una entidad sin ánimo de lucro que los tenga para la red, así que no se puede añadir nada aquí hasta que se apruebe una. Puedes crearla tú: la guía te lleva paso a paso.',
  'Set up a holding body': 'Crear una entidad titular',
  'Legal name': 'Nombre legal',
  'Legal form': 'Forma jurídica',
  'Registration number': 'Número de registro',
  'Where it may hold the commons': 'Dónde puede tener los bienes comunes',
  'Country or region codes, comma separated: "AU" for all of Australia, "AU-VIC" for Victoria.':
    'Códigos de país o región, separados por comas: «AU» para toda Australia, «AU-VIC» para Victoria.',
  'Constitution (link)': 'Estatutos (enlace)',
  'All optional. Shown once the network approves the body. You and any purchaser can change them later on its page.':
    'Todo es opcional. Se muestra cuando la red aprueba la entidad. Tú o cualquier responsable de compras pueden cambiarlo después en su página.',
  'You become its founder and first purchaser: shown publicly on its page, and told when a fund is full and the item needs buying.':
    'Serás su fundador y primer responsable de compras: aparecerás públicamente en su página y te avisaremos cuando un fondo esté completo y haya que comprar el artículo.',
  'On behalf of this body, I sign holding agreement v1 and confirm its clauses are in our constitution.':
    'En nombre de esta entidad, firmo el acuerdo de titularidad v1 y confirmo que sus cláusulas están en nuestros estatutos.',
  'Send for a network vote': 'Enviar a votación de la red',
  'No holding bodies have applied yet.': 'Aún no se ha presentado ninguna entidad titular.',
  'At least 66% of the network supports it. Funds and commons items can be tied to it.':
    'La apoya al menos el 66% de la red. Se le pueden asignar fondos y bienes comunes.',
  'A new application. The whole network votes, like a Platform decision.':
    'Una solicitud nueva. Vota toda la red, como en una decisión de Plataforma.',
  'Support fell below 66% for too long. Its commons items stay listed and must move to another approved body in the same jurisdiction.':
    'El apoyo estuvo demasiado tiempo por debajo del 66%. Sus bienes comunes siguen en la lista y deben pasar a otra entidad aprobada de la misma jurisdicción.',
  'This holding body isn’t listed (yet).': 'Esta entidad titular no está en la lista (todavía).',
  '{n}% support · {votes} votes': '{n}% de apoyo · {votes} votos',
  '{n}% support · {votes} of {q} votes': '{n}% de apoyo · {votes} de {q} votos',
  'needs 66%': 'necesita el 66%',
  'needs 66% and {q} votes': 'necesita el 66% y {q} votos',
  'Short of support: frozen on {date} unless it gets back to 66%.':
    'Apoyo insuficiente: se bloquea el {date} si no vuelve al 66%.',
  'Your vote': 'Tu voto',
  Registration: 'Registro',
  'May hold in': 'Puede tener bienes en',
  Agreement: 'Acuerdo',
  'v{n} · applied {date}': 'v{n} · solicitado el {date}',
  Constitution: 'Estatutos',
  'Open the commons management project': 'Abrir el proyecto de gestión de bienes comunes',
  'The network approved this body. Open its project to start recording the commons.':
    'La red aprobó esta entidad. Abre su proyecto para empezar a registrar los bienes comunes.',
  'Once the network approves it, a purchaser opens its commons management project.':
    'Cuando la red la apruebe, un responsable de compras abre su proyecto de gestión de bienes comunes.',
  'Showing {country}, from where you are.': 'Mostramos {country}, según dónde estás.',
  'No guide for your country yet, so this shows the United States.':
    'Todavía no hay guía para tu país, así que mostramos la de Estados Unidos.',
  'A non-profit that legally holds things for the network. It never sells them, and members decide how they’re used.':
    'Una entidad sin ánimo de lucro que tiene legalmente cosas para la red. Nunca las vende, y los miembros deciden cómo se usan.',
  Country: 'País',
  'Steps in {country}': 'Pasos en {country}',
  'General guidance, not legal advice. Have a lawyer check your constitution.':
    'Es orientación general, no asesoramiento jurídico. Pide a un abogado que revise tus estatutos.',
  'The holding agreement, v1': 'El acuerdo de titularidad, v1',
  Apply: 'Solicitar',
  Insurance: 'Seguro',
  'e.g. Public liability and tools, paid by a fund, renews March':
    'p. ej. Responsabilidad civil y herramientas, pagado con un fondo, se renueva en marzo',
  'None recorded': 'Ninguno registrado',
  Change: 'Cambiar',
  'Sealed to {n} purchasers.': 'Cifrada para {n} responsables de compras.',
  'Payment key': 'Clave de pagos',
  'A read-only key is sealed to you, so this app can confirm Stripe payments.':
    'Tienes una clave cifrada de solo lectura, así que esta app puede confirmar los pagos de Stripe.',
  'Paste a restricted key from the body’s Stripe account with one permission, Checkout Sessions: Read. It is sealed to each purchaser; nobody else can read it. Opening a project’s Assets tab on this app then records the paid Stripe donations to its funds.':
    'Pega una clave restringida de la cuenta de Stripe de la entidad con un solo permiso, Checkout Sessions: Read. Se cifra para cada responsable de compras; nadie más puede leerla. Al abrir la pestaña Bienes de un proyecto en esta app, se registran en sus fondos las donaciones pagadas por Stripe.',
  'Restricted key': 'Clave restringida',
  'rk_live_…': 'rk_live_…',
  'Replace the key': 'Sustituir la clave',
  'Seal the key': 'Cifrar la clave',
  'Commons management project': 'Proyecto de gestión de bienes comunes',
  Items: 'Artículos',
  'Open the project': 'Abrir el proyecto',
  Money: 'Dinero',
  'Every dollar belongs to one fund. No balance is kept.':
    'Todo el dinero pertenece a un fondo. No se guarda saldo.',
  'No funds yet.': 'Todavía no hay fondos.',
  'How to pay': 'Cómo pagar',
  'No payment details yet.': 'Todavía no hay datos de pago.',
  'Donors see these once the network approves this body.':
    'Los donantes los verán cuando la red apruebe esta entidad.',
  'Money goes straight to the body’s own account. Its purchasers record each payment.':
    'El dinero va directamente a la cuenta de la entidad. Sus responsables de compras registran cada pago.',
  'Change payment options': 'Cambiar formas de pago',
  'Add payment options': 'Añadir formas de pago',
  'Purchasers · {n}': 'Responsables de compras · {n}',
  'They can spend from its bank account. They’re told when a fund is full and buy the item. Any purchaser can add others.':
    'Pueden gastar desde su cuenta bancaria. Reciben un aviso cuando un fondo está completo y compran el artículo. Cualquiera de ellos puede añadir a otros.',
  founder: 'fundador',
  '{n} purchases': '{n} compras',
  'Make founder': 'Hacer fundador',
  'Add a purchaser': 'Añadir un responsable de compras',
  '+ Add a purchaser': '+ Añadir un responsable de compras',
  'Remove {name} as a purchaser?': '¿Quitar a {name} como responsable de compras?',
  'Make {name} the founder?': '¿Hacer fundador a {name}?',
  'They can no longer spend from the body’s account. The change shows in its history.':
    'Ya no podrá gastar desde la cuenta de la entidad. El cambio aparece en su historial.',
  'Only the founder removes purchasers. You stay a purchaser.':
    'Solo el fundador quita a responsables de compras. Tú lo seguirás siendo.',
  'None yet. An approved holding body opens one from its page, and its members look after what it holds.':
    'Todavía no hay. Una entidad titular aprobada abre uno desde su página, y sus miembros cuidan de lo que tiene.',
  'You buy for · {n}': 'Compras para · {n}',
  '{n} funds are full and waiting for you': {
    one: '{n} fondo está completo y te espera',
    other: '{n} fondos están completos y te esperan',
  },
  'Nothing to buy right now': 'Nada que comprar ahora mismo',
  'Payment options': 'Formas de pago',
  '{n} to buy': '{n} por comprar',
  'Your donations · {n}': 'Tus donaciones · {n}',
  '{group} · you gave {amount} on {date}': '{group} · diste {amount} el {date}',
  '{amount} back': '{amount} devueltos',
  'Only donations you made with your name show here. A private donation’s donor is sealed so only the holding body can read it, for refunds.':
    'Aquí solo aparecen las donaciones que hiciste con tu nombre. El donante de una donación privada queda cifrado, y solo la entidad titular puede leerlo, para reembolsos.',
  'for {space}': 'para {space}',
  'for me': 'para mí',
  '{n} days late': '{n} días de retraso',
  'Waiting for a vote': 'Esperando una votación',
  'Only you see this tab. Groups see what they borrowed only on their own Commons tab.':
    'Solo tú ves esta pestaña. Los grupos ven lo que han pedido prestado solo en su propia pestaña Bienes comunes.',
  'Nothing borrowed, bought or given yet. Borrow from the network before buying.':
    'Aún no has pedido prestado, comprado ni donado nada. Antes de comprar, pide prestado a la red.',
  '{n} overdue · {name}': '{n} con retraso · {name}',
  'Your next requests show this as a flag; nothing is blocked.':
    'Tus próximas solicitudes lo muestran como aviso; no se bloquea nada.',
  'Open its hand-over': 'Abrir su entrega',
  'With me · {n}': 'Lo tengo yo · {n}',
  'Hide past': 'Ocultar anteriores',
  'Show past ({n})': 'Ver anteriores ({n})',
  'Nothing borrowed right now.': 'No tienes nada prestado ahora mismo.',
  'Waiting for a vote · {n}': 'Esperando una votación · {n}',
  'Search the commons': 'Buscar en los bienes comunes',
  'Search {n} items': 'Buscar entre {n} artículos',
  'All types': 'Todos los tipos',
  Status: 'Estado',
  'Any group': 'Cualquier grupo',
  'Nothing held yet. Things join the commons as gifts or through funds, kept by commons management projects.':
    'Todavía no hay nada. Las cosas entran en los bienes comunes como donaciones o mediante fondos, y las guardan los proyectos de gestión.',
  'Nothing matches. Try another word or filter.':
    'Nada coincide. Prueba otra palabra u otro filtro.',
  '{from}–{to} of {n}': '{from}–{to} de {n}',
  Previous: 'Anterior',
  'No funds under way. Any project can start one from its Commons tab.':
    'No hay fondos en marcha. Cualquier proyecto puede abrir uno desde su pestaña Bienes comunes.',
  'Where are its things kept?': '¿Dónde se guardan sus cosas?',
  'Search the storage place': 'Busca el lugar de almacenaje',
  'It puts the project on the map, with lines to what it lends and gives.':
    'Pone el proyecto en el mapa, con líneas hacia lo que presta y entrega.',
};
