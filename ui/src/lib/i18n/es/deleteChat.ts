import type { Entry } from '../languages.ts';

/** Deleting a private chat for yourself (ADR 0197). */
export const deleteChat: Record<string, Entry> = {
  'Chat deleted': 'Chat eliminado',
  'A request in this chat still waits for an answer. Settle or cancel it first.':
    'Una solicitud de este chat aún espera respuesta. Resuélvela o cancélala primero.',
  'Also delete its messages': 'Eliminar también sus mensajes',
  'Checking…': 'Comprobando…',
  'Could not delete the chat.': 'No se pudo eliminar el chat.',
  'Delete anyway': 'Eliminar de todos modos',
  'Delete this chat?': '¿Eliminar este chat?',
  'From all your devices': 'De todos tus dispositivos',
  'From all your devices. You can’t come back to this group afterwards.':
    'De todos tus dispositivos. Después no podrás volver a este grupo.',
  'Its messages and photos go from all your devices, and you can’t bring them back. A device that is off deletes them when you next open the app there.':
    'Sus mensajes y fotos se eliminan de todos tus dispositivos y no podrás recuperarlos. Un dispositivo apagado los elimina la próxima vez que abras la app en él.',
  'The rest goes from all your devices, and you can’t bring it back.':
    'El resto se elimina de todos tus dispositivos y no podrás recuperarlo.',
  'Until someone writes': 'Hasta que alguien escriba',
  'You deleted the earlier messages. {name} still has them.':
    'Eliminaste los mensajes anteriores. {name} aún los tiene.',
  'You deleted this chat.': 'Eliminaste este chat.',
  "You'll stop getting its messages. Everyone else keeps theirs.":
    'Dejarás de recibir sus mensajes. Los demás conservan los suyos.',
  "You'll stop getting its messages. You started it, so the longest-standing member takes over managing it.":
    'Dejarás de recibir sus mensajes. Tú lo creaste, así que el miembro más antiguo pasa a gestionarlo.',
  '{name} deleted the messages above. You still have them.':
    '{name} eliminó los mensajes de arriba. Tú aún los tienes.',
  '{name} keeps their copy. Files you saved stay too.':
    '{name} conserva su copia. Los archivos que guardaste también se quedan.',
  '{n} messages may not have reached {name} yet. If you delete now, they may never arrive.': {
    one: '{n} mensaje quizá aún no ha llegado a {name}. Si eliminas ahora, puede que nunca llegue.',
    other:
      '{n} mensajes quizá aún no han llegado a {name}. Si eliminas ahora, puede que nunca lleguen.',
  },
};
