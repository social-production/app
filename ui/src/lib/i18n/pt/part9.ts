import type { Entry } from '../languages.ts';

export const part9: Record<string, Entry> = {
  'Seated straight away': 'Assumiu a vaga na hora',
  'Seated at the next count': 'Assume a vaga na próxima contagem',
  '{yes} of {n} yes': '{yes} de {n} sim',
  'needs {n} more votes': { one: 'falta {n} voto', other: 'faltam {n} votos' },
  'Members asked for a bot review of your account':
    'Membros pediram uma análise de bot da sua conta',
  'People are voting on whether this account belongs to a real person. You can keep posting while the review is open.':
    'As pessoas estão votando se esta conta pertence a uma pessoa real. Você pode continuar publicando enquanto a análise estiver aberta.',
  'A review found this account is a bot': 'Uma análise concluiu que esta conta é um bot',
  'The account is now read-only. You can ask for one re-review from {from}.':
    'A conta agora é somente leitura. Você pode pedir uma única nova análise a partir de {from}.',
  'The bot review cleared your account': 'A análise de bot liberou sua conta',
  'Members agreed this account belongs to a real person.':
    'Os membros concordaram que esta conta pertence a uma pessoa real.',
  'Is {name} a real person?': '{name} é uma pessoa real?',
  '{name} is in a bot review, and you share a space with them. If you know them, vote Real person or Bot on their profile.':
    '{name} está em uma análise de bot, e vocês têm um espaço em comum. Se você conhece a pessoa, vote em Pessoa real ou Bot no perfil dela.',
  'A bot review of {name} is open': 'Há uma análise de bot aberta sobre {name}',
  'Three full members marked {name}, so anyone can now vote Real person or Bot on their profile for up to 7 days.':
    'Três membros plenos marcaram {name}, então agora qualquer pessoa pode votar em Pessoa real ou Bot no perfil, por até 7 dias.',
  'The review found {name} is a bot': 'A análise concluiu que {name} é um bot',
  '{name} is now read-only, and their votes no longer count.':
    '{name} agora só pode ler, e seus votos não contam mais.',
  'The review cleared {name}': 'A análise liberou {name}',
  'Members agreed {name} is a real person. Bot marks on them were cleared.':
    'Os membros concordaram que {name} é uma pessoa real. As marcas de bot foram removidas.',
  'Connecting…': 'Conectando…',
  'Ringing…': 'Chamando…',
  'Incoming voice call': 'Chamada de voz recebida',
  'Not available right now': 'Não disponível agora',
  'On another call': 'Em outra chamada',
  'Call ended': 'Chamada encerrada',
  'This update was posted.': 'Esta atualização foi publicada.',
  'This member was removed.': 'Este membro foi removido.',
  'The request settings changed.': 'A configuração de pedidos mudou.',
  'This change was applied.': 'Esta mudança foi aplicada.',
  'This moved from {from} to {to}.': 'Isto passou de {from} para {to}.',
  'This moved back from {from} to {to}.': 'Isto voltou de {from} para {to}.',
  'This closed and its work continued as a new proposal.':
    'Isto foi encerrado e o trabalho continuou como uma nova proposta.',
  'The proposed changes were made.': 'As mudanças propostas foram feitas.',
  "This stayed in {from}; the move to {to} didn't pass.":
    'Isto ficou em {from}; a mudança para {to} não passou.',
  "This stayed in {from}; going back didn't pass.": 'Isto ficou em {from}; a volta não passou.',
  "This didn't pass, so nothing changed.": 'Não passou, então nada mudou.',
  "Nothing changed: only votes from Full members count, and there weren't enough of them.":
    'Nada mudou: só contam os votos de membros plenos, e não houve votos suficientes deles.',
  'Current location': 'Localização atual',
  "Your browser is blocking location for this site. Allow it in the browser's site settings, or search for a place.":
    'Seu navegador está bloqueando a localização para este site. Permita nas configurações de site do navegador ou busque um lugar.',
  'Finding your location took too long. Try again, or search for a place.':
    'Demorou demais para encontrar sua localização. Tente de novo ou busque um lugar.',
  "This browser can't share your location. Search for a place instead.":
    'Este navegador não consegue compartilhar sua localização. Busque um lugar.',
  'Location is turned off on this device. Turn it on in settings, or search for a place.':
    'A localização está desligada neste dispositivo. Ative-a nas configurações ou busque um lugar.',
  "We couldn't find your location. Search for a place instead.":
    'Não conseguimos encontrar sua localização. Busque um lugar.',
  'Your map app': 'Seu app de mapas',
  'First come, first served': 'Por ordem de chegada',
  'Each hand-out serves an item’s list in the order people joined it.':
    'Cada distribuição atende a lista de um item na ordem em que as pessoas entraram.',
  Lottery: 'Sorteio',
  'When a hand-out starts, a draw anyone can check picks who gets what’s in stock. Later arrivals get any left over.':
    'Quando uma distribuição começa, um sorteio que qualquer pessoa pode conferir define quem recebe o que há em estoque. Quem chega depois recebe o que sobrar.',
  'Equal shares': 'Partes iguais',
  'Everyone on an item’s list when a hand-out starts splits it. Later arrivals get any left over.':
    'Todos que estiverem na lista de um item quando a distribuição começar dividem o que há. Quem chega depois recebe o que sobrar.',
  'Open commons': 'Bens comuns abertos',
  'No list: take what you need, on trust. A pantry, a library, a seed bank.':
    'Sem lista: pegue o que precisar, na confiança. Uma despensa, uma biblioteca, um banco de sementes.',
  'Deliver to other projects': 'Entregar a outros projetos',
  'Each batch names a project it goes to, such as a warehouse, which shares it by its own methods.':
    'Cada lote indica o projeto de destino, como um depósito, que o compartilha do seu próprio jeito.',
  'How can it be shared?': 'Como pode ser compartilhado?',
  'Tick all that apply. No amounts here: during Activity, whoever makes something adds it from the + menu, picks one of these, and members confirm it.':
    'Marque todas as que servirem. Aqui não entram quantidades: durante a Atividade, quem faz algo adiciona pelo menu +, escolhe uma destas formas e os membros confirmam.',
  'No methods': 'Nenhuma forma',
  'about {n}': 'cerca de {n}',
  Basics: 'Básico',
  'What is happening?': 'O que vai acontecer?',
  'Who is it for?': 'Para quem é?',
  Tags: 'Tags',
  'Where should people find it?': 'Onde as pessoas devem encontrar?',
  'Where does it happen?': 'Onde acontece?',
  Overview: 'Resumo',
  'Check and publish': 'Conferir e publicar',
  'Who can find it?': 'Quem pode encontrar?',
  'Who is invited?': 'Quem recebe convite?',
  'Who runs it?': 'Quem conduz?',
  'When is it, and what happens?': 'Quando é e o que acontece?',
  'Add a plan title.': 'Adicione um título ao plano.',
  'Add a plan description.': 'Adicione uma descrição ao plano.',
  'Add a location for the event plan.': 'Adicione um local ao plano do evento.',
  'Choose the event date.': 'Escolha a data do evento.',
  'Choose both the start date and end date.': 'Escolha a data de início e a de término.',
  'Choose a start time.': 'Escolha uma hora de início.',
  'Choose a finish time.': 'Escolha uma hora de término.',
  'Event plans cannot start in the past.': 'Planos de evento não podem começar no passado.',
  'Finish must be after the event start.': 'O término precisa ser depois do início do evento.',
  'Finish every stage you start.': 'Termine de preencher cada etapa que você começar.',
  'Add at least one stage with both a title and details.':
    'Adicione pelo menos uma etapa com título e detalhes.',
  'Choose a date.': 'Escolha uma data.',
  'Choose a start and end date.': 'Escolha uma data de início e uma de término.',
  'Choose a start and finish time.': 'Escolha uma hora de início e uma de término.',
  'The finish must be after the start.': 'O término precisa ser depois do início.',
  Projects: 'Projetos',
  Events: 'Eventos',
  Meetups: 'Encontros',
  Threads: 'Tópicos',
  Posts: 'Publicações',
  Trending: 'Em alta',
  'Most recent': 'Mais recentes',
  'All time': 'Todo o período',
  'Spotted a bug or have an idea? Add it here for everyone to vote on.':
    'Encontrou um erro ou tem uma ideia? Adicione aqui para todos votarem.',
  'No bugs reported yet': 'Nenhum erro relatado ainda',
  'No suggestions yet': 'Nenhuma sugestão ainda',
  'No feedback yet': 'Nenhum feedback ainda',
  'If this passes, this update is posted.': 'Se for aprovado, esta atualização é publicada.',
  'If this passes, this member is removed.': 'Se for aprovado, este membro é removido.',
  'If this passes, the request settings change.':
    'Se for aprovado, a configuração de pedidos muda.',
  'If this passes, this change is applied.': 'Se for aprovado, esta mudança é aplicada.',
  'If this passes, this moves from {from} to {to}.':
    'Se for aprovado, isto passa de {from} para {to}.',
  'If this passes, this closes and its work continues as a new proposal.':
    'Se for aprovado, isto é encerrado e o trabalho continua como uma nova proposta.',
  'If this passes, the pinned items change.': 'Se for aprovado, os itens fixados mudam.',
  title: 'título',
  description: 'descrição',
  location: 'local',
  details: 'detalhes',
  'If this passes, the {list} changes. Everything else stays as it is.':
    'Se for aprovado, muda: {list}. Todo o resto fica como está.',
  'If this passes, the {list} change. Everything else stays as it is.':
    'Se for aprovado, mudam: {list}. Todo o resto fica como está.',
  'Request approved by both': 'Pedido aprovado pelos dois',
  'Both sides vote on the request': 'Os dois lados votam no pedido',
  Sent: 'Enviado',
  'A member of the group that keeps it signs, with a photo':
    'Um membro do grupo que o guarda assina, com uma foto',
  Received: 'Recebido',
  'A member of the borrowing side signs, with a photo':
    'Um membro do lado que pega emprestado assina, com uma foto',
  'Back with its group': 'De volta com seu grupo',
  'Only the group that keeps it signs a return': 'Só o grupo que o guarda assina uma devolução',
  "Use 2–32 characters: letters in any alphabet, numbers, single spaces, and - _ ' . between words. Start and end with a letter or number.":
    "Use de 2 a 32 caracteres: letras de qualquer alfabeto, números, espaços simples e - _ ' . entre palavras. Comece e termine com letra ou número.",
  'Username is required': 'O nome de usuário é obrigatório',
  'Username must be {min}–{max} characters':
    'O nome de usuário deve ter de {min} a {max} caracteres',
  'Your request': 'Seu pedido',
  'Time TBD': 'Horário a definir',
  'Update decision': 'Decisão sobre atualização',
  'Edit decision': 'Decisão sobre edição',
  'Return to {phase}': 'Voltar para {phase}',
  'Convert to a new proposal': 'Converter em nova proposta',
  'Close project': 'Encerrar projeto',
  '{percent}% approval needed': 'Precisa de {percent}% de aprovação',
  'Enough yes votes so far': 'Votos sim suficientes até agora',
  'Needs {n} more yes': 'Faltam {n} votos sim',
};
