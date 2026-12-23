import type { Entry } from '../languages.ts';

/** Reading a chat back to its start, and saved copies of it (ADR 0169, 0171). */
export const chats: Record<string, Entry> = {
  'Older messages': 'Mensagens anteriores',
  'Loading older messages…': 'Carregando mensagens anteriores…',
  "Older messages didn't load.": 'As mensagens anteriores não foram carregadas.',
  'This is the start of the chat.': 'Este é o começo da conversa.',
  '{n} older messages are on devices that are offline now.': {
    one: '{n} mensagem anterior está em um aparelho que está off-line agora.',
    other: '{n} mensagens anteriores estão em aparelhos que estão off-line agora.',
  },
  '{n} messages aren’t in it, because nobody who has them is online. Try again later.': {
    one: 'Falta {n} mensagem, porque ninguém que a tem está on-line. Tente de novo mais tarde.',
    other:
      'Faltam {n} mensagens, porque ninguém que as tem está on-line. Tente de novo mais tarde.',
  },
  'New posts': 'Novas publicações',
  'A new version is ready': 'Há uma versão nova',
  'Your phone downloads it and asks you to confirm.':
    'Seu celular baixa e pede para você confirmar a instalação.',
  'The app restarts to finish.': 'O app reinicia ao terminar.',
  'Update [app]': 'Atualizar',
  'Not now': 'Agora não',
};
