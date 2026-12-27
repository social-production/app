import type { Entry } from '../languages.ts';

/** Help the network while charging (ADR 0183). */
export const charging: Record<string, Entry> = {
  'What this phone keeps': 'Ce que garde ce téléphone',
  'Your posts, projects and private chats, and what you opened.':
    'Vos publications, projets et conversations privées, et ce que vous avez ouvert.',
  'Space used': 'Espace utilisé',
  'Help the network while charging': 'Aider le réseau pendant la charge',
  'Keeps a copy of everyone’s public posts and projects, so they stay available when computers are off. Only while this phone charges on Wi‑Fi.':
    'Garde une copie des publications et projets publics de tout le monde, pour qu’ils restent disponibles quand les ordinateurs sont éteints. Seulement pendant que ce téléphone charge en Wi‑Fi.',
  'Starts when you charge on Wi‑Fi': 'Commence quand vous chargez en Wi‑Fi',
  'Starts soon': 'Commence bientôt',
  'Helping now': 'Aide en cours',
  'For the network': 'Pour le réseau',
  '{n} of {limit} GB': '{n} sur {limit} Go',
  '{used} of {limit}': '{used} sur {limit}',
  'Paused: the copy reached {limit}': 'En pause : la copie a atteint {limit}',
  'Paused: this phone is low on space': 'En pause : ce téléphone manque d’espace',
  'Free up this space': 'Libérer cet espace',
  'Remove copy': 'Supprimer la copie',
  'Removing the copy…': 'Suppression de la copie…',
  'suggested [size]': 'suggéré',
  '{free} is free on this phone. Helping also pauses when the phone runs low on space.':
    '{free} libres sur ce téléphone. L’aide se met aussi en pause quand le téléphone manque d’espace.',
  'Remove the copy too?': 'Supprimer aussi la copie ?',
  'Remove the copy?': 'Supprimer la copie ?',
  'It takes {size} on this phone. Your own things are always kept.':
    'Elle prend {size} sur ce téléphone. Vos propres choses sont toujours gardées.',
  'It takes {size} on this phone. Helping turns off as well, or the copy would come straight back. Your own things are always kept.':
    'Elle prend {size} sur ce téléphone. L’aide se désactive aussi, sinon la copie reviendrait aussitôt. Vos propres choses sont toujours gardées.',
  'The app is still starting.': 'L’application est encore en train de démarrer.',
  'Keep it': 'La garder',
};
