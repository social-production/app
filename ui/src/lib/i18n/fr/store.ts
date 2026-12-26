import type { Entry } from '../languages.ts';

/** Places looked up only when asked, and what deleting an account leaves (ADR 0185). */
export const store: Record<string, Entry> = {
  'About where you are, for the map’s “Use my location” button. Never used in the background.':
    'Votre position approximative, pour le bouton « Utiliser ma position » de la carte. Jamais utilisée en arrière-plan.',
  'Delete your account any time in Settings. Nobody can act as you after that; your public posts stay, under your old name.':
    'Supprimez votre compte quand vous voulez dans les Réglages. Ensuite, personne ne peut agir à votre place ; vos publications publiques restent, sous votre ancien nom.',
  'Device location': 'Position de l’appareil',
  'If you also used the website, the seed keeps your private chats and sign-in records from there for {n} days, then deletes them for good.':
    'Si vous avez aussi utilisé le site web, le nœud de départ garde pendant {n} jours vos conversations privées et données de connexion du site, puis les supprime définitivement.',
  'No places match.': 'Aucun lieu ne correspond.',
  'Old keys that can’t do anything any more: in the app until you uninstall it, and on the seed if you used the website.':
    'D’anciennes clés qui ne servent plus à rien : dans l’application jusqu’à sa désinstallation, et sur le nœud de départ si vous avez utilisé le site web.',
  'The 30 days are for people who used the website, where the seed holds a copy of their private chats. The phone and desktop apps remove theirs at once. Your other devices sign out when you next open them.':
    'Les 30 jours concernent les personnes qui ont utilisé le site web, où le nœud de départ garde une copie de leurs conversations privées. Les applications pour téléphone et ordinateur suppriment la leur tout de suite. Vos autres appareils se déconnectent à leur prochaine ouverture.',
  'The seed keeps the private chats and sign-in records it holds for you for {n} days, then deletes them for good.':
    'Le nœud de départ garde pendant {n} jours les conversations privées et les données de connexion qu’il conserve pour vous, puis les supprime définitivement.',
  'This device removes its copy of your account and your private chats.':
    'Cet appareil supprime sa copie de votre compte et de vos conversations privées.',
};
