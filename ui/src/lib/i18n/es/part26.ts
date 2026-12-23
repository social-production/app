import type { Entry } from '../languages.ts';

export const part26: Record<string, Entry> = {
  'A timed request has a start and a finish': 'Una solicitud con hora tiene inicio y fin',
  "Only the body's purchasers hold its payment key.":
    'Solo los responsables de compras de la entidad tienen su clave de pagos.',
  'Paste a restricted key from Stripe: it starts with rk_live_ or rk_test_.':
    'Pega una clave restringida de Stripe: empieza por rk_live_ o rk_test_.',
  "Only the body's purchasers open its project.":
    'Solo los responsables de compras de la entidad abren su proyecto.',
  "That holding body isn't listed (yet).": 'Esa entidad titular no está en la lista (todavía).',
  "The body's project opens once the network approves it.":
    'El proyecto de la entidad se abre cuando la red la aprueba.',
  "This body's project is already open.": 'El proyecto de esta entidad ya está abierto.',
  'Board candidate/member not found': 'No se encontró esa candidatura o ese miembro',
  'Volunteering as a moderator': 'Ofrecerse para moderar',
  'Voting on moderators': 'Votar sobre la moderación',
  "You can't vote on yourself.": 'No puedes votar sobre ti.',
  'A community review found this account is a bot, so it is read-only.':
    'Una revisión de la comunidad concluyó que esta cuenta es un bot, así que es de solo lectura.',
  'A re-review opens 30 days after the review':
    'Se puede pedir una nueva revisión 30 días después de la anterior',
  "A review cleared this account, so you can't mark it again for 30 days.":
    'Una revisión despejó las dudas sobre esta cuenta, así que no puedes volver a marcarla durante 30 días.',
  'A review is already open': 'Ya hay una revisión abierta',
  'Marking as a bot opens once a full member vouches for you.':
    'Podrás marcar bots cuando un miembro pleno te avale.',
  'No open review': 'No hay ninguna revisión abierta',
  'The one re-review has been used': 'Ya se usó la única nueva revisión posible',
  "This account isn't paused": 'Esta cuenta no está en pausa',
  "You can't mark yourself.": 'No puedes marcarte a ti.',
  "You can't vote on your own review": 'No puedes votar en tu propia revisión',
  'You can only pair your own device.': 'Solo puedes vincular tu propio dispositivo.',
  'You cannot follow yourself': 'No puedes seguirte a ti',
  'Only its author can delete it.': 'Solo puede eliminarlo quien lo creó.',
  'Only posts and threads can be deleted.': 'Solo se pueden eliminar publicaciones e hilos.',
  "That isn't listed.": 'Eso no está en la lista.',
  "That project isn't listed.": 'Ese proyecto no está en la lista.',
  'There is no privacy switch called {}.': 'No existe ningún ajuste de privacidad llamado {}.',
  'Founding seat': 'Puesto fundador',
  'Not yet: {e}. Or ask {VOUCHES_FOR_FULL} full members to vouch.':
    'Todavía no: {e}. O pide a {VOUCHES_FOR_FULL} miembros plenos que te avalen.',
  "Someone you vouched for was found to be a bot, so you can't vouch for 30 days.":
    'Se concluyó que alguien a quien avalaste es un bot, así que no puedes avalar durante 30 días.',
  'You already have full standing.': 'Ya eres miembro pleno.',
  "You can't vouch for yourself.": 'No puedes avalarte a ti.',
  'The answer is too long.': 'La respuesta es demasiado larga.',
  'The query is too long.': 'La búsqueda es demasiado larga.',
  'Unknown index route.': 'Ruta de índice desconocida.',
  'A notice needs a short kind and category.': 'Un aviso necesita un tipo y una categoría cortos.',
  'A notice needs a title, and its text must be short.':
    'Un aviso necesita un título, y su texto debe ser corto.',
  "A notice's link must be a path in the app.":
    'El enlace de un aviso debe ser una ruta de la app.',
  'Availability rule not found': 'No se encontró esa disponibilidad',
  'Booked through a service request.': 'Reservado mediante una solicitud de servicio.',
  'Join the project to take part in activities.':
    'Únete al proyecto para participar en sus actividades.',
  'Only collective services plan requests into activities.':
    'Solo los servicios colectivos convierten solicitudes en actividades.',
  'Only personal-service projects support availability rules':
    'Solo los servicios personales tienen horarios de disponibilidad',
  'Only the service creator can edit availability':
    'Solo quien creó el servicio puede editar la disponibilidad',
  'Someone else plans your request.': 'Tu solicitud la planifica otra persona.',
  "This project isn't set up.": 'Este proyecto no está configurado.',
  'Activity has not ended yet': 'La actividad aún no ha terminado',
  'Only assigned participants can set participant completion':
    'Solo los participantes asignados pueden confirmar su asistencia',
  "This activity hasn't reached your node yet.": 'Esta actividad aún no ha llegado a tu nodo.',
  'Only participants or the requester can rate activities':
    'Solo pueden valorar las actividades los participantes o quien la solicitó',
  'Activities can only be created during the activity phase':
    'Las actividades solo se pueden crear en la fase de actividad',
  'An activity has to start in the future.': 'Una actividad tiene que empezar en el futuro.',
  'No such role.': 'Ese rol no existe.',
  'Only project members can suggest a role':
    'Solo los miembros del proyecto pueden proponer a alguien para un rol',
  'Only the creator or chosen organizers can create activities for this event':
    'Solo quien lo creó o quienes organizan pueden crear actividades en este evento',
  "Only the person asking adds a help request's activity.":
    'Solo quien pide ayuda añade la actividad de su petición.',
  'Only the person offering this service adds its activities.':
    'Solo quien ofrece este servicio añade sus actividades.',
  'Only the suggested user can decline': 'Solo puede rechazarla la persona propuesta',
  'Role is already full': 'El rol ya está completo',
  'Role not found': 'No se encontró el rol',
  'Roles are locked once an activity has ended.':
    'Los roles se bloquean cuando termina una actividad.',
  'Suggest someone else for this role': 'Propón a otra persona para este rol',
  "This suggestion hasn't reached your node yet.": 'Esta propuesta aún no ha llegado a tu nodo.',
  "Threads and posts don't have activities.":
    'Los hilos y las publicaciones no tienen actividades.',
  'You already have a role in this activity.': 'Ya tienes un rol en esta actividad.',
  "That asset isn't recorded.": 'Ese bien no está registrado.',
  "That holding body isn't approved, so it can't hold new assets or funds.":
    'Esa entidad titular no está aprobada, así que no puede tener nuevos bienes ni fondos.',
  'Record assets in the project that manages them.':
    'Registra los bienes en el proyecto que los gestiona.',
  'Start a fund from the project raising it.': 'Abre el fondo desde el proyecto que lo reúne.',
  'That payment is already recorded.': 'Ese pago ya está registrado.',
  'That message was deleted.': 'Ese mensaje se eliminó.',
  'Too many comments at once.': 'Demasiados comentarios a la vez.',
  'A title is 1–200 characters.': 'Un título tiene de 1 a 200 caracteres.',
  'Add up to {PHOTOS_MAX} photos.': 'Añade hasta {PHOTOS_MAX} fotos.',
  'Only its author can change this.': 'Solo puede cambiarlo quien lo creó.',
  'This already has its photos.': 'Esto ya tiene sus fotos.',
  'Only full members vote on reports.': 'Solo los miembros plenos votan las denuncias.',
  'No space chosen for this call.': 'No se eligió ningún espacio para esta llamada.',
  "This comment isn't here yet. Try again in a moment.":
    'Este comentario aún no ha llegado. Inténtalo de nuevo en un momento.',
  'Join the project to propose changes.': 'Únete al proyecto para proponer cambios.',
  'Every member from when this was proposed is already counted.':
    'Ya cuentan todos los miembros que había cuando se propuso.',
  'Join the project to challenge a decision.': 'Únete al proyecto para impugnar una decisión.',
  'The time to challenge this decision has passed.':
    'Ya pasó el plazo para impugnar esta decisión.',
  "This proposal hasn't reached your node yet.": 'Esta propuesta aún no ha llegado a tu nodo.',
  'Its list opens once members confirm it.': 'Su lista se abre cuando los miembros lo confirman.',
  'This one has no list: take what you need.': 'Este no tiene lista: coge lo que necesites.',
  "You're already on the list.": 'Ya estás en la lista.',
  "Nothing's left at this hand-out.": 'No queda nada en este reparto.',
  'Only {l} left for them.': 'Solo quedan {l} para esta persona.',
  'People are ticked off while the hand-out is under way.':
    'Se marca a la gente mientras el reparto está en marcha.',
  "They said they didn't get one. Talk it through; they can tick themselves.":
    'Esta persona dijo que no recibió uno. Háblenlo; puede marcarse por su cuenta.',
  "They're already ticked off at this hand-out.": 'Ya tiene su marca en este reparto.',
  "They're not on the list.": 'No está en la lista.',
  "This isn't in stock.": 'Esto no está en existencias.',
  'Cannot link a record to itself.': 'No se puede enlazar algo consigo mismo.',
  'Keep the link label to 120 characters.':
    'La etiqueta del enlace no puede pasar de 120 caracteres.',
  'Link not found.': 'No se encontró el enlace.',
  'Only project members can perform this action.':
    'Solo los miembros del proyecto pueden hacer esto.',
  'Only the creator or co-organizers can link this event.':
    'Solo quien lo creó o quienes coorganizan pueden enlazar este evento.',
  'Say why these should be linked.': 'Di por qué deberían enlazarse.',
  'A project can only move to its next phase.': 'Un proyecto solo puede pasar a su fase siguiente.',
  'A project can only return to an earlier planning phase.':
    'Un proyecto solo puede volver a una fase de planificación anterior.',
  'A project converts after its Proposal phase and before it closes.':
    'Un proyecto se convierte después de su fase de Propuesta y antes de cerrarse.',
  'A vote is already open — approve or reject it first.':
    'Ya hay una votación abierta: apruébala o recházala primero.',
  'Add a reason before submitting this conversion.':
    'Añade un motivo antes de enviar esta conversión.',
  'Add a reason before submitting this return request.':
    'Añade un motivo antes de enviar esta vuelta atrás.',
  'An approved plan is required before advancing this project phase.':
    'Hace falta un plan aprobado antes de avanzar de fase.',
  'It has already moved: it is in {} now.': 'Ya ha avanzado: ahora está en {}.',
  "Organizer-controlled events can't return to Proposal.":
    'Los eventos controlados por la organización no pueden volver a Propuesta.',
  'Planning opens once support is above 66% of all signals.':
    'La planificación se abre cuando el apoyo supera el 66% de todas las señales.',
  'A rating is between 1 and 5.': 'Una valoración va de 1 a 5.',
  'Join the project to rate its plans.': 'Únete al proyecto para valorar sus planes.',
  'Only plans are rated.': 'Solo se valoran los planes.',
  'Plans can only be submitted during the matching lifecycle phase.':
    'Los planes solo se pueden enviar durante su fase.',
  "This plan hasn't reached your node yet.": 'Este plan aún no ha llegado a tu nodo.',
  'This project mode does not take this kind of plan.':
    'Este tipo de proyecto no admite esta clase de plan.',
  'Unknown plan criterion.': 'Criterio de plan desconocido.',
  'On #platform projects platform moderators merge; there is no capability to grant':
    'En los proyectos de #platform fusionan los moderadores de la plataforma; no hay permiso que conceder',
  'Only members with merge capability can record merges':
    'Solo los miembros con permiso para fusionar pueden registrar fusiones',
  'Only platform moderators record merges on #platform projects':
    'Solo los moderadores de la plataforma registran fusiones en los proyectos de #platform',
  'Only project members can perform this action':
    'Solo los miembros del proyecto pueden hacer esto',
  'Pull request must be approved before merge recording':
    'La pull request debe aprobarse antes de registrar la fusión',
  'Related pull request not found': 'No se encontró la pull request relacionada',
  'Software governance requires a software project':
    'Las decisiones sobre software necesitan un proyecto de software',
  'It can only follow a batch of this project.': 'Solo puede seguir a un lote de este proyecto.',
  'Members are already voting on this arrival.': 'Los miembros ya están votando esta llegada.',
  "Members check what's in stock.": 'Los miembros comprueban lo que hay en existencias.',
  'Only a delivery to this project arrives.': 'Solo llega una entrega a este proyecto.',
  'Pick one of the ways the distribution plan allows.':
    'Elige una de las formas que permite el plan de distribución.',
};
