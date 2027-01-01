import type { Entry } from '../languages.ts';

/** Privacy policy, child safety rules, joining at 18 and deleting an account (docs/mockups/store-ready.html). */
export const storeScreens: Record<string, Entry> = {
  'A copy of everything public. For people who use the website also: their private chats, when they signed up and were last active, their passkeys (the public half), and what each browser says it is. For people who allow notifications: an address for each device.':
    'Une copie de tout ce qui est public. Pour les personnes qui utilisent aussi le site web : leurs conversations privées, la date de leur inscription et de leur dernière activité, leurs clés d’accès (la moitié publique) et ce que chaque navigateur dit être. Pour les personnes qui autorisent les notifications : une adresse pour chaque appareil.',
  'A place you search for, or the spot to be named, goes to OpenStreetMap’s Nominatim service. The map’s pictures come from CARTO or MapLibre, who see your internet address and which part of the map you look at.':
    'Le lieu que vous cherchez, ou le point à nommer, est envoyé au service Nominatim d’OpenStreetMap. Les images de la carte viennent de CARTO ou de MapLibre, qui voient votre adresse internet et la partie de la carte que vous regardez.',
  Age: 'Âge',
  'Any sexual content involving someone under 18, also when it is drawn or made by a computer. Approaching a child sexually, or asking a child for pictures. Threatening a child with pictures. Sharing where to find such material.':
    'Tout contenu sexuel impliquant une personne de moins de 18 ans, même dessiné ou créé par ordinateur. Approcher un enfant à des fins sexuelles, ou lui demander des images. Menacer un enfant avec des images. Indiquer où trouver ce genre de contenu.',
  'Anyone can read these, also without an account, with your username on them: your profile; public projects, events, requests, posts, comments and project chats, with their photos, files and places; your votes, ratings and roles; who you follow and vouch for; reports you make about public posts; what you borrow or give in the commons; and donations, unless you give privately.':
    'Tout le monde peut lire ceci, même sans compte, avec votre nom d’utilisateur : votre profil ; les projets, événements, demandes, publications, commentaires et chats de projet publics, avec leurs photos, fichiers et lieux ; vos votes, évaluations et rôles ; les personnes que vous suivez et parrainez ; vos signalements de publications publiques ; ce que vous empruntez ou donnez dans les communs ; et les dons, sauf si vous donnez en privé.',
  'Anyone on the network can see that one account invited another, but not to what. Anyone in a chat can save a copy of it.':
    'Tout le monde sur le réseau peut voir qu’un compte en a invité un autre, mais pas à quoi. Toute personne présente dans une conversation peut en enregistrer une copie.',
  'Block them. You can also report a message in the chat.':
    'Bloquez cette personne. Vous pouvez aussi signaler un message dans la conversation.',
  'Call the police first. In Australia the number is 000.':
    'Appelez d’abord la police. En Australie, le numéro est le 000.',
  'Camera, microphone and files': 'Caméra, micro et fichiers',
  'Changes to this policy are posted here.':
    'Les modifications de cette politique sont publiées ici.',
  'Child safety rules': 'Règles de protection des enfants',
  'Choose it below on their profile, tap ⋮, then Report.':
    'Choisissez l’élément plus bas sur son profil, touchez ⋮, puis Signaler.',
  'Close my account anyway': 'Fermer mon compte quand même',
  'Closing your account': 'Fermeture de votre compte',
  'Computers in the network connect to each other, so the ones yours connects to can see your internet address. When you open the feed, search or look at the map, computers of other members or the seed answer, and get your search words or the place you are looking at.':
    'Les ordinateurs du réseau se connectent entre eux : ceux auxquels le vôtre se connecte peuvent donc voir votre adresse internet. Quand vous ouvrez le fil, faites une recherche ou regardez la carte, les ordinateurs d’autres membres ou le nœud de départ répondent, et reçoivent les mots que vous cherchez ou le lieu que vous regardez.',
  'Copies on other people’s devices can’t be called back, so telling the police matters.':
    'Les copies sur les appareils d’autres personnes ne peuvent pas être reprises : il est donc important de prévenir la police.',
  'Copies on other people’s devices. Nobody can call those back.':
    'Les copies sur les appareils d’autres personnes. Personne ne peut les reprendre.',
  'Could not delete this account.': 'Impossible de supprimer ce compte.',
  'Delete your account any time in Settings. Your profile and your own posts go with it.':
    'Supprimez votre compte quand vous voulez dans les Réglages. Votre profil et vos propres publications disparaissent avec lui.',
  'Deleted account': 'Compte supprimé',
  'Deleting your account': 'Supprimer votre compte',
  'Direct messages, groups, private communities and private events are held only by their members’ devices, and are encrypted while they travel.':
    'Les messages directs, les groupes, les communautés privées et les événements privés sont conservés uniquement par les appareils de leurs membres, et sont chiffrés pendant leur trajet.',
  'Donations go to a legal organisation that the network approved, through its own payment page or bank account. We never receive the money or see your card. The amount is public, and so is your name unless you give privately.':
    'Les dons vont à une organisation légale approuvée par le réseau, par sa propre page de paiement ou son compte bancaire. Nous ne recevons jamais l’argent et ne voyons jamais votre carte. Le montant est public, et votre nom aussi, sauf si vous donnez en privé.',
  'Don’t share it, not even to warn others. Tap ⋮ on it, then Report. Then write to {contact} and say where it is, without sending the material itself.':
    'Ne le partagez pas, même pour prévenir d’autres personnes. Touchez ⋮ sur ce contenu, puis Signaler. Écrivez ensuite à {contact} et dites où il se trouve, sans envoyer le contenu lui-même.',
  'Emptying your profile': 'Vidage de votre profil',
  'For good. Here is exactly what goes and what stays.':
    'Définitivement. Voici exactement ce qui disparaît et ce qui reste.',
  'I am 18 or older': 'J’ai 18 ans ou plus',
  'If a child is in danger now': 'Si un enfant est en danger maintenant',
  'If you have lost your 24 words and are signed in nowhere, nobody can delete the account for you, because nobody else has the key.':
    'Si vous avez perdu vos 24 mots et n’êtes connecté·e nulle part, personne ne peut supprimer le compte pour vous, car personne d’autre n’a la clé.',
  'If you see it': 'Si vous en voyez',
  'In Settings, under Account, choose Delete account. Your profile is emptied, your posts, threads and comments are taken down, and the account is closed for good. If you used the website, the seed deletes your private chats and sign-in records 30 days later.':
    'Dans les Réglages, sous Compte, choisissez Supprimer le compte. Votre profil est vidé, vos publications, discussions et commentaires sont retirés, et le compte est fermé définitivement. Si vous avez utilisé le site web, le nœud de départ supprime vos conversations privées et vos données de connexion 30 jours plus tard.',
  'In a call, the other person’s device can see your internet address, and a Google server helps the two devices find each other.':
    'Lors d’un appel, l’appareil de l’autre personne peut voir votre adresse internet, et un serveur de Google aide les deux appareils à se trouver.',
  'Calls use a relay, a computer in the network that passes the sound on. It sees the internet addresses of both devices but can’t hear the call. “Only call directly” in Settings keeps your calls away from relays.':
    'Les appels utilisent un relais, un ordinateur du réseau qui transmet le son. Il voit les adresses internet des deux appareils, mais ne peut pas entendre l’appel. Avec « Appeler uniquement en direct », dans les Réglages, vos appels ne passent par aucun relais.',
  'In the apps, each device makes a key of its own and keeps it. On the website, the seed runs one device of your account for you and holds its key.':
    'Dans les applications, chaque appareil crée sa propre clé et la garde. Sur le site web, le nœud de départ fait fonctionner pour vous un appareil de votre compte et détient sa clé.',
  'It isn’t a real person': 'Ce n’est pas une vraie personne',
  'Its letters (fonts) come from Google, which sees your internet address. Your sign-in, settings and drafts are kept in your browser. There are no advertising or tracking cookies.':
    'Ses lettres (polices) viennent de Google, qui voit votre adresse internet. Votre connexion, vos réglages et vos brouillons sont conservés dans votre navigateur. Il n’y a aucun cookie publicitaire ou de suivi.',
  'Keep the app open. If it closes, it carries on when you open it again.':
    'Gardez l’application ouverte. Si elle se ferme, cela reprendra quand vous la rouvrirez.',
  'Last updated: {date}. Operator: {name}. Contact: {contact}.':
    'Dernière mise à jour : {date}. Exploitant : {name}. Contact : {contact}.',
  'Mark the account as a bot. Members review it.':
    'Marquez le compte comme bot. Les membres l’examinent.',
  'Messages or calls to me': 'Des messages ou des appels que je reçois',
  'Never allowed': 'Jamais autorisé',
  'Not possible right now.': 'Impossible pour le moment.',
  'Only if you allow them, your device gets an address from Google, your UnifiedPush app or your browser’s maker, and gives it to the seed and up to two other computers that members approved. When you turn notifications off, sign out or delete your account, the address is taken back.':
    'Seulement si vous les autorisez, votre appareil obtient une adresse auprès de Google, de votre application UnifiedPush ou de l’éditeur de votre navigateur, et la donne au nœud de départ et à deux autres ordinateurs au plus, approuvés par les membres. Quand vous désactivez les notifications, vous déconnectez ou supprimez votre compte, l’adresse est retirée.',
  'Other people’s devices keep copies of all this. You can edit or delete a post, and the app then stops showing it, but the record stays on the network.':
    'Les appareils d’autres personnes gardent des copies de tout cela. Vous pouvez modifier ou supprimer une publication, et l’application cesse alors de l’afficher, mais l’enregistrement reste sur le réseau.',
  Payments: 'Paiements',
  'Privacy policy': 'Politique de confidentialité',
  'Projects, events and requests you started stay, without your name, and so do your votes and the messages you sent to others. Other people’s devices may keep copies of what was public, and nobody can call those back.':
    'Les projets, événements et demandes que vous avez lancés restent, sans votre nom, tout comme vos votes et les messages que vous avez envoyés à d’autres. Les appareils d’autres personnes peuvent garder des copies de ce qui était public, et personne ne peut les reprendre.',
  'Projects, events and requests you started, and your votes, under the name “Deleted account”. Other people take part in them.':
    'Les projets, événements et demandes que vous avez lancés, et vos votes, sous le nom « Compte supprimé ». D’autres personnes y participent.',
  'Public things are public for good. We don’t sell data, show ads, or use analytics or tracking.':
    'Ce qui est public l’est définitivement. Nous ne vendons pas de données, n’affichons pas de publicité et n’utilisons ni outils d’analyse ni suivi.',
  'Public too are technical records the network needs: your public key and one for each of your devices, that you were active (at most once an hour), and your app’s version and storage setting.':
    'Sont aussi publiques les données techniques dont le réseau a besoin : votre clé publique et une pour chacun de vos appareils, le fait que vous avez été en activité (au plus une fois par heure), ainsi que la version et le réglage de stockage de votre application.',
  'Report {name}': 'Signaler {name}',
  'Rules and privacy': 'Règles et confidentialité',
  'Sexual content involving children, scams, and anything else that is against the law.':
    'Du contenu sexuel impliquant des enfants, des arnaques et tout ce qui est contraire à la loi.',
  'Signing out': 'Déconnexion',
  'Social Production is a peer-to-peer network. What you publish is stored by the computers taking part, including yours. The operator runs the website and one server that is always on, the seed.':
    'Social Production est un réseau de pair à pair. Ce que vous publiez est conservé par les ordinateurs qui y participent, y compris le vôtre. L’exploitant fait fonctionner le site web et un serveur toujours allumé, le nœud de départ.',
  'Social Production is for people aged 18 and over. Everyone confirms this when they join.':
    'Social Production est réservé aux personnes de 18 ans et plus. Chaque personne le confirme en rejoignant le réseau.',
  'Something they wrote or posted': 'Quelque chose que cette personne a écrit ou publié',
  'Taking down your posts and comments': 'Retrait de vos publications et commentaires',
  'The app asks where you are only when you tap to use it, and only roughly. It never follows you or asks in the background.':
    'L’application demande où vous êtes seulement quand vous touchez pour l’utiliser, et seulement de façon approximative. Elle ne vous suit jamais et ne le demande jamais en arrière-plan.',
  'The camera is used only to scan QR codes, and the microphone only in calls, which are encrypted and never recorded. Only the photos and files you choose are used. Photos are made smaller first, which removes the location a camera may have saved in them. Other files are sent as they are.':
    'La caméra sert uniquement à scanner des codes QR, et le micro uniquement pendant les appels, qui sont chiffrés et jamais enregistrés. Seuls les photos et les fichiers que vous choisissez sont utilisés. Les photos sont d’abord réduites, ce qui supprime la position que l’appareil photo a pu y enregistrer. Les autres fichiers sont envoyés tels quels.',
  'The short version': 'En bref',
  'Their name, picture or bio, or something illegal':
    'Son nom, sa photo ou sa bio, ou quelque chose d’illégal',
  'There is one exception. If a member uses the website, the seed holds that member’s copy, and the operator would technically be able to read it. [We don’t: to be confirmed.]':
    'Il y a une exception. Si un membre utilise le site web, le nœud de départ détient la copie de ce membre, et l’exploitant pourrait techniquement la lire. [Nous ne le faisons pas : à confirmer.]',
  'This account was deleted. Its votes, and projects others are in, stay.':
    'Ce compte a été supprimé. Ses votes, et les projets où il y a d’autres personnes, restent.',
  'What a notification says is sealed so that only your device can open it, and the seed if you use the website. Those in between see that something was sent to your device, and by which account.':
    'Le contenu d’une notification est scellé pour que seul votre appareil puisse l’ouvrir, ainsi que le nœud de départ si vous utilisez le site web. Les intermédiaires voient que quelque chose a été envoyé à votre appareil, et par quel compte.',
  'What is it about?': 'De quoi s’agit-il ?',
  'What is private': 'Ce qui est privé',
  'What is public': 'Ce qui est public',
  'What other computers can see': 'Ce que les autres ordinateurs peuvent voir',
  'What the seed keeps': 'Ce que garde le nœud de départ',
  'What we do': 'Ce que nous faisons',
  'Who to contact': 'Qui contacter',
  'Write to {contact}. If someone is in danger now, call the police first.':
    'Écrivez à {contact}. Si quelqu’un est en danger maintenant, appelez d’abord la police.',
  'You blocked them. You can also report a message in the chat.':
    'Vous avez bloqué cette personne. Vous pouvez aussi signaler un message dans la conversation.',
  'You can see and change what you published in the app, and save a copy of your chats in Settings. For anything the seed holds, or to complain, write to {contact}. We answer within [30 days]. In Australia you can also turn to the Office of the Australian Information Commissioner (oaic.gov.au).':
    'Vous pouvez voir et modifier ce que vous avez publié dans l’application, et enregistrer une copie de vos conversations dans les Réglages. Pour tout ce que détient le nœud de départ, ou pour une réclamation, écrivez à {contact}. Nous répondons sous [30 jours]. En Australie, vous pouvez aussi vous adresser au Commissariat australien à l’information (Office of the Australian Information Commissioner, oaic.gov.au).',
  'You marked this account as a bot.': 'Vous avez marqué ce compte comme bot.',
  'Your account': 'Votre compte',
  'Your account is made from 24 words. There is no email address, phone number or password, and nobody can reset it for you.':
    'Votre compte est créé à partir de 24 mots. Il n’y a ni adresse e-mail, ni numéro de téléphone, ni mot de passe, et personne ne peut le réinitialiser pour vous.',
  'Your account, for good: nobody, you included, can sign in or post as you again.':
    'Votre compte, définitivement : personne, pas même vous, ne pourra se reconnecter ni publier en votre nom.',
  'Your default place stays on your device. A place you add to something public is public.':
    'Votre lieu par défaut reste sur votre appareil. Un lieu que vous ajoutez à quelque chose de public est public.',
  'Your internet address is kept in memory only, for at most a day, to limit sign-ups and searches. The hosting company may keep connection logs of its own. The servers are in {country}.':
    'Votre adresse internet est gardée uniquement en mémoire, pendant un jour au plus, pour limiter les inscriptions et les recherches. L’hébergeur peut tenir ses propres journaux de connexion. Les serveurs se trouvent dans ce pays : {country}.',
  'Your name, pictures, bio and area.': 'Votre nom, vos photos, votre bio et votre zone.',
  'Your public posts, threads and comments, from every page of the app.':
    'Vos publications, discussions et commentaires publics, sur toutes les pages de l’application.',
  'Your rights': 'Vos droits',
  '[We remove what we can from our own server and from view in the app, and report it to the authorities as the law requires.]':
    '[Nous retirons ce que nous pouvons de notre propre serveur et de l’affichage dans l’application, et nous le signalons aux autorités comme la loi l’exige.]',
  '{done} of {total}': '{done} sur {total}',
  '{n} couldn’t be taken down: the places they are in aren’t answering now. Once your account is closed, nobody can take them down.':
    '{n} n’ont pas pu être retirés : les endroits où ils se trouvent ne répondent pas en ce moment. Une fois votre compte fermé, personne ne pourra les retirer.',
  'Choose Child abuse as the reason. Moderators are then told straight away, except about private chats, which they can’t see.':
    'Choisissez Abus sur enfant comme motif. Les modérateurs sont alors prévenus tout de suite, sauf pour les conversations privées, qu’ils ne peuvent pas voir.',
};
