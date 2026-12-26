import type { Entry } from '../languages.ts';

/** The words of the fixes to what the platform map found odd (PR #631). */
export const oddities: Record<string, Entry> = {
  'A topic people follow and post in': 'Un tema que la gente sigue y donde publica',
  'Cancel this request?': '¿Cancelar esta solicitud?',
  'Create the channel “{name}”': 'Crear el canal «{name}»',
  'Create the community “{name}”': 'Crear la comunidad «{name}»',
  'From the map’s centre. Set a starting place in Settings.':
    'Desde el centro del mapa. Pon un lugar de inicio en Ajustes.',
  'From {area}, your starting place.': 'Desde {area}, tu lugar de inicio.',
  'Frozen holding body': 'Entidad titular bloqueada',
  'Hide chat': 'Ocultar chat',
  'Hide this chat?': '¿Ocultar este chat?',
  'Holding body': 'Entidad titular',
  'I have these, and I’ll follow the organizer’s safety instructions.':
    'Tengo todo esto y seguiré las instrucciones de seguridad de quien organiza.',
  'It goes from your profile at once. You can add a cover again any time.':
    'Desaparece de tu perfil enseguida. Puedes volver a poner una portada cuando quieras.',
  'It leaves your list until someone writes in it again. Nothing is deleted, and everyone else keeps it.':
    'Sale de tu lista hasta que alguien vuelva a escribir en él. No se borra nada, y los demás lo conservan.',
  'Make organizer': 'Hacer organizador',
  'New channel': 'Nuevo canal',
  'New community': 'Nueva comunidad',
  'New private event': 'Nuevo evento privado',
  'New thread': 'Nuevo hilo',
  'Open channels and communities': 'Abrir canales y comunidades',
  'Organized by': 'Organiza',
  Organizer: 'Organiza',
  Organizers: 'Organizadores',
  'Organizers can invite people and plan activities with you.':
    'Quienes organizan pueden invitar a gente y planear actividades contigo.',
  'People who belong together': 'Personas que forman un grupo',
  'Remove as organizer': 'Quitar como organizador/a',
  'Remove your cover?': '¿Quitar tu portada?',
  'Remove your photo?': '¿Quitar tu foto?',
  'Remove {name} from the group?': '¿Quitar a {name} del grupo?',
  'Search, then pick a place from the list.': 'Busca y luego elige un lugar de la lista.',
  'Show first': 'Mostrar primero',
  'Sign in to read the comments': 'Inicia sesión para leer los comentarios',
  'Starting place': 'Lugar de inicio',
  'The members see that you no longer need it. To ask again, send a new request.':
    'Los miembros ven que ya no lo necesitas. Para volver a pedirlo, envía otra solicitud.',
  'The town you live in, on your profile for everyone to see. The commons uses it to say who looks after things there.':
    'La localidad donde vives, en tu perfil a la vista de todos. Los bienes comunes la usan para decir quién cuida de las cosas allí.',
  'They stop getting its messages. Someone in the group can add them back.':
    'Dejará de recibir sus mensajes. Alguien del grupo puede volver a añadirle.',
  'Where the Region feed and the map open. Only this device knows it.':
    'Donde se abren el feed de Región y el mapa. Solo lo sabe este dispositivo.',
  'Your profile shows your first letter instead. You can add a photo again any time.':
    'Tu perfil mostrará tu inicial. Puedes volver a poner una foto cuando quieras.',
  "{n} members who joined before this was proposed aren't counted. Challenge the count in the Take part tab.":
    {
      one: '{n} miembro que se unió antes de esta propuesta no está en el recuento. Impugna el recuento en la pestaña Participar.',
      other:
        '{n} miembros que se unieron antes de esta propuesta no están en el recuento. Impugna el recuento en la pestaña Participar.',
    },
};
