import type { Entry } from '../languages.ts';

/** Deleting a private chat for yourself (ADR 0197). */
export const deleteChat: Record<string, Entry> = {
  'Chat deleted': 'Discussion supprimée',
  'A request in this chat still waits for an answer. Settle or cancel it first.':
    'Une demande de cette discussion attend encore une réponse. Réglez-la ou annulez-la d’abord.',
  'Also delete its messages': 'Supprimer aussi ses messages',
  'Checking…': 'Vérification…',
  'Could not delete the chat.': 'Impossible de supprimer la discussion.',
  'Delete anyway': 'Supprimer quand même',
  'Delete this chat?': 'Supprimer cette discussion ?',
  'From all your devices': 'De tous vos appareils',
  'From all your devices. You can’t come back to this group afterwards.':
    'De tous vos appareils. Vous ne pourrez plus revenir dans ce groupe.',
  'Its messages and photos go from all your devices, and you can’t bring them back. A device that is off deletes them when you next open the app there.':
    'Ses messages et photos disparaissent de tous vos appareils, sans retour possible. Un appareil éteint les supprime à la prochaine ouverture de l’application.',
  'The rest goes from all your devices, and you can’t bring it back.':
    'Le reste disparaît de tous vos appareils, sans retour possible.',
  'Until someone writes': 'Jusqu’à ce que quelqu’un écrive',
  'You deleted the earlier messages. {name} still has them.':
    'Vous avez supprimé les messages précédents. {name} les a encore.',
  'You deleted this chat.': 'Vous avez supprimé cette discussion.',
  "You'll stop getting its messages. Everyone else keeps theirs.":
    'Vous ne recevrez plus ses messages. Les autres gardent les leurs.',
  "You'll stop getting its messages. You started it, so the longest-standing member takes over managing it.":
    'Vous ne recevrez plus ses messages. Vous l’avez créé, donc le membre le plus ancien en prend la gestion.',
  '{name} deleted the messages above. You still have them.':
    '{name} a supprimé les messages ci-dessus. Vous les avez encore.',
  '{name} keeps their copy. Files you saved stay too.':
    '{name} garde sa copie. Les fichiers que vous avez enregistrés restent aussi.',
  '{n} messages may not have reached {name} yet. If you delete now, they may never arrive.': {
    one: '{n} message n’est peut-être pas encore arrivé chez {name}. Si vous supprimez maintenant, il risque de ne jamais arriver.',
    other:
      '{n} messages ne sont peut-être pas encore arrivés chez {name}. Si vous supprimez maintenant, ils risquent de ne jamais arriver.',
  },
};
