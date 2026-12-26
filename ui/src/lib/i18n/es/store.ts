import type { Entry } from '../languages.ts';

/** Places looked up only when asked, and what deleting an account leaves (ADR 0185). */
export const store: Record<string, Entry> = {
  'About where you are, for the map’s “Use my location” button. Never used in the background.':
    'Tu ubicación aproximada, para el botón «Usar mi ubicación» del mapa. Nunca se usa en segundo plano.',
  'Delete your account any time in Settings. Nobody can act as you after that; your public posts stay, under your old name.':
    'Elimina tu cuenta cuando quieras en Ajustes. Después nadie puede actuar en tu nombre; tus publicaciones públicas se quedan, con tu nombre anterior.',
  'Device location': 'Ubicación del dispositivo',
  'If you also used the website, the seed keeps your private chats and sign-in records from there for {n} days, then deletes them for good.':
    'Si también usaste el sitio web, el nodo semilla conserva {n} días tus chats privados y registros de acceso de allí, y después los borra para siempre.',
  'No places match.': 'No hay lugares que coincidan.',
  'Old keys that can’t do anything any more: in the app until you uninstall it, and on the seed if you used the website.':
    'Claves antiguas que ya no sirven para nada: en la app hasta que la desinstales, y en el nodo semilla si usaste el sitio web.',
  'The 30 days are for people who used the website, where the seed holds a copy of their private chats. The phone and desktop apps remove theirs at once. Your other devices sign out when you next open them.':
    'Los 30 días son para quienes usaron el sitio web, donde el nodo semilla guarda una copia de sus chats privados. Las apps de móvil y ordenador borran la suya al momento. Tus otros dispositivos cierran sesión la próxima vez que los abras.',
  'The seed keeps the private chats and sign-in records it holds for you for {n} days, then deletes them for good.':
    'El nodo semilla conserva {n} días los chats privados y los registros de acceso que guarda por ti, y después los borra para siempre.',
  'This device removes its copy of your account and your private chats.':
    'Este dispositivo borra su copia de tu cuenta y de tus chats privados.',
};
