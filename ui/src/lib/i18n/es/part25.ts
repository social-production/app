import type { Entry } from '../languages.ts';

export const part25: Record<string, Entry> = {
  'The app did not open the account.': 'La app no abrió la cuenta.',
  'The server answered {status}.': 'El servidor respondió {status}.',
  'The site is updating. Please try again in a minute.':
    'El sitio se está actualizando. Inténtalo de nuevo en un minuto.',
  'IndexedDB unavailable': 'IndexedDB no disponible',
  'IndexedDB request failed': 'Falló la solicitud a IndexedDB',
  'No passkey was created.': 'No se creó ninguna llave de acceso.',
  'No passkey was chosen.': 'No se eligió ninguna llave de acceso.',
  'That recovery phrase is not valid.': 'Esa frase de recuperación no es válida.',
  'Word {n} “{word}”': 'Palabra {n} «{word}»',
  'The address must start with https://': 'La dirección debe empezar por https://',
  'No inbox cell.': 'No hay celda de bandeja de entrada.',
  'Map tiles could not be loaded from the internet (Carto basemaps). Local auth and feeds can still work — check DNS, firewall, VPN, or ad-blockers if the rest of the app is fine.':
    'No se pudieron cargar los mapas desde internet (Carto basemaps). Las cuentas y el inicio pueden seguir funcionando: revisa DNS, cortafuegos, VPN o bloqueadores si el resto de la app va bien.',
  'Show who made this map': 'Ver quién hizo este mapa',
  'Map marker': 'Marca del mapa',
  'Drag to turn the map, tap to face north':
    'Arrastra para girar el mapa, toca para mirar al norte',
  'Zoom in': 'Acercar',
  'Zoom out': 'Alejar',
  'Map tiles could not be loaded.': 'No se pudieron cargar los mapas.',
  '{n}/{total} committed': '{n}/{total} confirmados',
  'Join this project first.': 'Únete primero a este proyecto.',
  'No one is called {name}.': 'No hay nadie que se llame {name}.',
  'This file is still on its way. Try again in a moment.':
    'Este archivo aún está en camino. Inténtalo de nuevo en un momento.',
  'Near you': 'Cerca de ti',
  'In your channels': 'En tus canales',
  'In {name}': 'En {name}',
  'The passkey step was cancelled or timed out.':
    'El paso de la llave de acceso se canceló o tardó demasiado.',
  'Not allowed': 'No permitido',
  'This account was deactivated, so it can no longer sign in.':
    'Esta cuenta se desactivó, así que ya no puede iniciar sesión.',
  'Another project': 'Otro proyecto',
  "The other project's side of this link hasn't arrived yet.":
    'Aún no ha llegado la parte de este enlace del otro proyecto.',
  'Could not search places right now.': 'No se pueden buscar lugares ahora mismo.',
  'Too many searches. Wait a moment and try again.':
    'Demasiadas búsquedas. Espera un momento e inténtalo de nuevo.',
  'Too many IP location requests. Wait a moment and try again.':
    'Demasiadas solicitudes de ubicación por IP. Espera un momento e inténtalo de nuevo.',
  'IP location is unavailable on localhost. Use search or device location, or try again from a network address.':
    'La ubicación por IP no está disponible en localhost. Usa la búsqueda o la ubicación del dispositivo, o prueba desde una dirección de red.',
  'IP location is unavailable right now.': 'La ubicación por IP no está disponible ahora mismo.',
  'New members can start 10 projects per 7 days; full members have no limit.':
    'Los miembros nuevos pueden empezar 10 proyectos cada 7 días; los miembros plenos no tienen límite.',
  "That project isn't listed (yet). Try again in a moment.":
    'Ese proyecto no está en la lista (todavía). Inténtalo de nuevo en un momento.',
  'That project has no charter yet.': 'Ese proyecto aún no tiene acta de creación.',
  'That handle is already used by a channel or community':
    'Esa dirección ya la usa un canal o una comunidad',
  'Say how much, and how it’s shared.': 'Di cuánto hay y cómo se comparte.',
  'Something new is waiting for you.': 'Hay algo nuevo esperándote.',
  'Turn notifications off for the app in your phone’s settings.':
    'Desactiva las notificaciones de la app en los ajustes de tu teléfono.',
  'Notifications are off for the app in your system settings.':
    'Las notificaciones de la app están desactivadas en los ajustes del sistema.',
  'Notifications are blocked for this site in your browser settings.':
    'Las notificaciones de este sitio están bloqueadas en los ajustes del navegador.',
  "This page isn't available": 'Esta página no está disponible',
  'This page could not open': 'No se pudo abrir esta página',
  'It may be private, or it may have been removed.':
    'Puede que sea privada o que se haya retirado.',
  'Check your connection, then reload the page.': 'Comprueba tu conexión y recarga la página.',
  'Go home': 'Ir al inicio',
  'Files must be 10MB or smaller': 'Los archivos deben pesar 10 MB o menos',
  'Photos must be 1MB or smaller': 'Las fotos deben pesar 1 MB o menos',
  'The file is empty': 'El archivo está vacío',
  'Use a JPEG, PNG, or WebP photo': 'Usa una foto JPEG, PNG o WebP',
  'Videos are not supported yet': 'Todavía no se admiten vídeos',
  'You can attach up to {ATTACHMENTS_MAX} files':
    'Puedes adjuntar hasta {ATTACHMENTS_MAX} archivos',
  'A call lasts at most a day': 'Una llamada dura como máximo un día',
  'A call needs a short id': 'Una llamada necesita un ID corto',
  'Only a completed call has a length': 'Solo una llamada terminada tiene duración',
  'Unknown call outcome': 'Resultado de llamada desconocido',
  "Username can't start or end with a space":
    'El nombre de usuario no puede empezar ni terminar con un espacio',
  'Username cannot contain spaces': 'El nombre de usuario no puede llevar espacios',
  'Username must be {HANDLE_MIN}–{HANDLE_MAX} characters':
    'El nombre de usuario debe tener entre {HANDLE_MIN} y {HANDLE_MAX} caracteres',
  'Username must be {USERNAME_MIN}–{USERNAME_MAX} characters':
    'El nombre de usuario debe tener entre {USERNAME_MIN} y {USERNAME_MAX} caracteres',
  'Propose severing this link.': 'Propón romper este enlace.',
  'Access Plan': 'Plan de acceso',
  'Distribution Plan': 'Plan de distribución',
  'Does the plan clearly explain what will happen and why?':
    '¿El plan explica con claridad qué va a pasar y por qué?',
  'Does this plan seem realistically achievable?': '¿Este plan parece realmente viable?',
  'Is the access and request approach appropriate?':
    '¿El acceso y la forma de pedir son adecuados?',
  'Is the location appropriate and accessible?': '¿El lugar es adecuado y accesible?',
  'Is the proposed production approach appropriate?':
    '¿La forma de producir propuesta es adecuada?',
  'Is the repository/setup clear enough?': '¿El repositorio y su configuración están claros?',
  'Is the timing and schedule realistic?': '¿Los plazos y el horario son realistas?',
  "Maintain and upgrade the network's software: review pull requests, merge them and publish updates.":
    'Mantener y mejorar el software de la red: revisar pull requests, fusionarlas y publicar actualizaciones.',
  'Network software': 'Software de la red',
  'A reason is at most {REASON_MAX} characters':
    'Un motivo tiene como máximo {REASON_MAX} caracteres',
  'A request names its service': 'Una solicitud indica su servicio',
  'A request needs a title of at most {TITLE_MAX} characters':
    'Una solicitud necesita un título de {TITLE_MAX} caracteres como máximo',
  'A request needs details of at most {BODY_MAX} characters':
    'Una solicitud necesita detalles de {BODY_MAX} caracteres como máximo',
  'Only a decline has a reason': 'Solo un rechazo lleva motivo',
  'The finish time must be after the start time':
    'La hora de fin debe ser posterior a la de inicio',
  'Unknown request status': 'Estado de solicitud desconocido',
  'A reason is required for governed request settings changes':
    'Hace falta un motivo para cambiar los ajustes de solicitudes que se votan',
  'Only service projects support service requests':
    'Solo los proyectos de servicio admiten solicitudes',
  'Unknown request mode': 'Modo de solicitud desconocido',
  'A merge ID': 'Un ID de fusión',
  'A merge link': 'Un enlace de fusión',
  "A pull request's ID": 'El ID de una pull request',
  "A pull request's link": 'El enlace de una pull request',
  "A pull request's summary": 'El resumen de una pull request',
  "A pull request's title": 'El título de una pull request',
  'The replacement repository': 'El nuevo repositorio',
  'Vote needed': 'Falta votar',
  'Calls are only in direct chats.': 'Las llamadas solo están en los chats directos.',
  'That is not part of a file.': 'Eso no es parte de un archivo.',
  'A chat has at most {MEMBERS_MAX} people.': 'Un chat tiene como máximo {MEMBERS_MAX} personas.',
  'A direct chat is between two people.': 'Un chat directo es entre dos personas.',
  'A group needs at least one manager.': 'Un grupo necesita al menos un gestor.',
  'Creator cannot remove self': 'Quien creó el grupo no puede quitarse',
  'Only group chats can be left. Delete a direct chat instead.':
    'Solo se puede salir de los chats de grupo. Elimina el chat directo.',
  'Only people in the group can manage it.': 'Solo pueden gestionarlo personas del grupo.',
  'Only the person who started this chat can invite people.':
    'Solo quien empezó este chat puede invitar a gente.',
  'That photo is too large. Try a smaller one.':
    'Esa foto es demasiado grande. Prueba con una más pequeña.',
  'Invitations go through the inbox cell.': 'Las invitaciones van por la bandeja de entrada.',
  "That chat's name is too long to send.":
    'El nombre de ese chat es demasiado largo para enviarlo.',
  "That isn't a chat or a private event.": 'Eso no es un chat ni un evento privado.',
  'Message body is required': 'El mensaje no puede estar vacío',
  "The message you are replying to isn't here yet. Try again in a moment.":
    'El mensaje al que respondes aún no ha llegado. Inténtalo de nuevo en un momento.',
  'You can only delete your own message.': 'Solo puedes eliminar tus propios mensajes.',
  'You can only edit your own message.': 'Solo puedes editar tus propios mensajes.',
  'Conversation is not a group': 'Esta conversación no es un grupo',
  'Only a manager of this group can do that.': 'Eso solo puede hacerlo un gestor de este grupo.',
  'Only the group creator can pin messages': 'Solo quien creó el grupo puede fijar mensajes',
  'This is the inbox, not a chat.': 'Esto es la bandeja de entrada, no un chat.',
  "You're not in this chat anymore.": 'Ya no estás en este chat.',
  "Your invitation to this chat hasn't arrived yet. Try again in a moment.":
    'Tu invitación a este chat aún no ha llegado. Inténtalo de nuevo en un momento.',
  "Your manager role hasn't arrived yet. Try again in a moment.":
    'Tu rol de gestor aún no ha llegado. Inténtalo de nuevo en un momento.',
  'You can pin at most {PINS_MAX} messages': 'Puedes fijar como máximo {PINS_MAX} mensajes',
  'Not eligible to vote on this report': 'No puedes votar esta denuncia',
  'This is already being reviewed. Vote on that report instead.':
    'Esto ya se está revisando. Vota en esa denuncia.',
  "This message isn't here yet. Try again in a moment.":
    'Este mensaje aún no ha llegado. Inténtalo de nuevo en un momento.',
  'This report is already resolved.': 'Esta denuncia ya está resuelta.',
  "This report isn't here yet. Try again in a moment.":
    'Esta denuncia aún no ha llegado. Inténtalo de nuevo en un momento.',
  'Too many messages at once.': 'Demasiados mensajes a la vez.',
  "You can't report yourself": 'No puedes denunciarte a ti',
  'Only a pending request can be cancelled': 'Solo se puede cancelar una solicitud pendiente',
  'Only request reviewers can update service requests':
    'Solo quienes revisan solicitudes pueden actualizarlas',
  'Only the requester can cancel this request': 'Solo quien la hizo puede cancelar esta solicitud',
  'Service request not found': 'No se encontró la solicitud',
  'This request has already been settled.': 'Esta solicitud ya está resuelta.',
};
