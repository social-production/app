import type { Entry } from '../languages.ts';

export const part18: Record<string, Entry> = {
  'Due back when the event ends.': 'À rendre à la fin de l’événement.',
  'What it’s for (optional)': 'À quoi cela servira (facultatif)',
  'We accept the borrowing waiver: we use them at our own risk, look after them and report any damage.':
    'Nous acceptons la décharge d’emprunt : nous les utilisons à nos propres risques, en prenons soin et signalons tout dommage.',
  'Someone else has asked for this for overlapping dates. Both requests go to a vote; the first to pass gets it.':
    'Quelqu’un d’autre l’a demandé pour des dates qui se chevauchent. Les deux demandes sont mises au vote ; la première adoptée l’obtient.',
  'the commons management project': 'le projet de gestion des communs',
  'its holding body': 'son organisme détenteur',
  'Nothing like it in the network? Raise the exact price of one item for {title}.':
    'Rien de tel dans le réseau ? Récoltez le prix exact d’un seul article pour {title}.',
  'What to buy': 'Quoi acheter',
  'Link to the price': 'Lien vers le prix',
  'Price ({currency})': 'Prix ({currency})',
  'After you use it': 'Après votre usage',
  'Lend · it returns': 'Prêt · il revient',
  'Legally held by {body}': 'Détenu légalement par {body}',
  Deadline: 'Date limite',
  'Why (optional)': 'Pourquoi (facultatif)',
  'Members vote on the fund and its deadline.':
    'Les membres votent sur la cagnotte et sa date limite.',
  'Your members and {keeper}’s members vote on the fund and its deadline.':
    'Vos membres et les membres de {keeper} votent sur la cagnotte et sa date limite.',
  'People donate straight into {holder}’s account. The bar only counts confirmed money.':
    'Les gens donnent directement sur le compte de {holder}. La barre ne compte que l’argent confirmé.',
  'At {total} it waits for purchase: {holder} buys it and posts the receipt.':
    'À {total}, elle attend l’achat : {holder} achète l’article et publie le reçu.',
  'the price': 'le prix',
  'Members approve the receipt and it joins {keeper}’s commons.':
    'Les membres approuvent le reçu et l’article rejoint les communs de {keeper}.',
  'Misses the deadline: everyone is refunded. Price goes up: members vote to enlarge it. Price goes down: members vote to refund the last donors or move the difference to another fund.':
    'Si la date limite est manquée : tout le monde est remboursé. Si le prix monte : les membres votent pour augmenter la cagnotte. Si le prix baisse : les membres votent pour rembourser les derniers dons ou verser la différence à une autre cagnotte.',
  'This is taking too long to load.': 'Le chargement prend trop de temps.',
  'You keep full organizer authority. Chosen organizers can invite people, create activities, and manage event decisions; other invitees can only attend and sign up.':
    'Vous gardez tous les droits d’organisation. Les organisateur·rices que vous choisissez peuvent inviter des personnes, créer des activités et gérer les décisions de l’événement ; les autres personnes invitées peuvent seulement venir et s’inscrire.',
  'You keep full organizer authority. Chosen organizers can invite people; other invitees can create activities, plans, and proposals, but only organizers can invite.':
    'Vous gardez tous les droits d’organisation. Les organisateur·rices que vous choisissez peuvent inviter des personnes ; les autres personnes invitées peuvent créer des activités, des plans et des propositions, mais seule l’organisation peut inviter.',
  'Plan details': 'Détails du plan',
  'A private event gathers the people you invite, or one private community. It can get its dates now. For a public event, start a proposal: an event plan makes it one.':
    'Un événement privé réunit les personnes que vous invitez, ou une communauté privée. Vous pouvez fixer ses dates dès maintenant. Pour un événement public, lancez une proposition : un plan d’événement en fait un.',
  'Publish event': 'Publier l’événement',
  'Event title': 'Titre de l’événement',
  'Public events need at least one channel or community tag.':
    'Un événement public a besoin d’au moins une étiquette de canal ou de communauté.',
  'Type to choose one private community': 'Tapez pour choisir une communauté privée',
  'Pick exactly one private community. Its members can discover this event.':
    'Choisissez exactement une communauté privée. Ses membres peuvent découvrir cet événement.',
  '{name} (Private)': '{name} (privée)',
  'Choose one private community.': 'Choisissez une communauté privée.',
  'Organizers (optional)': 'Organisateur·rices (facultatif)',
  'People with organizer authority': 'Personnes avec des droits d’organisation',
  'No community': 'Aucune communauté',
  '{n} organizers': { one: '{n} organisateur·rice', other: '{n} organisateur·rices' },
  '{n} invites': { one: '{n} invitation', other: '{n} invitations' },
  'Untitled plan': 'Plan sans titre',
  Dates: 'Dates',
  "Set when members approve the event's plan":
    'Fixées quand les membres approuvent le plan de l’événement',
  'New proposal': 'Nouvelle proposition',
  'A proposal is shared work people can find, join and shape. Its plan decides what it becomes.':
    'Une proposition est un travail partagé que les gens peuvent trouver, rejoindre et façonner. Son plan décide de ce qu’elle devient.',
  'Publish proposal': 'Publier la proposition',
  'Shared seed library': 'Grainothèque partagée',
  'What do you propose? Description': 'Que proposez-vous ? Description',
  'The idea, and why it is worth doing.': 'L’idée, et pourquoi elle vaut la peine.',
  'No type yet': 'Pas encore de type',
  'It becomes a project, a service or an event when its members approve a plan.':
    'Elle devient un projet, un service ou un événement quand ses membres approuvent un plan.',
  'New members can start 10 a week ({n} left). Full members have no limit.':
    'Les nouveaux membres peuvent en lancer 10 par semaine (il en reste {n}). Les membres à part entière n’ont pas de limite.',
  'What do you propose?': 'Que proposez-vous ?',
  'Decide later': 'Décider plus tard',
  TBD: 'À définir',
  'Channel or community tag': 'Étiquette de canal ou de communauté',
  '{n} plans': { one: '{n} plan', other: '{n} plans' },
  'A converted project': 'Un projet converti',
  'Continues the work of': 'Continue le travail de',
  '{phase} phase': 'Phase : {phase}',
  'Created with the network': 'Créé avec le réseau',
  'Organised by': 'Organisé par',
  'Started by': 'Lancé par',
  'Latest update': 'Dernière actualité',
  Cover: 'Couverture',
  Picture: 'Image',
  'Funded, being bought': 'Financé, achat en cours',
  'Invite to event': 'Inviter à l’événement',
  'Share event': 'Partager l’événement',
  'Share project': 'Partager le projet',
  Invite: 'Inviter',
  "It's a private event, so they get an invite to accept under Invites.":
    'C’est un événement privé : les personnes reçoivent une invitation à accepter dans Invitations.',
  'More actions': 'Plus d’actions',
  'Post an update': 'Publier une actualité',
  'Service settings': 'Réglages du service',
  'Leave {noun}': 'Quitter : {noun}',
  'Sign up to join': 'S’inscrire pour rejoindre',
  'Join {noun}': 'Rejoindre : {noun}',
  '{what} → {to}': '{what} → {to}',
  '{what} from {from}': '{what}, depuis {from}',
  'Show links on the map': 'Voir les liens sur la carte',
  'Its web: voted links and what moved': 'Son réseau : liens votés et ce qui a circulé',
  'Loading open votes…': 'Chargement des votes en cours…',
  Automatic: 'Automatique',
  ended: 'terminé',
  'Propose a link': 'Proposer un lien',
  'Download QR card': 'Télécharger une carte QR',
  'For posts, stories, stickers and flyers': 'Pour publications, stories, autocollants et flyers',
  'Phase {n} of {total}': 'Phase {n} sur {total}',
  'Where is it posted?': 'Où est-ce publié ?',
  'Anyone can find it, join and vote': 'Tout le monde peut le trouver, le rejoindre et voter',
  'About private proposals': 'À propos des propositions privées',
  "Private proposals can't use what the network owns":
    'Les propositions privées ne peuvent pas utiliser ce qui appartient au réseau',
  "Only {community} can see it. It can grow into any type, a productive project too. While it's private it can't use the network's public means of production or the commons, so no private group controls what everyone owns.":
    'Seule la communauté {community} peut la voir. Elle peut devenir n’importe quel type, y compris un projet productif. Tant qu’elle est privée, elle ne peut pas utiliser les moyens de production publics du réseau ni les communs, pour qu’aucun groupe privé ne contrôle ce qui appartient à tout le monde.',
  "To use them later, make it public from Edit. A public proposal can't become private again.":
    'Pour les utiliser plus tard, rendez-la publique depuis Modifier. Une proposition publique ne peut pas redevenir privée.',
  'Private to {community}': 'Réservé à {community}',
  "Can't use the network's public means of production. Make it public from ⋯ › Propose edit.":
    'Ne peut pas utiliser les moyens de production publics du réseau. Rendez-la publique depuis ⋯ › Proposer une modification.',
  '# project-chat': '# chat-du-projet',
  'Event chat': 'Chat de l’événement',
  'Edit event': 'Modifier l’événement',
  'Event detail tabs': 'Onglets de l’événement',
  'Project detail tabs': 'Onglets du projet',
  'Leave {title}?': 'Quitter {title} ?',
  "It's private, so you'll need a new invite to come back.":
    'C’est privé : il vous faudra une nouvelle invitation pour revenir.',
  'You can join again any time.': 'Vous pouvez revenir quand vous voulez.',
  'Joined · leave?': 'Membre · quitter ?',
  'Make it public?': 'Rendre public ?',
  "Anyone will be able to find, read and join it: its details, plans, updates, history and chat. It can then use the network's public means of production and the commons. Members vote on it like any edit (66%). A public proposal can never become private again.":
    'Tout le monde pourra trouver, lire et rejoindre cette proposition : ses détails, plans, actualités, historique et chat. Elle pourra alors utiliser les moyens de production publics du réseau et les communs. Les membres votent comme pour toute modification (66 %). Une proposition publique ne peut plus jamais redevenir privée.',
  'Propose going public': 'Proposer de rendre public',
  'View cover': 'Voir la couverture',
  "Adding a public channel or community makes it public when the vote passes. It can then use the network's public means of production. Public proposals can't go back to private.":
    'Ajouter un canal ou une communauté publics rend la proposition publique une fois le vote adopté. Elle peut alors utiliser les moyens de production publics du réseau. Une proposition publique ne peut pas redevenir privée.',
  'Only public channels and communities: a public space stays public.':
    'Uniquement des canaux et communautés publics : un espace public reste public.',
  'Nothing has changed.': 'Rien n’a changé.',
  'A link vote with that project is already open.':
    'Un vote sur un lien avec ce projet est déjà en cours.',
  'An active link already exists between these records.':
    'Un lien actif existe déjà entre les deux.',
  'A project': 'Un projet',
  'The post could not be created.': 'La publication n’a pas pu être créée.',
  'New post': 'Nouvelle publication',
  'A post is a short public note on your personal feed.':
    'Une publication est une courte note publique sur votre fil personnel.',
  'Publish post': 'Publier',
  "What's on your mind?": 'Qu’avez-vous en tête ?',
  'Photos for this post': 'Photos pour cette publication',
  'Public · your feed': 'Public · votre fil',
  'Start a conversation': 'Lancer une conversation',
  'Thread title': 'Titre de la discussion',
  'Opening post': 'Message d’ouverture',
  'Primary tag': 'Étiquette principale',
  'Create thread': 'Créer la discussion',
  'A thread is a discussion people can follow and reply to. Tag it to a channel or community so it shows up where that topic already lives.':
    'Une discussion peut être suivie et chacun peut y répondre. Ajoutez l’étiquette d’un canal ou d’une communauté pour qu’elle apparaisse là où le sujet est déjà abordé.',
  'Publish thread': 'Publier la discussion',
  'Add one primary channel or community tag.':
    'Ajoutez une étiquette principale de canal ou de communauté.',
};
