import type { Entry } from '../languages.ts';

export const part16: Record<string, Entry> = {
  'Chat menu': 'Menu de la conversation',
  'Could not update the chat': 'Impossible de mettre à jour la conversation',
  'Chat info': 'Infos de la conversation',
  'Delete chat': 'Supprimer la conversation',
  'Could not leave the group.': 'Impossible de quitter le groupe.',
  'Leave this group?': 'Quitter ce groupe ?',
  "You'll stop getting its messages. You started it, so the longest-standing member takes over managing it. Someone in the group can add you back.":
    'Vous ne recevrez plus ses messages. Comme vous l’avez créé, le membre le plus ancien prend le relais pour le gérer. Une personne du groupe peut vous rajouter.',
  "You'll stop getting its messages. Someone in the group can add you back.":
    'Vous ne recevrez plus ses messages. Une personne du groupe peut vous rajouter.',
  'Write a message...': 'Écrivez un message…',
  'No messages yet.': 'Pas encore de messages.',
  'The message could not be sent.': 'Le message n’a pas pu être envoyé.',
  'No messages here yet.': 'Pas encore de messages ici.',
  'Not sent yet.': 'Pas encore envoyé.',
  'Direct messages, group chats, and the same project or event chat rooms you already use elsewhere.':
    'Messages directs, conversations de groupe et les mêmes chats de projet ou d’événement que vous utilisez déjà ailleurs.',
  'Messages tabs': 'Onglets des messages',
  Personal: 'Personnel',
  Public: 'Public',
  "Your chats didn't load": 'Vos conversations n’ont pas pu être chargées',
  'No messages yet': 'Pas encore de messages',
  'Start a chat with someone you work with.':
    'Lancez une conversation avec quelqu’un avec qui vous travaillez.',
  'New message': 'Nouveau message',
  '{n} unread': '{n} non lus',
  'Give the group a name.': 'Donnez un nom au groupe.',
  'The group could not be created.': 'Le groupe n’a pas pu être créé.',
  'New group': 'Nouveau groupe',
  'Creating the group…': 'Création du groupe…',
  'Create group': 'Créer le groupe',
  '{n} selected': 'Sélection : {n}',
  'Selected people': 'Personnes sélectionnées',
  'Who would you like to add?': 'Qui voulez-vous ajouter ?',
  'People could not be loaded.': 'Impossible de charger la liste des personnes.',
  'Nobody else is here yet.': 'Il n’y a encore personne d’autre ici.',
  'No public chats yet': 'Pas encore de chats publics',
  'Join a project, event or request and its chat shows here, next to everyone taking part.':
    'Rejoignez un projet, un événement ou une demande et son chat s’affiche ici, à côté de toutes les personnes qui participent.',
  'Event chat ·': 'Chat de l’événement ·',
  'Meetup chat ·': 'Chat de la rencontre ·',
  'Request chat ·': 'Chat de la demande ·',
  'Proposal chat ·': 'Chat de la proposition ·',
  'This project is still loading. Try again in a moment.':
    'Ce projet est encore en cours de chargement. Réessayez dans un instant.',
  'Project chat ·': 'Chat du projet ·',
  'Message members...': 'Écrire aux membres…',
  'Message the project...': 'Écrire au projet…',
  'No event chat yet.': 'Pas encore de chat pour l’événement.',
  'No project chat yet.': 'Pas encore de chat pour le projet.',
  'Direct message': 'Message direct',
  'Group chat': 'Conversation de groupe',
  'A slice': 'Une part',
  'Light: only your own data. This desktop asks other nodes for the rest.':
    'Léger : uniquement vos propres données. Cet ordinateur demande le reste aux autres nœuds.',
  'A slice: your own data and a share of every public space, sized automatically.':
    'Une part : vos propres données et une partie de chaque espace public, calculée automatiquement.',
  'Everything: a whole copy of every public space and the feed index, so phones nearby can use this desktop.':
    'Tout : une copie entière de chaque espace public et de l’index du fil, pour que les téléphones à proximité puissent utiliser cet ordinateur.',
  'This desktop': 'Cet ordinateur',
  'Version {v}': 'Version {v}',
  'up to date': 'à jour',
  'Updating…': 'Mise à jour…',
  'Update to {v} and restart': 'Installer {v} et redémarrer',
  '{used} of {limit} limit': '{used} sur {limit} au maximum',
  'How much this desktop holds': 'Ce que garde cet ordinateur',
  'Set when the app was started; it can’t be changed here.':
    'Défini au démarrage de l’application ; ne peut pas être changé ici.',
  'Use at most': 'Utiliser au plus',
  'Your own data and spaces you joined are always kept, whatever the limit.':
    'Vos propres données et les espaces que vous avez rejoints sont toujours gardés, quelle que soit la limite.',
  'This desktop holds more than your limit. While the network is small, every always-on node keeps a full copy; once there are about 30, each keeps a share inside its limit.':
    'Cet ordinateur garde plus que votre limite. Tant que le réseau est petit, chaque nœud toujours allumé garde une copie complète ; quand il y en aura environ 30, chacun gardera une part dans sa limite.',
  'While the network is small, every always-on node keeps a full copy. Once there are about 30, each keeps a share inside its limit and they spread the rest between them.':
    'Tant que le réseau est petit, chaque nœud toujours allumé garde une copie complète. Quand il y en aura environ 30, chacun gardera une part dans sa limite et ils se répartiront le reste.',
  'Restarting…': 'Redémarrage…',
  'Save and restart': 'Enregistrer et redémarrer',
  'Help the network': 'Aider le réseau',
  'Not running': 'À l’arrêt',
  'Run a bootstrap server on this computer, so new people can find the network even if the built-in servers stop. Others must be able to reach it: forward the port on your router (or use a server with its own address), and keep the app open.':
    'Faites tourner un serveur d’amorçage sur cet ordinateur, pour que de nouvelles personnes puissent trouver le réseau même si les serveurs intégrés s’arrêtent. Les autres doivent pouvoir le joindre : redirigez le port sur votre routeur (ou utilisez un serveur avec sa propre adresse), et gardez l’application ouverte.',
  'Running and announced at {url}': 'En marche et annoncé à {url}',
  'Port on this computer': 'Port sur cet ordinateur',
  'Address other people use': 'Adresse que les autres utilisent',
  'Address other people use, e.g. http://203.0.113.5:8787':
    'Adresse que les autres utilisent, p. ex. http://203.0.113.5:8787',
  'How the network is doing, and what this device holds.':
    'Comment va le réseau, et ce que garde cet appareil.',
  'Your account lives on a seed node.': 'Votre compte vit sur un nœud de départ.',
  'Its keys and your chats are kept by the seed’s operator. Move to the app to keep them on your own phone or desktop, and to help hold the network.':
    'Ses clés et vos conversations sont gardées par les personnes qui gèrent le nœud de départ. Passez à l’application pour les garder sur votre propre téléphone ou ordinateur, et pour aider à porter le réseau.',
  'The network’s numbers aren’t available right now.':
    'Les chiffres du réseau ne sont pas disponibles pour le moment.',
  'This app finds other people through a bootstrap server. It tries yours first, then the built-in list, and uses the first that answers.':
    'Cette application trouve les autres personnes grâce à un serveur d’amorçage. Elle essaie d’abord le vôtre, puis la liste intégrée, et utilise le premier qui répond.',
  'Your server': 'Votre serveur',
  None: 'Aucun',
  'A community copy of the bootstrap server. Saving restarts the app.':
    'Une copie communautaire du serveur d’amorçage. Enregistrer redémarre l’application.',
  'Server address': 'Adresse du serveur',
  'Use the built-in list': 'Utiliser la liste intégrée',
  'Applied. The network is voting on this computer.':
    'Demande faite. Le réseau vote sur cet ordinateur.',
  'The keys aren’t valid JSON.': 'Les clés ne sont pas du JSON valide.',
  'Saved. This computer relays from its next start.':
    'Enregistré. Cet ordinateur servira de relais à son prochain démarrage.',
  'Push relay': 'Relais de notifications',
  'Has keys': 'A des clés',
  'Wake people’s phones when their app is closed. Apply first; if the network approves this computer, you’ll be given the relay keys to paste here. Keep it on and online.':
    'Réveillez le téléphone des gens quand leur application est fermée. Faites d’abord la demande ; si le réseau approuve cet ordinateur, vous recevrez les clés de relais à coller ici. Gardez-le allumé et en ligne.',
  'Relay name': 'Nom du relais',
  'Where it runs': 'Où il tourne',
  'Where it runs, e.g. Melbourne': 'Où il tourne, p. ex. Melbourne',
  'Relay keys': 'Clés de relais',
  'Relay keys (after approval)': 'Clés de relais (après approbation)',
  'Save keys': 'Enregistrer les clés',
  'Push relays': 'Relais de notifications',
  'Always-on computers that wake your phone when something arrives while the app is closed. They pass on sealed nudges they can’t read; the network votes on which to trust.':
    'Des ordinateurs toujours allumés qui réveillent votre téléphone quand quelque chose arrive et que l’application est fermée. Ils transmettent des signaux chiffrés qu’ils ne peuvent pas lire ; le réseau vote pour choisir ceux de confiance.',
  'No relays yet.': 'Pas encore de relais.',
  '{area} · the first relay': '{area} · le premier relais',
  'Project activity and event invites from your network.':
    'Activité des projets et invitations à des événements dans votre réseau.',
  'Mark all read': 'Tout marquer comme lu',
  'No notifications yet': 'Pas encore de notifications',
  'Votes, replies, roles and invites from your projects show up here.':
    'Les votes, réponses, rôles et invitations de vos projets s’affichent ici.',
  Block: 'Bloquer',
  'Block {name}?': 'Bloquer {name} ?',
  'They won’t be told. You can unblock them any time in Settings.':
    'Cette personne n’en sera pas informée. Vous pouvez la débloquer à tout moment dans les Réglages.',
  'You stop seeing their posts, comments and messages. Spaces they’re in still show; their part is folded away.':
    'Vous ne voyez plus ses publications, commentaires et messages. Les espaces où elle se trouve s’affichent toujours ; ce qu’elle y fait est replié.',
  'They can’t message you or add you to a chat. Your app turns their invitations away.':
    'Elle ne peut pas vous écrire ni vous ajouter à une conversation. Votre application refuse ses invitations.',
  'No notifications from anything they do.': 'Aucune notification sur ce qu’elle fait.',
  'Votes don’t change: theirs still count, and so do yours.':
    'Les votes ne changent pas : les siens comptent toujours, et les vôtres aussi.',
  'On an open network anyone can read what’s public, so they can still see your public posts and spaces. Blocking keeps them out of your feed and your messages.':
    'Sur un réseau ouvert, tout le monde peut lire ce qui est public : cette personne peut donc toujours voir vos publications et espaces publics. Le blocage la tient à l’écart de votre fil et de vos messages.',
  'Harassing people or posting spam? Mark them or report what they post as well.':
    'Elle harcèle des gens ou publie du spam ? Marquez-la ou signalez aussi ce qu’elle publie.',
  'Re-review open': 'Réexamen en cours',
  'Bot review open': 'Examen de bot en cours',
  'People are voting on whether this account belongs to a real person. You can keep using the site meanwhile.':
    'Les gens votent pour dire si ce compte appartient à une vraie personne. Vous pouvez continuer à utiliser le site en attendant.',
  'People are voting on whether this account belongs to a real person.':
    'Les gens votent pour dire si ce compte appartient à une vraie personne.',
  '{bot} bot · {real} real': '{bot} bot · {real} vraie personne',
  '{n} of {total} votes': '{n} votes sur {total}',
  'needs {percent}% bot': 'il faut {percent} % bot',
  'Closes {date}': 'Se termine le {date}',
  'Real person': 'Vraie personne',
  Bot: 'Bot',
  'Tap the other to change your vote.': 'Touchez l’autre choix pour changer votre vote.',
  'Found to be a bot': 'Reconnu comme bot',
  'A community review decided this account is a bot, so it is read-only.':
    'Un examen de la communauté a décidé que ce compte est un bot, il est donc en lecture seule.',
  'Ask for a re-review': 'Demander un réexamen',
  'You can ask for one re-review from {date}.':
    'Vous pouvez demander un seul réexamen à partir du {date}.',
  'Edit profile': 'Modifier le profil',
  'Change cover': 'Changer la couverture',
  'Add a cover': 'Ajouter une couverture',
  'Cover photo': 'Photo de couverture',
  'Profile photo': 'Photo de profil',
};
