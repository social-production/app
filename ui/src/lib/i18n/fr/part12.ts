import type { Entry } from '../languages.ts';

export const part12: Record<string, Entry> = {
  'Help and service activity here is voluntary mutual aid. No payment is expected, accepted, or offered for the work.':
    'L’aide et les services ici relèvent de l’entraide volontaire. Aucun paiement n’est attendu, accepté ni proposé pour le travail.',
  'Plans must describe work for direct use only. Do not plan to sell outputs, charge for access, or run paid facilitation.':
    'Les plans doivent décrire un travail destiné uniquement à l’usage direct. Ne prévoyez pas de vendre ce qui est produit, de faire payer l’accès ni d’animer contre paiement.',
  'AGPL v3 by default — keep the commons open': 'AGPL v3 par défaut : gardons les communs ouverts',
  'Software plans on Social Production use the GNU Affero General Public License v3. That keeps source open, requires improvements to flow back when the software is offered as a service, and blocks private capture of collectively produced code.':
    'Les plans logiciels sur Social Production utilisent la GNU Affero General Public License v3. Elle garde le code source ouvert, exige que les améliorations soient reversées quand le logiciel est proposé comme service, et empêche l’appropriation privée du code produit collectivement.',
  'Derivative work stays open source instead of becoming proprietary.':
    'Les travaux dérivés restent open source au lieu de devenir propriétaires.',
  'Network/service use still requires publishing modifications (closes the GPL service loophole).':
    'Un usage en réseau ou comme service oblige quand même à publier les modifications (ce qui comble la faille de la GPL sur les services).',
  'The output stays in the commons for direct use — not private commercial enclosure.':
    'Ce qui est produit reste dans les communs pour un usage direct, sans accaparement commercial privé.',
  'Hide profile activity from non-followers':
    'Masquer l’activité de mon profil à qui ne me suit pas',
  'Only followers see your projects, threads, events and posts on your profile.':
    'Seules les personnes qui vous suivent voient vos projets, discussions, événements et publications sur votre profil.',
  'Hide personal posts from non-followers': 'Masquer mes publications à qui ne me suit pas',
  'People who don’t follow you don’t see your posts.':
    'Les personnes qui ne vous suivent pas ne voient pas vos publications.',
  'Hide my public activity from others’ personal feeds':
    'Masquer mon activité publique dans les fils personnels des autres',
  'Your projects, threads and events stay out of your followers’ Home feeds.':
    'Vos projets, discussions et événements n’apparaissent pas dans le fil d’accueil de vos abonné·es.',
  'Build or produce something new — e.g. construction, materials, tools, or software from scratch.':
    'Construire ou produire quelque chose de nouveau, p. ex. construction, matériaux, outils ou logiciel créé de zéro.',
  'Maintain, update, or operate something already in use — e.g. keep software running, dinner service, shared care.':
    'Entretenir, mettre à jour ou faire tourner quelque chose d’existant, p. ex. un logiciel, un service de repas, des soins partagés.',
  'Personal service': 'Service personnel',
  'One person offering time or skill through calendar slots and/or written requests.':
    'Une personne propose son temps ou son savoir-faire, sur des créneaux du calendrier et/ou par demandes écrites.',
  'Calendar booking': 'Réservation au calendrier',
  'Show availability on the calendar and let people request a slot.':
    'Affichez vos disponibilités dans le calendrier et laissez les gens demander un créneau.',
  'Direct requests': 'Demandes directes',
  'Let people send written requests without calendar booking.':
    'Laissez les gens envoyer des demandes écrites sans passer par le calendrier.',
  'Calendar + direct': 'Calendrier + direct',
  'Keep slot booking and allow standalone written requests.':
    'Gardez la réservation de créneaux et permettez aussi les demandes écrites seules.',
  'Action · merge needed': 'Action · fusion à faire',
  'Vote · pull request': 'Vote · pull request',
  'Vote · merge capability': 'Vote · droit de fusion',
  'Vote · repository': 'Vote · dépôt',
  'phase change': 'changement de phase',
  plan: 'plan',
  update: 'actualité',
  edit: 'modification',
  link: 'lien',
  'ending a link': 'fin d’un lien',
  'pull request': 'pull request',
  'pull request merge': 'fusion d’une pull request',
  'merge capability': 'droit de fusion',
  'repository replacement': 'remplacement du dépôt',
  'Service request': 'Demande de service',
  'Meetup activity': 'Activité de rencontre',
  'Event activity': 'Activité d’événement',
  'Project activity': 'Activité de projet',
  'serious harm': 'préjudice grave',
  spam: 'spam',
  'This project was removed after a {reason} report.':
    'Ce projet a été retiré après un signalement pour {reason}.',
  'Request {status}': 'Demande {status}',
  'Request not met': 'Demande non satisfaite',
  'Unknown requester': 'personne inconnue',
  '{label} is required': 'Obligatoire : {label}',
  '{label} cannot contain spaces': 'Sans espaces : {label}',
  '{label} must be 3–32 characters': 'De 3 à 32 caractères : {label}',
  'Use 3–32 characters: letters, numbers, hyphens, or underscores. No spaces, and no leading, trailing, or repeated separators.':
    'Utilisez 3 à 32 caractères : lettres, chiffres, traits d’union ou tirets bas. Pas d’espaces, et pas de séparateurs au début, à la fin ou répétés.',
  'That channel name is reserved': 'Ce nom de canal est réservé',
  '{n} channels': { one: '{n} canal', other: '{n} canaux' },
  '{n} communities': { one: '{n} communauté', other: '{n} communautés' },
  'The channel for the whole network. Follow it to see platform-wide projects, events, and governance.':
    'Le canal de tout le réseau. Suivez-le pour voir les projets, événements et décisions qui concernent toute la plateforme.',
  Profile: 'Profil',
  platform: 'plateforme',
  community: 'communauté',
  event: 'événement',
  'Not taking requests.': 'N’accepte pas de demandes.',
  'Calendar requests require a start and finish time':
    'Les demandes au calendrier doivent avoir une heure de début et de fin',
  'This service only accepts direct unscheduled requests':
    'Ce service accepte uniquement les demandes directes sans horaire',
  'That time is outside the listed availability slots. Off-schedule requests are turned off.':
    'Cet horaire est en dehors des créneaux disponibles. Les demandes hors créneaux sont désactivées.',
  Disabled: 'Désactivées',
  'Calendar and direct': 'Calendrier et direct',
  'Direct only': 'Direct uniquement',
  'Calendar only': 'Calendrier uniquement',
  'Slot-bound only': 'Créneaux uniquement',
  'Off-schedule allowed': 'Hors créneaux accepté',
  Email: 'E-mail',
  'A project was shared with you.': 'On a partagé un projet avec vous.',
  'An event was shared with you.': 'On a partagé un événement avec vous.',
  'A request was shared with you.': 'On a partagé une demande avec vous.',
  'A thread was shared with you.': 'On a partagé une discussion avec vous.',
  'A post was shared with you.': 'On a partagé une publication avec vous.',
  '{title} was shared with you.': 'On a partagé ceci avec vous : {title}.',
  'A private event': 'Un événement privé',
  'Stage 2 of 3: merge needed': 'Étape 2 sur 3 : fusion à faire',
  'Stage 3 of 3: merge confirmation needed': 'Étape 3 sur 3 : fusion à confirmer',
  'Stage 1 of 3: pull request vote needed': 'Étape 1 sur 3 : vote sur la pull request',
  'Awaiting a merge-capable member to record the merge ID and merge link.':
    'En attente d’un membre ayant le droit de fusion pour enregistrer l’identifiant et le lien de la fusion.',
  'Awaiting confirmation that the recorded merge matches this pull request.':
    'En attente de confirmation que la fusion enregistrée correspond à cette pull request.',
  'Awaiting approval before anyone can record a merge.':
    'En attente d’approbation avant de pouvoir enregistrer une fusion.',
  '{percent}% yes · {n}/{total} voted · {needed}% needed':
    '{percent} % de oui · {n}/{total} votes · il faut {needed} %',
  'Pull request approved': 'Pull request approuvée',
  'Voting passed and your pull request is approved for merge.':
    'Le vote est adopté et votre pull request peut être fusionnée.',
  Revoke: 'Retirer',
  Grant: 'Accorder',
  'Pull request vote': 'Vote sur une pull request',
  'Merge confirmation': 'Confirmation de fusion',
  'Merge needed': 'Fusion à faire',
  'Record merge': 'Enregistrer la fusion',
  'Merge capability': 'Droit de fusion',
  member: 'membre',
  'Repository replacement': 'Remplacement du dépôt',
  'Revoke merge capability': 'Retirer le droit de fusion',
  'Grant merge capability': 'Accorder le droit de fusion',
  'Stop {name} merging?': 'Ne plus laisser {name} fusionner ?',
  'Let {name} merge?': 'Laisser {name} fusionner ?',
  'Pull request': 'Pull request',
  'Pull request approval': 'Approbation de pull request',
  unknown: 'inconnu',
  'Merge capability change': 'Changement du droit de fusion',
  'from {name}': 'de {name}',
  'to {name}': 'à {name}',
  '{n} waiting': '{n} en attente',
  '{n}m': '{n} min',
  '{n}h': '{n} h',
  '{n}d': '{n} j',
  'created {when}': 'créé · {when}',
  'updated {when}': 'mis à jour · {when}',
  'Importance {n} of 10': 'Importance {n} sur 10',
  Member: 'Membre',
  Convert: 'Convertir',
  'Phase change': 'Changement de phase',
  'New details': 'Nouveaux détails',
  'New title': 'Nouveau titre',
  'New description': 'Nouvelle description',
  'New location': 'Nouveau lieu',
  'New update': 'Nouvelle actualité',
  'Remove member': 'Retirer un membre',
  'Request settings': 'Réglages des demandes',
  'Move to {phase}': 'Passer à la phase {phase}',
  'About Social Production': 'À propos de Social Production',
  'Organising useful work together, for use rather than sale.':
    'Organiser ensemble un travail utile, pour l’usage plutôt que pour la vente.',
  '{title} in short': '{title} en bref',
  'Further reading': 'Pour aller plus loin',
  'Get involved!': 'Participez !',
  'Get the app': 'Installer l’application',
  "You're using the installed app.": 'Vous utilisez l’application installée.',
};
