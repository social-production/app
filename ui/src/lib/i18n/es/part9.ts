import type { Entry } from '../languages.ts';

export const part9: Record<string, Entry> = {
  'Seated straight away': 'Entra de inmediato',
  'Seated at the next count': 'Entra en el próximo recuento',
  '{yes} of {n} yes': '{yes} de {n} sí',
  'needs {n} more votes': { one: 'falta {n} voto más', other: 'faltan {n} votos más' },
  'Members asked for a bot review of your account':
    'Los miembros pidieron revisar si tu cuenta es un bot',
  'People are voting on whether this account belongs to a real person. You can keep posting while the review is open.':
    'La gente está votando si esta cuenta es de una persona real. Puedes seguir publicando mientras la revisión esté abierta.',
  'A review found this account is a bot': 'Una revisión concluyó que esta cuenta es un bot',
  'The account is now read-only. You can ask for one re-review from {from}.':
    'La cuenta es ahora de solo lectura. Puedes pedir una nueva revisión a partir del {from}.',
  'The bot review cleared your account': 'La revisión de bots despejó las dudas sobre tu cuenta',
  'Members agreed this account belongs to a real person.':
    'Los miembros coincidieron en que esta cuenta es de una persona real.',
  'Is {name} a real person?': '¿{name} es una persona real?',
  '{name} is in a bot review, and you share a space with them. If you know them, vote Real person or Bot on their profile.':
    'Se está revisando si {name} es un bot, y tienen un espacio en común. Si conoces a esta persona, vota «Persona real» o «Bot» en su perfil.',
  'A bot review of {name} is open': 'Hay una revisión de bots abierta sobre {name}',
  'Three full members marked {name}, so anyone can now vote Real person or Bot on their profile for up to 7 days.':
    'Tres miembros plenos marcaron a {name}, así que cualquiera puede votar «Persona real» o «Bot» en su perfil durante un máximo de 7 días.',
  'The review found {name} is a bot': 'La revisión concluyó que {name} es un bot',
  '{name} is now read-only, and their votes no longer count.':
    '{name} es ahora de solo lectura y sus votos ya no cuentan.',
  'The review cleared {name}': 'La revisión despejó las dudas sobre {name}',
  'Members agreed {name} is a real person. Bot marks on them were cleared.':
    'Los miembros coincidieron en que {name} es una persona real. Se quitaron sus marcas de bot.',
  'Connecting…': 'Conectando…',
  'Ringing…': 'Llamando…',
  'Incoming voice call': 'Llamada de voz entrante',
  'Not available right now': 'No disponible ahora',
  'On another call': 'En otra llamada',
  'Call ended': 'Llamada terminada',
  'This update was posted.': 'Esta novedad se publicó.',
  'This member was removed.': 'Se expulsó a este miembro.',
  'The request settings changed.': 'Cambiaron los ajustes de solicitudes.',
  'This change was applied.': 'Este cambio se aplicó.',
  'This moved from {from} to {to}.': 'Pasó de {from} a {to}.',
  'This moved back from {from} to {to}.': 'Volvió de {from} a {to}.',
  'This closed and its work continued as a new proposal.':
    'Se cerró y su trabajo continuó como una propuesta nueva.',
  'The proposed changes were made.': 'Se hicieron los cambios propuestos.',
  "This stayed in {from}; the move to {to} didn't pass.":
    'Se quedó en {from}; el paso a {to} no se aprobó.',
  "This stayed in {from}; going back didn't pass.":
    'Se quedó en {from}; no se aprobó volver atrás.',
  "This didn't pass, so nothing changed.": 'No se aprobó, así que no cambió nada.',
  "Nothing changed: only votes from Full members count, and there weren't enough of them.":
    'No cambió nada: solo cuentan los votos de miembros plenos y no hubo suficientes.',
  'Current location': 'Ubicación actual',
  "Your browser is blocking location for this site. Allow it in the browser's site settings, or search for a place.":
    'Tu navegador bloquea la ubicación en este sitio. Permítela en los ajustes del sitio o busca un lugar.',
  'Finding your location took too long. Try again, or search for a place.':
    'Se tardó demasiado en encontrar tu ubicación. Inténtalo de nuevo o busca un lugar.',
  "This browser can't share your location. Search for a place instead.":
    'Este navegador no puede compartir tu ubicación. Busca un lugar.',
  'Location is turned off on this device. Turn it on in settings, or search for a place.':
    'La ubicación está desactivada en este dispositivo. Actívala en los ajustes o busca un lugar.',
  "We couldn't find your location. Search for a place instead.":
    'No encontramos tu ubicación. Busca un lugar.',
  'Your map app': 'Tu app de mapas',
  'First come, first served': 'Por orden de llegada',
  'Each hand-out serves an item’s list in the order people joined it.':
    'Cada reparto atiende la lista de un artículo en el orden en que la gente se apuntó.',
  Lottery: 'Sorteo',
  'When a hand-out starts, a draw anyone can check picks who gets what’s in stock. Later arrivals get any left over.':
    'Cuando empieza un reparto, un sorteo que cualquiera puede comprobar decide quién recibe lo que hay. Quien llega después recibe lo que sobre.',
  'Equal shares': 'Partes iguales',
  'Everyone on an item’s list when a hand-out starts splits it. Later arrivals get any left over.':
    'Lo reparten entre quienes estén en la lista del artículo cuando empieza el reparto. Quien llega después recibe lo que sobre.',
  'Open commons': 'Libre acceso',
  'No list: take what you need, on trust. A pantry, a library, a seed bank.':
    'Sin lista: coge lo que necesites, con confianza. Una despensa, una biblioteca, un banco de semillas.',
  'Deliver to other projects': 'Entregar a otros proyectos',
  'Each batch names a project it goes to, such as a warehouse, which shares it by its own methods.':
    'Cada lote indica a qué proyecto va, por ejemplo un almacén, que lo comparte a su manera.',
  'How can it be shared?': '¿Cómo se puede compartir?',
  'Tick all that apply. No amounts here: during Activity, whoever makes something adds it from the + menu, picks one of these, and members confirm it.':
    'Marca todas las que valgan. Aquí no van cantidades: durante la Actividad, quien produce algo lo añade desde el menú +, elige una de estas formas y los miembros lo confirman.',
  'No methods': 'Ninguna forma',
  'about {n}': 'unos {n}',
  Basics: 'Lo básico',
  'What is happening?': '¿Qué va a pasar?',
  'Who is it for?': '¿Para quién es?',
  Tags: 'Etiquetas',
  'Where should people find it?': '¿Dónde debería encontrarlo la gente?',
  'Where does it happen?': '¿Dónde es?',
  Overview: 'Resumen',
  'Check and publish': 'Revisar y publicar',
  'Who can find it?': '¿Quién puede encontrarlo?',
  'Who is invited?': '¿A quién invitas?',
  'Who runs it?': '¿Quién lo organiza?',
  'When is it, and what happens?': '¿Cuándo es y qué pasa?',
  'Add a plan title.': 'Añade un título al plan.',
  'Add a plan description.': 'Añade una descripción al plan.',
  'Add a location for the event plan.': 'Añade un lugar al plan del evento.',
  'Choose the event date.': 'Elige la fecha del evento.',
  'Choose both the start date and end date.': 'Elige la fecha de inicio y la de fin.',
  'Choose a start time.': 'Elige una hora de inicio.',
  'Choose a finish time.': 'Elige una hora de fin.',
  'Event plans cannot start in the past.': 'Los planes de eventos no pueden empezar en el pasado.',
  'Finish must be after the event start.': 'El fin debe ser posterior al inicio del evento.',
  'Finish every stage you start.': 'Termina todas las etapas que empieces.',
  'Add at least one stage with both a title and details.':
    'Añade al menos una etapa con título y detalles.',
  'Choose a date.': 'Elige una fecha.',
  'Choose a start and end date.': 'Elige una fecha de inicio y otra de fin.',
  'Choose a start and finish time.': 'Elige una hora de inicio y otra de fin.',
  'The finish must be after the start.': 'El fin debe ser posterior al inicio.',
  Projects: 'Proyectos',
  Events: 'Eventos',
  Meetups: 'Encuentros',
  Threads: 'Hilos',
  Posts: 'Publicaciones',
  Trending: 'Tendencias',
  'Most recent': 'Más recientes',
  'All time': 'Siempre',
  'Spotted a bug or have an idea? Add it here for everyone to vote on.':
    '¿Has visto un error o tienes una idea? Añádela aquí para que todos la voten.',
  'No bugs reported yet': 'Aún no hay errores',
  'No suggestions yet': 'Aún no hay sugerencias',
  'No feedback yet': 'Aún no hay opiniones',
  'If this passes, this update is posted.': 'Si se aprueba, se publica esta novedad.',
  'If this passes, this member is removed.': 'Si se aprueba, se expulsa a este miembro.',
  'If this passes, the request settings change.':
    'Si se aprueba, cambian los ajustes de solicitudes.',
  'If this passes, this change is applied.': 'Si se aprueba, se aplica este cambio.',
  'If this passes, this moves from {from} to {to}.': 'Si se aprueba, pasa de {from} a {to}.',
  'If this passes, this closes and its work continues as a new proposal.':
    'Si se aprueba, esto se cierra y su trabajo continúa como una propuesta nueva.',
  'If this passes, the pinned items change.': 'Si se aprueba, cambia lo que está fijado.',
  title: 'título',
  description: 'descripción',
  location: 'lugar',
  details: 'detalles',
  'If this passes, the {list} changes. Everything else stays as it is.':
    'Si se aprueba, cambia: {list}. Todo lo demás queda como está.',
  'If this passes, the {list} change. Everything else stays as it is.':
    'Si se aprueba, cambian: {list}. Todo lo demás queda como está.',
  'Request approved by both': 'Solicitud aprobada por ambos',
  'Both sides vote on the request': 'Ambas partes votan la solicitud',
  Sent: 'Enviado',
  'A member of the group that keeps it signs, with a photo':
    'Firma, con una foto, un miembro del grupo que lo guarda',
  Received: 'Recibido',
  'A member of the borrowing side signs, with a photo':
    'Firma, con una foto, un miembro de quienes lo piden',
  'Back with its group': 'De vuelta con su grupo',
  'Only the group that keeps it signs a return': 'Solo el grupo que lo guarda firma una devolución',
  "Use 2–32 characters: letters in any alphabet, numbers, single spaces, and - _ ' . between words. Start and end with a letter or number.":
    "Usa de 2 a 32 caracteres: letras de cualquier alfabeto, números, espacios sueltos y - _ ' . entre palabras. Empieza y termina con una letra o un número.",
  'Username is required': 'El nombre de usuario es obligatorio',
  'Username must be {min}–{max} characters':
    'El nombre de usuario debe tener entre {min} y {max} caracteres',
  'Your request': 'Tu solicitud',
  'Time TBD': 'Hora por decidir',
  'Update decision': 'Decisión sobre novedad',
  'Edit decision': 'Decisión sobre edición',
  'Return to {phase}': 'Volver a {phase}',
  'Convert to a new proposal': 'Convertir en una propuesta nueva',
  'Close project': 'Cerrar proyecto',
  '{percent}% approval needed': 'Se necesita un {percent}% de aprobación',
  'Enough yes votes so far': 'Suficientes síes hasta ahora',
  'Needs {n} more yes': 'Faltan {n} síes',
};
