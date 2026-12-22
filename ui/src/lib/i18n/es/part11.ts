import type { Entry } from '../languages.ts';

export const part11: Record<string, Entry> = {
  '{name} mentioned you in a chat.': '{name} te mencionó en un chat.',
  '{name} mentioned you in {title}.': '{name} te mencionó en {title}.',
  'New follower': 'Nuevo seguidor',
  'Follow request': 'Solicitud de seguimiento',
  'started following you.': 'empezó a seguirte.',
  'requested to follow you.': 'quiere seguirte.',
  'Follow request accepted': 'Solicitud de seguimiento aceptada',
  'accepted your follow request.': 'aceptó tu solicitud de seguimiento.',
  'A Stripe link starts with https://buy.stripe.com/':
    'Un enlace de Stripe empieza por https://buy.stripe.com/',
  'A PayPal link starts with https://paypal.me/ or https://www.paypal.com/':
    'Un enlace de PayPal empieza por https://paypal.me/ o https://www.paypal.com/',
  'A payment page link starts with https://': 'Un enlace a una página de pago empieza por https://',
  'All payment details together fit in 500 characters.':
    'Todos los datos de pago juntos deben caber en 500 caracteres.',
  'Pay by card (Stripe)': 'Pagar con tarjeta (Stripe)',
  'Pay with PayPal': 'Pagar con PayPal',
  'Pay on its payment page': 'Pagar en su página de pago',
  '{a} and {b}': '{a} y {b}',
  '{names} and {more} more': '{names} y {more} más',
  'Define what this project should achieve and how strongly members care about each value.':
    'Definir qué debería lograr este proyecto y cuánto importa cada valor a los miembros.',
  'Turn agreed values into a concrete production or operations plan.':
    'Convertir los valores acordados en un plan concreto de producción o de funcionamiento.',
  'Decide how outputs reach the people who need them.':
    'Decidir cómo llega lo producido a quienes lo necesitan.',
  'Prepare inventory, materials, and acquisition steps before execution.':
    'Preparar existencias, materiales y compras antes de empezar.',
  'Make it together, then share what’s made: plan sessions, register what was produced, and hand it out.':
    'Hacerlo en común y compartir el resultado: planificar sesiones, registrar lo producido y repartirlo.',
  'Confirm execution is complete and ready for final closure.':
    'Confirmar que el trabajo está terminado y listo para el cierre final.',
  'The project has finished its lifecycle and is archived for reference.':
    'El proyecto ha terminado su recorrido y queda archivado para consulta.',
  'Define how the service will operate day to day.':
    'Definir cómo funcionará el servicio en el día a día.',
  'Decide who can access the service and under what conditions.':
    'Decidir quién puede usar el servicio y en qué condiciones.',
  'Run the service: anyone can ask for help in Requests, and members plan each request into a session.':
    'Prestar el servicio: cualquiera puede pedir ayuda en Solicitudes, y los miembros convierten cada solicitud en una sesión.',
  'One person offers this service.': 'Una sola persona ofrece este servicio.',
  'This personal service is closed and no longer takes requests.':
    'Este servicio personal está cerrado y ya no acepta solicitudes.',
  'Gather interest and name the values this should serve.':
    'Reunir interés y nombrar los valores a los que debería servir.',
  'The leading plan decides what this becomes: a project, a service or an event.':
    'El plan más votado decide en qué se convierte: un proyecto, un servicio o un evento.',
  'Gather interest and define the values this event should optimize for.':
    'Reunir interés y definir los valores que debería cuidar este evento.',
  'Propose schedules, locations, and staged plans for the event.':
    'Proponer horarios, lugares y planes por etapas para el evento.',
  'Run scheduled event activities and fill roles.':
    'Llevar a cabo las actividades programadas y cubrir los roles.',
  'The event has ended; outcomes and history remain visible.':
    'El evento ha terminado; sus resultados y su historial siguen visibles.',
  'Meet up: every session is on the calendar, so join one or add the next.':
    'Reunirse: todas las sesiones están en el calendario, así que únete a una o añade la siguiente.',
  'Build it together: plan work sessions, open pull requests and merge them.':
    'Construirlo en común: planificar sesiones de trabajo, abrir pull requests y fusionarlas.',
  'Look after the assets: record gifts, run funds and lend things out.':
    'Cuidar de los bienes: registrar donaciones, llevar fondos y prestar cosas.',
  'Current phase': 'Fase actual',
  Upcoming: 'Próximamente',
  Complete: 'Completada',
  'Planning cannot advance until a plan clears quorum and approval.':
    'La planificación no puede avanzar hasta que un plan alcance el quórum y se apruebe.',
  'distribution or access plan': 'plan de distribución o de acceso',
  'production or operations plan': 'plan de producción o de funcionamiento',
  'This project needs an approved {kind} before it can advance.':
    'Este proyecto necesita aprobar un {kind} para poder avanzar.',
  'A {kind} is waiting on quorum before this project can advance.':
    'Un {kind} espera el quórum para que este proyecto pueda avanzar.',
  'Check it, then send it to a vote': 'Revísalo y envíalo a votación',
  'What support does it answer?': '¿A qué apoyo responde?',
  'Say how this plan meets the support people have shown, and what gap remains.':
    'Di cómo responde este plan al apoyo que ha mostrado la gente y qué queda por cubrir.',
  'What are the stages?': '¿Cuáles son las etapas?',
  'Each stage gets a title and what happens in it. Hold ⠿ to reorder.':
    'Cada etapa tiene un título y lo que pasa en ella. Mantén pulsado ⠿ para reordenar.',
  'Which date should the event use?': '¿Qué fecha debería tener el evento?',
  'What date range should the event cover?': '¿Qué días debería abarcar el evento?',
  'What are the start and finish times?': '¿A qué hora empieza y termina?',
  'Marked plan days become the days where activity can be scheduled from the calendar.':
    'En los días marcados en el plan se podrán programar actividades desde el calendario.',
  'What is this plan called, and what does it do?': '¿Cómo se llama este plan y qué hace?',
  'A clear title, and what will happen.': 'Un título claro y lo que va a pasar.',
  'One day, or several days in a row.': 'Un día o varios seguidos.',
  'Where will this event happen?': '¿Dónde será este evento?',
  'What is this meetup called, and what happens?': '¿Cómo se llama este encuentro y qué se hace?',
  'A clear title, and what people do when they meet.':
    'Un título claro y lo que se hace en cada reunión.',
  'Members add each session as an activity, and people sign up to the ones they come to.':
    'Los miembros añaden cada sesión como actividad, y la gente se apunta a las que va a ir.',
  'Where do you meet?': '¿Dónde se reúnen?',
  'What is this plan called, and what does it deliver?': '¿Cómo se llama este plan y qué entrega?',
  'A clear title, and how people will get what is made.':
    'Un título claro y cómo recibirá la gente lo que se produce.',
  'A clear title, and what will be made and how.': 'Un título claro, qué se va a hacer y cómo.',
  'Where will distribution or access happen?': '¿Dónde será la distribución o el acceso?',
  'This can be the same address as the production plan location.':
    'Puede ser la misma dirección que la del plan de producción.',
  'What type of production plan is this?': '¿Qué tipo de plan de producción es?',
  'Where will production or operations happen?': '¿Dónde será la producción o el funcionamiento?',
  'Choose the primary project or production site.':
    'Elige el lugar principal del proyecto o de la producción.',
  'What is the official repository URL?': '¿Cuál es la URL del repositorio oficial?',
  'Link a public repository under AGPL v3. Assessors need a place they can verify, and the license keeps the software in the commons.':
    'Enlaza un repositorio público con licencia AGPL v3. Quienes evalúan necesitan un sitio que puedan comprobar, y la licencia mantiene el software en común.',
  'Will this service take requests?': '¿Aceptará solicitudes este servicio?',
  'People outside the service can ask it for something. Members can change this later by a vote.':
    'Gente de fuera del servicio puede pedirle algo. Los miembros pueden cambiarlo más adelante con una votación.',
  'Plan became leading': 'El plan va en cabeza',
  'A vote passed and your plan is now leading.':
    'Se aprobó una votación y tu plan va ahora en cabeza.',
  'A vote passed and your event plan is now leading.':
    'Se aprobó una votación y tu plan de evento va ahora en cabeza.',
  'From {day}': 'Desde el {day}',
  'Until {day}': 'Hasta el {day}',
  '{n} stages': { one: '{n} etapa', other: '{n} etapas' },
  'production plan': 'plan de producción',
  'distribution plan': 'plan de distribución',
  'operations plan': 'plan de funcionamiento',
  'access plan': 'plan de acceso',
  'event plan': 'plan de evento',
  Standard: 'Estándar',
  Software: 'Software',
  'Commons management': 'Gestión de bienes comunes',
  project: 'proyecto',
  service: 'servicio',
  'Standard {noun}': '{noun} estándar',
  'Software {noun}': '{noun} de software',
  'Build or produce something new. Makes this a project.':
    'Construir o producir algo nuevo. Lo convierte en un proyecto.',
  'a project': 'un proyecto',
  'Operations plan': 'Plan de funcionamiento',
  'Run or maintain something in use. Makes this a service.':
    'Hacer funcionar o mantener algo en uso. Lo convierte en un servicio.',
  'a service': 'un servicio',
  'Event plan': 'Plan de evento',
  'Happens on a set date or dates. Makes this a public event.':
    'Ocurre en una o varias fechas fijas. Lo convierte en un evento público.',
  'a public event': 'un evento público',
  'Meetup plan': 'Plan de encuentros',
  'Meets regularly or whenever; members add sessions. Makes this a meetup.':
    'Se reúne con regularidad o cuando sea; los miembros añaden sesiones. Lo convierte en un encuentro.',
  'a meetup': 'un encuentro',
  'makes this {kind}': 'lo convierte en {kind}',
  'Not really': 'No mucho',
  Unsure: 'No lo sé',
  Mostly: 'Casi del todo',
  'Yes, fully': 'Sí, del todo',
  Clarity: 'Claridad',
  'Clear what and why?': '¿Está claro qué y por qué?',
  Achievable: 'Viable',
  'Realistically achievable?': '¿Es realmente viable?',
  Timing: 'Plazos',
  'Timing realistic?': '¿Los plazos son realistas?',
  'Place appropriate and accessible?': '¿El lugar es adecuado y accesible?',
  Approach: 'Método',
  'Production approach appropriate?': '¿La forma de producir es adecuada?',
  'Repository clear enough?': '¿El repositorio está claro?',
  Access: 'Acceso',
  'Access and requests appropriate?': '¿El acceso y las solicitudes son adecuados?',
  'Shared value': 'Valor compartido',
  'How well does it satisfy "{value}"?': '¿Cumple bien «{value}»?',
  'Not rated': 'Sin valorar',
  Leading: 'En cabeza',
  Tied: 'Empatado',
  '{percent}% approved · {yes} yes · {no} no': '{percent}% aprobado · {yes} sí · {no} no',
  'Activity here is for direct mutual use only. Do not charge fees, sell outputs, gate participation with money, or use this to earn income.':
    'Lo que se hace aquí es solo para uso directo y mutuo. No cobres cuotas, no vendas lo producido, no condiciones la participación al dinero ni uses esto para obtener ingresos.',
  'Projects and services on Social Production are for direct community use. Nothing produced or offered may be sold, and pooled costs cover materials only — not profit.':
    'Los proyectos y servicios de Social Production son para uso directo de la comunidad. Nada de lo que se produce u ofrece se puede vender, y los gastos compartidos cubren solo materiales, no beneficios.',
  'Events must stay free to join. Do not plan ticket sales, paid entry, or paid facilitation through this platform.':
    'Los eventos deben ser siempre gratuitos. No planifiques venta de entradas, acceso de pago ni dinamización pagada a través de esta plataforma.',
};
