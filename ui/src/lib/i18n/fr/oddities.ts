import type { Entry } from '../languages.ts';

/** The words of the fixes to what the platform map found odd (PR #631). */
export const oddities: Record<string, Entry> = {
  'A topic people follow and post in': 'Un sujet que l’on suit et où l’on publie',
  'Cancel this request?': 'Annuler cette demande ?',
  'Create the channel “{name}”': 'Créer le canal « {name} »',
  'Create the community “{name}”': 'Créer la communauté « {name} »',
  'From the map’s centre. Set a starting place in Settings.':
    'Depuis le centre de la carte. Indiquez un lieu de départ dans les Réglages.',
  'From {area}, your starting place.': 'Depuis {area}, votre lieu de départ.',
  'Frozen holding body': 'Organisme détenteur gelé',
  'Hide chat': 'Masquer la discussion',
  'Hide this chat?': 'Masquer cette discussion ?',
  'Holding body': 'Organisme détenteur',
  'I have these, and I’ll follow the organizer’s safety instructions.':
    'J’ai tout cela et je suivrai les consignes de sécurité de l’organisation.',
  'It goes from your profile at once. You can add a cover again any time.':
    'Elle disparaît aussitôt de votre profil. Vous pouvez en remettre une quand vous voulez.',
  'It leaves your list until someone writes in it again. Nothing is deleted, and everyone else keeps it.':
    'Elle quitte votre liste jusqu’à ce que quelqu’un y écrive. Rien n’est supprimé, et les autres la gardent.',
  'Make organizer': 'Nommer organisateur·rice',
  'New channel': 'Nouveau canal',
  'New community': 'Nouvelle communauté',
  'New private event': 'Nouvel événement privé',
  'New thread': 'Nouvelle discussion',
  'Open channels and communities': 'Ouvrir les canaux et communautés',
  'Organized by': 'Organisé par',
  Organizer: 'Organisateur·rice',
  Organizers: 'Organisateur·rices',
  'Organizers can invite people and plan activities with you.':
    'Les organisateur·rices peuvent inviter des personnes et prévoir des activités avec vous.',
  'People who belong together': 'Des gens qui forment un groupe',
  'Remove as organizer': 'Retirer de l’organisation',
  'Remove your cover?': 'Retirer votre couverture ?',
  'Remove your photo?': 'Retirer votre photo ?',
  'Remove {name} from the group?': 'Retirer {name} du groupe ?',
  'Search, then pick a place from the list.': 'Cherchez, puis choisissez un lieu dans la liste.',
  'Show first': 'Afficher d’abord',
  'Sign in to read the comments': 'Connectez-vous pour lire les commentaires',
  'Starting place': 'Lieu de départ',
  'The members see that you no longer need it. To ask again, send a new request.':
    'Les membres voient que vous n’en avez plus besoin. Pour redemander, envoyez une nouvelle demande.',
  'The town you live in, on your profile for everyone to see. The commons uses it to say who looks after things there.':
    'La ville où vous habitez, visible par tout le monde sur votre profil. Les communs s’en servent pour dire qui s’occupe des choses là-bas.',
  'They stop getting its messages. Someone in the group can add them back.':
    'Cette personne ne recevra plus les messages. Quelqu’un du groupe peut la rajouter.',
  'Where the Region feed and the map open. Only this device knows it.':
    'Là où s’ouvrent le fil Région et la carte. Seul cet appareil le connaît.',
  'Your profile shows your first letter instead. You can add a photo again any time.':
    'Votre profil montrera votre initiale. Vous pouvez remettre une photo quand vous voulez.',
  "{n} members who joined before this was proposed aren't counted. Challenge the count in the Take part tab.":
    {
      one: '{n} membre arrivé avant cette proposition n’est pas compté. Contestez le décompte dans l’onglet Participer.',
      other:
        '{n} membres arrivés avant cette proposition ne sont pas comptés. Contestez le décompte dans l’onglet Participer.',
    },
};
