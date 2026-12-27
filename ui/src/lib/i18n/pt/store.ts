import type { Entry } from '../languages.ts';

/** Places looked up only when asked, and what deleting an account leaves (ADR 0185). */
export const store: Record<string, Entry> = {
  'About where you are, for the map’s “Use my location” button. Never used in the background.':
    'Sua localização aproximada, para o botão “Usar minha localização” do mapa. Nunca é usada em segundo plano.',
  'Delete your account any time in Settings. Nobody can act as you after that; your public posts stay, under your old name.':
    'Exclua sua conta quando quiser nas Configurações. Depois disso ninguém pode agir em seu nome; suas publicações públicas ficam, com seu nome antigo.',
  'Device location': 'Localização do dispositivo',
  'If you also used the website, the seed keeps your private chats and sign-in records from there for {n} days, then deletes them for good.':
    'Se você também usou o site, o nó semente mantém por {n} dias seus chats privados e registros de acesso de lá e depois os apaga para sempre.',
  'No places match.': 'Nenhum lugar corresponde.',
  'Old keys that can’t do anything any more: in the app until you uninstall it, and on the seed if you used the website.':
    'Chaves antigas que não servem mais para nada: no aplicativo até você desinstalá-lo, e no nó semente se você usou o site.',
  'The 30 days are for people who used the website, where the seed holds a copy of their private chats. The phone and desktop apps remove theirs at once. Your other devices sign out when you next open them.':
    'Os 30 dias valem para quem usou o site, onde o nó semente guarda uma cópia dos chats privados. Os aplicativos de celular e computador apagam a deles na hora. Seus outros dispositivos saem da conta quando você os abrir de novo.',
  'The seed keeps the private chats and sign-in records it holds for you for {n} days, then deletes them for good.':
    'O nó semente mantém por {n} dias os chats privados e registros de acesso que guarda para você e depois os apaga para sempre.',
  'This device removes its copy of your account and your private chats.':
    'Este dispositivo apaga a cópia que tem da sua conta e dos seus chats privados.',
};
