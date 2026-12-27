import type { Entry } from '../languages.ts';

/** Help the network while charging (ADR 0183). */
export const charging: Record<string, Entry> = {
  'What this phone keeps': 'Lo que guarda este teléfono',
  'Your posts, projects and private chats, and what you opened.':
    'Tus publicaciones, proyectos y chats privados, y lo que abriste.',
  'Space used': 'Espacio usado',
  'Help the network while charging': 'Ayudar a la red mientras carga',
  'Keeps a copy of everyone’s public posts and projects, so they stay available when computers are off. Only while this phone charges on Wi‑Fi.':
    'Guarda una copia de las publicaciones y los proyectos públicos de todos, para que sigan disponibles cuando las computadoras estén apagadas. Solo mientras este teléfono carga con Wi‑Fi.',
  'Starts when you charge on Wi‑Fi': 'Empieza cuando cargues con Wi‑Fi',
  'Starts soon': 'Empieza pronto',
  'Helping now': 'Ayudando ahora',
  'For the network': 'Para la red',
  '{n} of {limit} GB': '{n} de {limit} GB',
  '{used} of {limit}': '{used} de {limit}',
  'Paused: the copy reached {limit}': 'En pausa: la copia llegó a {limit}',
  'Paused: this phone is low on space': 'En pausa: queda poco espacio en este teléfono',
  'Free up this space': 'Liberar este espacio',
  'Remove copy': 'Eliminar copia',
  'Removing the copy…': 'Eliminando la copia…',
  'suggested [size]': 'sugerido',
  '{free} is free on this phone. Helping also pauses when the phone runs low on space.':
    'Hay {free} libres en este teléfono. La ayuda también se pausa cuando queda poco espacio.',
  'Remove the copy too?': '¿Eliminar también la copia?',
  'Remove the copy?': '¿Eliminar la copia?',
  'It takes {size} on this phone. Your own things are always kept.':
    'Ocupa {size} en este teléfono. Tus propias cosas se guardan siempre.',
  'It takes {size} on this phone. Helping turns off as well, or the copy would come straight back. Your own things are always kept.':
    'Ocupa {size} en este teléfono. La ayuda también se desactiva; si no, la copia volvería enseguida. Tus propias cosas se guardan siempre.',
  'The app is still starting.': 'La app todavía se está iniciando.',
  'Keep it': 'Conservarla',
};
