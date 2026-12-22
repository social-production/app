import type { Entry } from '../languages.ts';

export const part10: Record<string, Entry> = {
  '{n} people have not voted': {
    one: '{n} personne n’a pas voté',
    other: '{n} personnes n’ont pas voté',
  },
  '{percent}% approval': '{percent} % d’approbation',
  Active: 'Active',
  Rejected: 'Rejetée',
  'Apply here': 'Déposez votre demande ici',
  'The whole network votes. Once approved, its asset management project opens in Activity.':
    'Tout le réseau vote. Une fois l’organisme approuvé, son projet de gestion des biens s’ouvre en phase Activité.',
  'Open a bank account': 'Ouvrez un compte bancaire',
  'In its name. Link a payment provider so the app confirms each donation.':
    'À son nom. Reliez un prestataire de paiement pour que l’application confirme chaque don.',
  'United States': 'États-Unis',
  'Northside Commons, Inc.': 'Northside Commons, Inc.',
  'Nonprofit corporation, 501(c)(3)': 'Nonprofit corporation, 501(c)(3)',
  'EIN 12-3456789': 'EIN 12-3456789',
  'Pick a legal form': 'Choisissez une forme juridique',
  'A nonprofit corporation in your state. Apply to the IRS for 501(c)(3) status (Form 1023-EZ if small) so donations are tax-deductible.':
    'Une nonprofit corporation (organisation à but non lucratif) dans votre État. Demandez à l’IRS le statut 501(c)(3) (formulaire 1023-EZ si elle est petite) pour que les dons soient déductibles des impôts.',
  'Put the agreement in its articles': 'Mettez l’accord dans ses statuts',
  'Your articles of incorporation need a dissolution clause anyway: make it the holding agreement, word for word.':
    'Vos statuts (articles of incorporation) doivent de toute façon contenir une clause de dissolution : reprenez-y l’accord de détention, mot pour mot.',
  'Register it': 'Enregistrez-le',
  'File articles with your Secretary of State, then get an EIN from the IRS.':
    'Déposez les statuts auprès du Secretary of State de votre État, puis obtenez un EIN auprès de l’IRS.',
  'In its name, using the EIN. Link a payment provider so the app confirms each donation.':
    'À son nom, avec l’EIN. Reliez un prestataire de paiement pour que l’application confirme chaque don.',
  'United Kingdom': 'Royaume-Uni',
  'Northside Commons CIO': 'Northside Commons CIO',
  'Charitable incorporated organisation': 'Charitable incorporated organisation',
  'Charity no. 1201234': 'Charity no. 1201234',
  'A charitable incorporated organisation (CIO), or a community interest company (CIC) limited by guarantee, which comes with a statutory asset lock.':
    'Une charitable incorporated organisation (CIO), ou une community interest company (CIC) limitée par garantie, qui comporte un verrouillage légal des actifs (asset lock).',
  'Put the agreement in its constitution': 'Mettez l’accord dans ses statuts',
  'Add the clauses to the CIO constitution or the CIC articles alongside the asset lock.':
    'Ajoutez les clauses à la constitution de la CIO ou aux articles de la CIC, à côté du verrouillage des actifs.',
  'A CIO with the Charity Commission; a CIC with Companies House and the CIC Regulator.':
    'Une CIO auprès de la Charity Commission ; une CIC auprès de Companies House et du CIC Regulator.',
  Canada: 'Canada',
  'Northside Commons': 'Northside Commons',
  'Not-for-profit corporation (CNCA)': 'Organisation à but non lucratif (loi BNL)',
  'Corp. no. 1234567-8': 'Société n° 1234567-8',
  'A not-for-profit corporation, federally under the CNCA or in your province. Charity registration with the CRA is optional.':
    'Une organisation à but non lucratif, au niveau fédéral sous la loi BNL ou dans votre province. L’enregistrement comme organisme de bienfaisance auprès de l’ARC est facultatif.',
  'Put the agreement in its by-laws': 'Mettez l’accord dans ses règlements administratifs',
  'Include the clauses in the articles and by-laws, especially distribution of property on dissolution.':
    'Incluez les clauses dans les statuts et les règlements administratifs, surtout pour la répartition des biens en cas de dissolution.',
  'With Corporations Canada or your provincial registry.':
    'Auprès de Corporations Canada ou du registre de votre province.',
  Australia: 'Australie',
  'Northside Commons Inc.': 'Northside Commons Inc.',
  'Incorporated association': 'Incorporated association',
  'An incorporated association in your state, or a company limited by guarantee for all of Australia. ACNC charity registration is optional.':
    'Une incorporated association dans votre État, ou une company limited by guarantee pour toute l’Australie. L’enregistrement comme organisme caritatif auprès de l’ACNC est facultatif.',
  'Put the agreement in its rules': 'Mettez l’accord dans son règlement',
  'Add the clauses to its rules or constitution, including where assets go on winding up.':
    'Ajoutez les clauses à son règlement ou à ses statuts, y compris la destination des actifs en cas de liquidation.',
  'With your state regulator (e.g. Consumer Affairs Victoria) or with ASIC, then get an ABN.':
    'Auprès de l’autorité de votre État (p. ex. Consumer Affairs Victoria) ou de l’ASIC, puis obtenez un ABN.',
  Germany: 'Allemagne',
  'Gemeingut Werkzeug e.V.': 'Gemeingut Werkzeug e.V.',
  'Eingetragener Verein (e.V.)': 'Eingetragener Verein (e.V.)',
  'VR 12345': 'VR 12345',
  'A registered association (e.V.), founded by at least 7 members. Ask the Finanzamt for non-profit status (Gemeinnützigkeit).':
    'Une association enregistrée (e.V.), fondée par au moins 7 membres. Demandez au Finanzamt le statut d’utilité publique (Gemeinnützigkeit).',
  'Put the agreement in its Satzung': 'Mettez l’accord dans sa Satzung',
  'Add the clauses to the statutes, including the Vermögensbindung on dissolution.':
    'Ajoutez les clauses aux statuts, y compris la Vermögensbindung en cas de dissolution.',
  'At the Vereinsregister of your local Amtsgericht, through a notary.':
    'Au Vereinsregister de votre Amtsgericht local, par l’intermédiaire d’un notaire.',
  'Assets are held for the network and never sold, rented out or used as security.':
    'Les biens sont détenus pour le réseau et jamais vendus, loués ni donnés en garantie.',
  'Their use, lending, moves and write-offs are decided by the network’s votes in the app.':
    'Leur usage, leurs prêts, leurs transferts et leurs sorties du registre sont décidés par les votes du réseau dans l’application.',
  'Fund money is spent only on its item, or returned to donors.':
    'L’argent d’une cagnotte est dépensé uniquement pour son objet, ou rendu aux personnes qui ont donné.',
  'If support is withdrawn, all assets pass to another approved body in the same jurisdiction.':
    'Si le soutien est retiré, tous les biens passent à un autre organisme approuvé du même ressort juridique.',
  'Any member of the network may enforce these rules.':
    'Tout membre du réseau peut faire respecter ces règles.',
  'You were invited to an event: {title}. Accept or decline it in Invites.':
    'On vous invite à un événement : {title}. Acceptez ou refusez dans Invitations.',
  'You were invited to join {title}. Accept or decline it in Invites.':
    'On vous invite à rejoindre {title}. Acceptez ou refusez dans Invitations.',
  'A browser': 'Un navigateur',
  '{browser} on {system}': '{browser} sur {system}',
  Link: 'Lier',
  Sever: 'Rompre',
  'Voted links': 'Liens votés',
  'Commons lent': 'Communs prêtés',
  'Commons given or used up': 'Communs donnés ou consommés',
  'Produce delivered': 'Production livrée',
  'Bought by a fund': 'Acheté par une cagnotte',
  'Use links to connect this with related projects, events and requests.':
    'Les liens relient ceci à des projets, événements et demandes proches.',
  'Waiting for this project to receive the request.':
    'En attente que ce projet reçoive la demande.',
  'Approved on this side.': 'Approuvé de ce côté.',
  'This side can no longer approve the request.': 'Ce côté ne peut plus approuver la demande.',
  'Waiting for more approvals.': 'En attente d’autres approbations.',
  'Sever open': 'Rupture en cours',
  'not decided': 'pas décidé',
  '{name} said no': '{name} a dit non',
  'this project said no': 'ce projet a dit non',
  'Link ended': 'Lien terminé',
  'both sides voted': 'les deux côtés ont voté',
  'Vote to end the link': 'Vote pour mettre fin au lien',
  'Not linked': 'Pas lié',
  Kept: 'Gardé',
  Out: 'Prêté',
  Overdue: 'En retard',
  Returned: 'Rendu',
  '{n} going · needs {more} more': '{n} y vont · encore {more}',
  '{n}/{total} signed up': '{n}/{total} inscriptions',
  '10 km': '10 km',
  '25 km': '25 km',
  '50 km': '50 km',
  '100 km': '100 km',
  '250 km': '250 km',
  '500 km': '500 km',
  '1000 km': '1000 km',
  '{day}s': 'Le {day}',
  'Whenever members set a session': 'Quand des membres fixent une séance',
  Hidden: 'Masqué',
  'Under review': 'En cours d’examen',
  Removed: 'Retiré',
  Dismissed: 'Classé sans suite',
  'sized from audience of ~{n}': 'calculé pour un public d’environ {n}',
  'Delete at {n} votes cast': 'Suppression à {n} votes exprimés',
  '{percent}% yes': '{percent} % de oui',
  'Hide at {n} votes cast': 'Masquage à {n} votes exprimés',
  'Hidden at {n} votes cast': 'Masqué à {n} votes exprimés',
  'Current: {yes} yes · {no} no · {total} total':
    'Actuellement : {yes} oui · {no} non · {total} au total',
  'Removed for spam': 'Retiré pour spam',
  'Removed for serious harm': 'Retiré pour préjudice grave',
  'not signed up': 'sans inscription',
  'for you': 'pour vous',
  'for {name}': 'pour {name}',
  'Pick up {name}': 'À récupérer : {name}',
  'Collect {name}': 'À récupérer : {name}',
  'Commons · pick up': 'Communs · à récupérer',
  'Return {name}': 'À rendre : {name}',
  'Commons · return by': 'Communs · à rendre',
  'Commons · overdue': 'Communs · en retard',
  '{n} GB': '{n} Go',
  '{n} of {of} going': '{n} sur {of} y vont',
  '+{n} more': { one: '+{n} autre', other: '+{n} autres' },
  Now: 'Maintenant',
  'Vote on advancing to {phase}.': 'Votez sur le passage à la phase {phase}.',
  'Project phase change executed': 'Changement de phase du projet effectué',
  'The project phase changed to {phase}.': 'Le projet est maintenant en phase {phase}.',
  'Replied to your thread': 'A répondu à votre discussion',
  'Replied to your post': 'A répondu à votre publication',
  'Replied to your event': 'A répondu à votre événement',
  'Replied to your request': 'A répondu à votre demande',
  'Replied to your proposal': 'A répondu à votre proposition',
  'You were mentioned.': 'Quelqu’un parle de vous.',
  'Replied to your project': 'A répondu à votre projet',
  'Replied to your comment': 'A répondu à votre commentaire',
};
