import type { Entry } from '../languages.ts';

export const part14: Record<string, Entry> = {
  'Join Social Production': 'Rejoindre Social Production',
  'Organise useful work with the people around you.':
    'Organisez un travail utile avec les personnes autour de vous.',
  'Account mode': 'Mode du compte',
  'Waiting for your passkey…': 'En attente de votre clé d’accès…',
  'Log in with a passkey': 'Se connecter avec une clé d’accès',
  'Link with a signed-in device': 'Associer à un appareil connecté',
  'Just looking?': 'Juste pour voir ?',
  'Keep browsing without an account': 'Continuer sans compte',
  Mine: 'À moi',
  Managers: 'Gestion',
  'Holding bodies': 'Organismes détenteurs',
  Holders: 'Détenteurs',
  Funds: 'Cagnottes',
  'Everything the network holds. Nothing here is ever sold.':
    'Tout ce que le réseau détient. Rien ici n’est jamais vendu.',
  'Add your home area to see whether a holding body covers it.':
    'Indiquez votre zone pour voir si un organisme détenteur la couvre.',
  'The commons and its funds are held by a non-profit for the place they’re in.':
    'Les communs et leurs cagnottes sont détenus par une organisation à but non lucratif du lieu où ils se trouvent.',
  'Add your home area': 'Indiquer votre zone',
  'No holding body covers {place} yet.': 'Aucun organisme détenteur ne couvre encore {place}.',
  'No holding body covers your area yet.': 'Aucun organisme détenteur ne couvre encore votre zone.',
  'The commons and its funds need a non-profit that holds them for the network, so nothing can be added here until one is approved. You can start one: the guide walks you through it.':
    'Les communs et leurs cagnottes ont besoin d’une organisation à but non lucratif qui les détient pour le réseau. Rien ne peut donc être ajouté ici tant qu’il n’y en a pas d’approuvée. Vous pouvez en lancer une : le guide vous accompagne.',
  'Set up a holding body': 'Créer un organisme détenteur',
  'Legal name': 'Nom légal',
  'Legal form': 'Forme juridique',
  'Registration number': 'Numéro d’enregistrement',
  'Where it may hold the commons': 'Où il peut détenir les communs',
  'Country or region codes, comma separated: "AU" for all of Australia, "AU-VIC" for Victoria.':
    'Codes de pays ou de région, séparés par des virgules : « AU » pour toute l’Australie, « AU-VIC » pour le Victoria.',
  'Constitution (link)': 'Statuts (lien)',
  'All optional. Shown once the network approves the body. You and any purchaser can change them later on its page.':
    'Tout est facultatif. Affiché une fois l’organisme approuvé par le réseau. Vous et tout responsable des achats pourrez les modifier plus tard sur sa page.',
  'You become its founder and first purchaser: shown publicly on its page, and told when a fund is full and the item needs buying.':
    'Vous en devenez la personne fondatrice et la première responsable des achats : c’est affiché publiquement sur sa page, et on vous prévient quand une cagnotte est complète et qu’il faut acheter.',
  'On behalf of this body, I sign holding agreement v1 and confirm its clauses are in our constitution.':
    'Au nom de cet organisme, je signe l’accord de détention v1 et confirme que ses clauses figurent dans nos statuts.',
  'Send for a network vote': 'Soumettre au vote du réseau',
  'No holding bodies have applied yet.': 'Aucun organisme détenteur n’a encore fait de demande.',
  'At least 66% of the network supports it. Funds and commons items can be tied to it.':
    'Au moins 66 % du réseau le soutient. Des cagnottes et des biens des communs peuvent y être rattachés.',
  'A new application. The whole network votes, like a Platform decision.':
    'Une nouvelle demande. Tout le réseau vote, comme pour une décision de la plateforme.',
  'Support fell below 66% for too long. Its commons items stay listed and must move to another approved body in the same jurisdiction.':
    'Le soutien est resté trop longtemps sous 66 %. Ses biens des communs restent listés et doivent passer à un autre organisme approuvé du même ressort juridique.',
  'This holding body isn’t listed (yet).': 'Cet organisme détenteur n’est pas (encore) listé.',
  '{n}% support · {votes} votes': '{n} % de soutien · {votes} votes',
  '{n}% support · {votes} of {q} votes': '{n} % de soutien · {votes} votes sur {q}',
  'needs 66%': 'il faut 66 %',
  'needs 66% and {q} votes': 'il faut 66 % et {q} votes',
  'Short of support: frozen on {date} unless it gets back to 66%.':
    'Soutien insuffisant : gelé le {date} s’il ne revient pas à 66 %.',
  'Your vote': 'Votre vote',
  Registration: 'Enregistrement',
  'May hold in': 'Peut détenir en',
  Agreement: 'Accord',
  'v{n} · applied {date}': 'v{n} · demande du {date}',
  Constitution: 'Statuts',
  'Open the commons management project': 'Ouvrir le projet de gestion des communs',
  'The network approved this body. Open its project to start recording the commons.':
    'Le réseau a approuvé cet organisme. Ouvrez son projet pour commencer à enregistrer les communs.',
  'Once the network approves it, a purchaser opens its commons management project.':
    'Une fois l’organisme approuvé par le réseau, une personne responsable des achats ouvre son projet de gestion des communs.',
  'Showing {country}, from where you are.': 'Affiché : {country}, d’après votre position.',
  'No guide for your country yet, so this shows the United States.':
    'Pas encore de guide pour votre pays : voici donc celui des États-Unis.',
  Country: 'Pays',
  'Steps in {country}': 'Étapes : {country}',
  'General guidance, not legal advice. Have a lawyer check your constitution.':
    'Informations générales, pas un conseil juridique. Faites vérifier vos statuts par un·e juriste.',
  'The holding agreement, v1': 'L’accord de détention, v1',
  Apply: 'Faire la demande',
  Insurance: 'Assurance',
  'e.g. Public liability and tools, paid by a fund, renews March':
    'p. ex. Responsabilité civile et outils, payée par une cagnotte, renouvellement en mars',
  'None recorded': 'Aucune enregistrée',
  Change: 'Changer',
  'Sealed to {n} purchasers.': 'Chiffrée pour {n} responsables des achats.',
  'Payment key': 'Clé de paiement',
  'A read-only key is sealed to you, so this app can confirm Stripe payments.':
    'Une clé en lecture seule est chiffrée pour vous, ce qui permet à cette application de confirmer les paiements Stripe.',
  'Paste a restricted key from the body’s Stripe account with one permission, Checkout Sessions: Read. It is sealed to each purchaser; nobody else can read it. Opening a project’s Assets tab on this app then records the paid Stripe donations to its funds.':
    'Collez une clé restreinte du compte Stripe de l’organisme avec une seule autorisation, Checkout Sessions : Read. Elle est chiffrée pour chaque responsable des achats ; personne d’autre ne peut la lire. Ouvrir ensuite l’onglet Communs d’un projet dans cette application enregistre les dons Stripe payés à ses cagnottes.',
  'Restricted key': 'Clé restreinte',
  'rk_live_…': 'rk_live_…',
  'Replace the key': 'Remplacer la clé',
  'Seal the key': 'Chiffrer la clé',
  'Commons management project': 'Projet de gestion des communs',
  Items: 'Biens',
  'Open the project': 'Ouvrir le projet',
  Money: 'Argent',
  'Every dollar belongs to one fund. No balance is kept.':
    'Chaque dollar appartient à une seule cagnotte. Aucun solde n’est gardé.',
  'No funds yet.': 'Pas encore de cagnottes.',
  'How to pay': 'Comment payer',
  'No payment details yet.': 'Pas encore d’informations de paiement.',
  'Donors see these once the network approves this body.':
    'Les personnes qui donnent les voient une fois l’organisme approuvé par le réseau.',
  'Money goes straight to the body’s own account. Its purchasers record each payment.':
    'L’argent va directement sur le compte de l’organisme. Ses responsables des achats enregistrent chaque paiement.',
  'Change payment options': 'Modifier les moyens de paiement',
  'Add payment options': 'Ajouter des moyens de paiement',
  'Purchasers · {n}': 'Responsables des achats · {n}',
  'They can spend from its bank account. They’re told when a fund is full and buy the item. Any purchaser can add others.':
    'Ces personnes peuvent dépenser depuis son compte bancaire. On les prévient quand une cagnotte est complète, et elles achètent l’article. Chaque responsable des achats peut en ajouter d’autres.',
  founder: 'fondateur·rice',
  '{n} purchases': '{n} achats',
  'Make founder': 'Nommer fondateur·rice',
  'Add a purchaser': 'Ajouter un·e responsable des achats',
  '+ Add a purchaser': '+ Ajouter un·e responsable des achats',
  'Remove {name} as a purchaser?': 'Retirer {name} des responsables des achats ?',
  'Make {name} the founder?': 'Nommer {name} fondateur·rice ?',
  'They can no longer spend from the body’s account. The change shows in its history.':
    'Cette personne ne peut plus dépenser depuis le compte de l’organisme. Le changement apparaît dans son historique.',
  'Only the founder removes purchasers. You stay a purchaser.':
    'Seule la personne fondatrice retire des responsables des achats. Vous restez responsable des achats.',
  'You buy for · {n}': 'Vous achetez pour · {n}',
  '{n} funds are full and waiting for you': {
    one: '{n} cagnotte est complète et vous attend',
    other: '{n} cagnottes sont complètes et vous attendent',
  },
  'Nothing to buy right now': 'Rien à acheter pour le moment',
  'Payment options': 'Moyens de paiement',
  '{n} to buy': '{n} à acheter',
  'Your donations · {n}': 'Vos dons · {n}',
  '{group} · you gave {amount} on {date}': '{group} · vous avez donné {amount} le {date}',
  '{amount} back': '{amount} remboursés',
  'Only donations you made with your name show here. A private donation’s donor is sealed so only the holding body can read it, for refunds.':
    'Seuls les dons faits avec votre nom s’affichent ici. Pour un don privé, le nom de la personne est chiffré : seul l’organisme détenteur peut le lire, pour les remboursements.',
  'for {space}': 'pour {space}',
  'for me': 'pour moi',
  '{n} days late': '{n} jours de retard',
  'Waiting for a vote': 'En attente d’un vote',
  'Only you see this tab. Groups see what they borrowed only on their own Commons tab.':
    'Cet onglet n’est visible que par vous. Les groupes voient ce qu’ils ont emprunté uniquement dans leur propre onglet Communs.',
  'Nothing borrowed, bought or given yet. Borrow from the network before buying.':
    'Rien d’emprunté, d’acheté ni de donné pour l’instant. Empruntez au réseau avant d’acheter.',
  '{n} overdue · {name}': '{n} en retard · {name}',
  'Your next requests show this as a flag; nothing is blocked.':
    'Vos prochaines demandes le signalent ; rien n’est bloqué.',
  'Open its hand-over': 'Ouvrir sa remise',
  'With me · {n}': 'Avec moi · {n}',
  'Hide past': 'Masquer le passé',
  'Show past ({n})': 'Voir le passé ({n})',
  'Nothing borrowed right now.': 'Rien d’emprunté pour le moment.',
  'Waiting for a vote · {n}': 'En attente d’un vote · {n}',
  'Search the commons': 'Chercher dans les communs',
  'Search {n} items': 'Chercher parmi {n} biens',
  'All types': 'Tous les types',
  Status: 'État',
  'Any group': 'Tous les groupes',
  'Nothing held yet. Things join the commons as gifts or through funds, kept by commons management projects.':
    'Rien de détenu pour l’instant. Les choses rejoignent les communs par des dons ou des cagnottes, et sont gardées par des projets de gestion des communs.',
  'Nothing matches. Try another word or filter.':
    'Aucun résultat. Essayez un autre mot ou un autre filtre.',
  '{from}–{to} of {n}': '{from}–{to} sur {n}',
  Previous: 'Précédent',
  'No funds under way. Any project can start one from its Commons tab.':
    'Aucune cagnotte en cours. Tout projet peut en lancer une depuis son onglet Communs.',
  'Where are its things kept?': 'Où ses choses sont-elles gardées ?',
  'Search the storage place': 'Chercher le lieu de stockage',
  'It puts the project on the map, with lines to what it lends and gives.':
    'Le projet apparaît sur la carte, avec des lignes vers ce qu’il prête et donne.',
  'Where is it shared?': 'Où est-ce partagé ?',
  today: 'aujourd’hui',
};
