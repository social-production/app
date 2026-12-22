import type { Entry } from '../languages.ts';

export const part9: Record<string, Entry> = {
  'Seated straight away': 'Siège obtenu tout de suite',
  'Seated at the next count': 'Siège obtenu au prochain décompte',
  '{yes} of {n} yes': '{yes} oui sur {n}',
  'needs {n} more votes': { one: 'il manque {n} vote', other: 'il manque {n} votes' },
  'Members asked for a bot review of your account':
    'Des membres ont demandé un examen de bot pour votre compte',
  'People are voting on whether this account belongs to a real person. You can keep posting while the review is open.':
    'Les gens votent pour dire si ce compte appartient à une vraie personne. Vous pouvez continuer à publier pendant l’examen.',
  'A review found this account is a bot': 'Un examen a conclu que ce compte est un bot',
  'The account is now read-only. You can ask for one re-review from {from}.':
    'Le compte est maintenant en lecture seule. Vous pouvez demander un seul réexamen à partir du {from}.',
  'The bot review cleared your account': 'L’examen de bot a donné raison à votre compte',
  'Members agreed this account belongs to a real person.':
    'Les membres sont d’accord : ce compte appartient à une vraie personne.',
  'Is {name} a real person?': '{name}, est-ce une vraie personne ?',
  '{name} is in a bot review, and you share a space with them. If you know them, vote Real person or Bot on their profile.':
    '{name} fait l’objet d’un examen de bot, et vous avez un espace en commun. Si vous connaissez cette personne, votez Vraie personne ou Bot sur son profil.',
  'A bot review of {name} is open': 'Un examen de bot est ouvert : {name}',
  'Three full members marked {name}, so anyone can now vote Real person or Bot on their profile for up to 7 days.':
    'Trois membres à part entière ont marqué {name}. Tout le monde peut donc voter Vraie personne ou Bot sur son profil pendant 7 jours au plus.',
  'The review found {name} is a bot': 'L’examen a conclu que {name} est un bot',
  '{name} is now read-only, and their votes no longer count.':
    '{name} est maintenant en lecture seule, et ses votes ne comptent plus.',
  'The review cleared {name}': 'L’examen a donné raison à {name}',
  'Members agreed {name} is a real person. Bot marks on them were cleared.':
    'Les membres sont d’accord : {name} est une vraie personne. Ses marques de bot ont été effacées.',
  'Connecting…': 'Connexion…',
  'Ringing…': 'Ça sonne…',
  'Incoming voice call': 'Appel vocal entrant',
  'Not available right now': 'Pas disponible pour le moment',
  'On another call': 'Déjà en appel',
  'Call ended': 'Appel terminé',
  'This update was posted.': 'Cette actualité a été publiée.',
  'This member was removed.': 'Ce membre a été retiré.',
  'The request settings changed.': 'Les réglages des demandes ont changé.',
  'This change was applied.': 'Ce changement a été appliqué.',
  'This moved from {from} to {to}.': 'Passage de « {from} » à « {to} ».',
  'This moved back from {from} to {to}.': 'Retour de « {from} » à « {to} ».',
  'This closed and its work continued as a new proposal.':
    'Ceci a été clos et son travail a continué dans une nouvelle proposition.',
  'The proposed changes were made.': 'Les changements proposés ont été faits.',
  "This stayed in {from}; the move to {to} didn't pass.":
    'Toujours en phase « {from} » : le passage à « {to} » n’a pas été adopté.',
  "This stayed in {from}; going back didn't pass.":
    'Toujours en phase « {from} » : le retour en arrière n’a pas été adopté.',
  "This didn't pass, so nothing changed.": 'Ceci n’a pas été adopté, rien n’a donc changé.',
  "Nothing changed: only votes from Full members count, and there weren't enough of them.":
    'Rien n’a changé : seuls les votes des membres à part entière comptent, et il n’y en avait pas assez.',
  'Current location': 'Position actuelle',
  "Your browser is blocking location for this site. Allow it in the browser's site settings, or search for a place.":
    'Votre navigateur bloque la localisation pour ce site. Autorisez-la dans les réglages du site ou cherchez un lieu.',
  'Finding your location took too long. Try again, or search for a place.':
    'Trouver votre position a pris trop de temps. Réessayez ou cherchez un lieu.',
  "This browser can't share your location. Search for a place instead.":
    'Ce navigateur ne peut pas partager votre position. Cherchez plutôt un lieu.',
  'Location is turned off on this device. Turn it on in settings, or search for a place.':
    'La localisation est désactivée sur cet appareil. Activez-la dans les réglages ou cherchez un lieu.',
  "We couldn't find your location. Search for a place instead.":
    'Impossible de trouver votre position. Cherchez plutôt un lieu.',
  'Your map app': 'Votre application de cartes',
  'First come, first served': 'Premier arrivé, premier servi',
  'Each hand-out serves an item’s list in the order people joined it.':
    'Chaque distribution suit la liste d’un article dans l’ordre d’inscription.',
  Lottery: 'Tirage au sort',
  'When a hand-out starts, a draw anyone can check picks who gets what’s in stock. Later arrivals get any left over.':
    'Quand une distribution commence, un tirage au sort que chacun peut vérifier désigne qui reçoit ce qui est en stock. Les personnes arrivées après prennent ce qui reste, s’il en reste.',
  'Equal shares': 'Parts égales',
  'Everyone on an item’s list when a hand-out starts splits it. Later arrivals get any left over.':
    'Toutes les personnes inscrites sur la liste d’un article quand une distribution commence se le partagent. Les personnes arrivées après prennent ce qui reste, s’il en reste.',
  'Open commons': 'Communs en libre accès',
  'No list: take what you need, on trust. A pantry, a library, a seed bank.':
    'Pas de liste : prenez ce qu’il vous faut, en confiance. Un garde-manger, une bibliothèque, une grainothèque.',
  'Deliver to other projects': 'Livrer à d’autres projets',
  'Each batch names a project it goes to, such as a warehouse, which shares it by its own methods.':
    'Chaque lot indique le projet auquel il est destiné, un entrepôt par exemple, qui le partage selon ses propres modes.',
  'How can it be shared?': 'Comment peut-on le partager ?',
  'Tick all that apply. No amounts here: during Activity, whoever makes something adds it from the + menu, picks one of these, and members confirm it.':
    'Cochez tout ce qui convient. Pas de quantités ici : pendant la phase Activité, la personne qui fabrique quelque chose l’ajoute depuis le menu +, choisit l’un de ces modes, et les membres le confirment.',
  'No methods': 'Aucun mode',
  'about {n}': 'environ {n}',
  Basics: 'L’essentiel',
  'What is happening?': 'Que se passe-t-il ?',
  'Who is it for?': 'Pour qui ?',
  Tags: 'Étiquettes',
  'Where should people find it?': 'Où les gens doivent-ils le trouver ?',
  'Where does it happen?': 'Où cela se passe-t-il ?',
  Overview: 'Aperçu',
  'Check and publish': 'Vérifier et publier',
  'Who can find it?': 'Qui peut le trouver ?',
  'Who is invited?': 'Qui est invité ?',
  'Who runs it?': 'Qui l’organise ?',
  'When is it, and what happens?': 'C’est quand, et que se passe-t-il ?',
  'Add a plan title.': 'Ajoutez un titre au plan.',
  'Add a plan description.': 'Ajoutez une description au plan.',
  'Add a location for the event plan.': 'Ajoutez un lieu au plan de l’événement.',
  'Choose the event date.': 'Choisissez la date de l’événement.',
  'Choose both the start date and end date.': 'Choisissez la date de début et la date de fin.',
  'Choose a start time.': 'Choisissez une heure de début.',
  'Choose a finish time.': 'Choisissez une heure de fin.',
  'Event plans cannot start in the past.':
    'Un plan d’événement ne peut pas commencer dans le passé.',
  'Finish must be after the event start.': 'La fin doit être après le début de l’événement.',
  'Finish every stage you start.': 'Complétez chaque étape commencée.',
  'Add at least one stage with both a title and details.':
    'Ajoutez au moins une étape avec un titre et des détails.',
  'Choose a date.': 'Choisissez une date.',
  'Choose a start and end date.': 'Choisissez une date de début et une date de fin.',
  'Choose a start and finish time.': 'Choisissez une heure de début et une heure de fin.',
  'The finish must be after the start.': 'La fin doit être après le début.',
  Projects: 'Projets',
  Events: 'Événements',
  Meetups: 'Rencontres',
  Threads: 'Discussions',
  Posts: 'Publications',
  Trending: 'Tendances',
  'Most recent': 'Plus récents',
  'All time': 'Depuis toujours',
  'Spotted a bug or have an idea? Add it here for everyone to vote on.':
    'Vous avez vu un bug ou vous avez une idée ? Ajoutez-la ici pour que tout le monde vote.',
  'No bugs reported yet': 'Aucun bug signalé pour l’instant',
  'No suggestions yet': 'Pas encore de suggestions',
  'No feedback yet': 'Pas encore d’avis',
  'If this passes, this update is posted.': 'Si c’est adopté, cette actualité est publiée.',
  'If this passes, this member is removed.': 'Si c’est adopté, ce membre est retiré.',
  'If this passes, the request settings change.':
    'Si c’est adopté, les réglages des demandes changent.',
  'If this passes, this change is applied.': 'Si c’est adopté, ce changement est appliqué.',
  'If this passes, this moves from {from} to {to}.':
    'Si c’est adopté, passage de « {from} » à « {to} ».',
  'If this passes, this closes and its work continues as a new proposal.':
    'Si c’est adopté, ceci est clos et son travail continue dans une nouvelle proposition.',
  'If this passes, the pinned items change.': 'Si c’est adopté, les éléments épinglés changent.',
  title: 'titre',
  description: 'description',
  location: 'lieu',
  details: 'détails',
  'If this passes, the {list} changes. Everything else stays as it is.':
    'Si c’est adopté, ceci change : {list}. Tout le reste demeure tel quel.',
  'If this passes, the {list} change. Everything else stays as it is.':
    'Si c’est adopté, ceci change : {list}. Tout le reste demeure tel quel.',
  'Request approved by both': 'Demande approuvée des deux côtés',
  'Both sides vote on the request': 'Les deux côtés votent sur la demande',
  Sent: 'Envoyé',
  'A member of the group that keeps it signs, with a photo':
    'Un membre du groupe qui le garde signe, avec une photo',
  Received: 'Reçu',
  'A member of the borrowing side signs, with a photo':
    'Un membre du côté qui emprunte signe, avec une photo',
  'Back with its group': 'De retour dans son groupe',
  'Only the group that keeps it signs a return': 'Seul le groupe qui le garde signe un retour',
  "Use 2–32 characters: letters in any alphabet, numbers, single spaces, and - _ ' . between words. Start and end with a letter or number.":
    "Utilisez 2 à 32 caractères : des lettres de tout alphabet, des chiffres, des espaces simples, et - _ ' . entre les mots. Commencez et finissez par une lettre ou un chiffre.",
  'Username is required': 'Le nom d’utilisateur est obligatoire',
  'Username must be {min}–{max} characters':
    'Le nom d’utilisateur doit avoir de {min} à {max} caractères',
  'Your request': 'Votre demande',
  'Time TBD': 'Heure à définir',
  'Update decision': 'Décision sur une actualité',
  'Edit decision': 'Décision sur une modification',
  'Return to {phase}': 'Revenir à la phase {phase}',
  'Convert to a new proposal': 'Convertir en nouvelle proposition',
  'Close project': 'Clore le projet',
  '{percent}% approval needed': 'Il faut {percent} % d’approbation',
  'Enough yes votes so far': 'Assez de votes oui jusqu’ici',
  'Needs {n} more yes': 'Il manque {n} oui',
};
