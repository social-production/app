import type { Entry } from '../languages.ts';

/** Deleting a private chat for yourself (ADR 0197). */
export const deleteChat: Record<string, Entry> = {
  'Chat deleted': 'Conversa apagada',
  'A request in this chat still waits for an answer. Settle or cancel it first.':
    'Um pedido nesta conversa ainda espera resposta. Resolva ou cancele primeiro.',
  'Also delete its messages': 'Apagar também as mensagens',
  'Checking…': 'Verificando…',
  'Could not delete the chat.': 'Não foi possível apagar a conversa.',
  'Delete anyway': 'Apagar mesmo assim',
  'Delete this chat?': 'Apagar esta conversa?',
  'From all your devices': 'De todos os seus aparelhos',
  'From all your devices. You can’t come back to this group afterwards.':
    'De todos os seus aparelhos. Depois você não poderá voltar a este grupo.',
  'Its messages and photos go from all your devices, and you can’t bring them back. A device that is off deletes them when you next open the app there.':
    'As mensagens e fotos saem de todos os seus aparelhos e não podem ser recuperadas. Um aparelho desligado apaga tudo na próxima vez que você abrir o app nele.',
  'The rest goes from all your devices, and you can’t bring it back.':
    'O resto sai de todos os seus aparelhos e não pode ser recuperado.',
  'Until someone writes': 'Até alguém escrever',
  'You deleted the earlier messages. {name} still has them.':
    'Você apagou as mensagens anteriores. {name} ainda tem.',
  'You deleted this chat.': 'Você apagou esta conversa.',
  "You'll stop getting its messages. Everyone else keeps theirs.":
    'Você deixa de receber as mensagens. Os outros continuam com as deles.',
  "You'll stop getting its messages. You started it, so the longest-standing member takes over managing it.":
    'Você deixa de receber as mensagens. Você criou o grupo, então o membro mais antigo passa a administrá-lo.',
  '{name} deleted the messages above. You still have them.':
    '{name} apagou as mensagens acima. Você ainda tem.',
  '{name} keeps their copy. Files you saved stay too.':
    '{name} continua com a própria cópia. Os arquivos que você salvou também ficam.',
  '{n} messages may not have reached {name} yet. If you delete now, they may never arrive.': {
    one: '{n} mensagem talvez ainda não tenha chegado a {name}. Se apagar agora, pode nunca chegar.',
    other:
      '{n} mensagens talvez ainda não tenham chegado a {name}. Se apagar agora, podem nunca chegar.',
  },
};
