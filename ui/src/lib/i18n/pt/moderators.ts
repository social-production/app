import type { Entry } from '../languages.ts';

/** Moderators removing child abuse material (ADR 0184). */
export const moderators: Record<string, Entry> = {
  '1 of {n}': '1 de {n}',
  'Activity [log]': 'Histórico',
  'Adverts, scams, or the same thing again and again.':
    'Anúncios, golpes ou a mesma coisa várias vezes.',
  'Child abuse': 'Abuso infantil',
  'Child abuse reported': 'Denúncia de abuso infantil',
  'Comment by {name}': 'Comentário de {name}',
  'Cover it again': 'Cobrir de novo',
  'Event by {name}': 'Evento de {name}',
  'Hidden: reported for child abuse': 'Oculto: denunciado por abuso infantil',
  'If a child is in danger now, call the police first.':
    'Se uma criança está em perigo agora, ligue primeiro para a polícia.',
  'It isn’t child abuse': 'Não é abuso infantil',
  'It’s gone for everyone. If it was a mistake, more than half of the moderators can put it back.':
    'Sumiu para todo mundo. Se foi um erro, mais da metade de quem modera pode restaurar.',
  'Keep it removed': 'Manter removido',
  'Members can see who removed it and when under Platform › Moderators › Activity.':
    'Os membros podem ver quem removeu e quando em Plataforma › Moderação › Histórico.',
  'Members voted {yes} yes, {no} no': 'Os membros votaram {yes} sim, {no} não',
  'Merge the changes members approved on platform software projects. Members’ votes decide everything else, with one exception.':
    'Integram as mudanças que os membros aprovaram nos projetos de software da plataforma. Os votos dos membros decidem todo o resto, com uma exceção.',
  'Message by {name}': 'Mensagem de {name}',
  'Moderators have been told': 'A moderação foi avisada',
  'Moderators put a comment back': 'A moderação restaurou um comentário',
  'Moderators put a message back': 'A moderação restaurou uma mensagem',
  'Moderators put a post back': 'A moderação restaurou uma publicação',
  'Moderators put a project back': 'A moderação restaurou um projeto',
  'Moderators put a request back': 'A moderação restaurou um pedido',
  'Moderators put a thread back': 'A moderação restaurou um tópico',
  'Moderators put an event back': 'A moderação restaurou um evento',
  'Moderators put it back: {yes} of {n} agreed it was a mistake.':
    'A moderação restaurou: {yes} de {n} concordaram que foi um erro.',
  'Nothing urgent': 'Nada urgente',
  'Nothing yet': 'Nada ainda',
  'Post by {name}': 'Publicação de {name}',
  'Project by {name}': 'Projeto de {name}',
  'Put it back': 'Restaurar',
  'Reason: child abuse': 'Motivo: abuso infantil',
  'Remove now': 'Remover agora',
  'Removed by a moderator': 'Removido pela moderação',
  'Removed for child abuse': 'Removido por abuso infantil',
  'Removed for everyone. It’s listed under Moderators › Activity.':
    'Removido para todo mundo. Está registrado em Moderação › Histórico.',
  'Reports of child abuse come here straight away for moderators.':
    'As denúncias de abuso infantil chegam aqui na hora para a moderação.',
  'Request by {name}': 'Pedido de {name}',
  'See the decision': 'Ver a decisão',
  'See the vote': 'Ver a votação',
  'See what moderators did': 'Ver o que a moderação fez',
  'See who and when': 'Ver quem e quando',
  'Sexual or abusive material involving a child. A moderator is told straight away.':
    'Material sexual ou abusivo envolvendo uma criança. A moderação é avisada na hora.',
  'Something needs a moderator now.': 'Algo precisa da moderação agora.',
  'The activity couldn’t load.': 'Não foi possível carregar o histórico.',
  'The one exception': 'A única exceção',
  'The words and pictures stay covered. You can decide from the report, or uncover them yourself.':
    'O texto e as imagens continuam cobertos. Você pode decidir pela denúncia ou descobri-los.',
  'There is nothing left to show.': 'Não sobrou nada para mostrar.',
  'Thread by {name}': 'Tópico de {name}',
  'Threats, harassment, or anything that puts someone in danger.':
    'Ameaças, assédio ou qualquer coisa que ponha alguém em perigo.',
  'Today, {time}': 'Hoje, {time}',
  'Uncover the message': 'Descobrir a mensagem',
  'Uncover the post': 'Descobrir a publicação',
  'Urgent report': 'Denúncia urgente',
  'What did you see? (optional)': 'O que você viu? (opcional)',
  'What moderators remove, put back and merge is listed here for everyone.':
    'O que a moderação remove, restaura e integra aparece aqui para todo mundo.',
  'What they said': 'O que disseram',
  'Your answer is recorded. The report ends once more than half of the moderators agree.':
    'Sua resposta foi registrada. A denúncia termina quando mais da metade de quem modera concordar.',
  'child abuse': 'abuso infantil',
  '{name} merged “{title}”': '{name} integrou “{title}”',
  '{name} removed a comment': '{name} removeu um comentário',
  '{name} removed a message': '{name} removeu uma mensagem',
  '{name} removed a post': '{name} removeu uma publicação',
  '{name} removed a project': '{name} removeu um projeto',
  '{name} removed a request': '{name} removeu um pedido',
  '{name} removed a thread': '{name} removeu um tópico',
  '{name} removed an event': '{name} removeu um evento',
  '{yes} of {n} agreed it was a mistake': '{yes} de {n} concordaram que foi um erro',
  '{yes} of {n} moderators want it back · {needed} needed':
    '{yes} de {n} moderadores querem restaurar · são necessários {needed}',
  "Members' votes decide this report.": 'Os votos dos membros decidem esta denúncia.',
  "Moderators can't act in private spaces.": 'A moderação não pode agir em espaços privados.',
  'Only founders and moderators people have voted for can remove this.':
    'Só quem fundou a rede e quem modera com votos das pessoas pode remover isto.',
  'Only founders and moderators people have voted for decide this.':
    'Só quem fundou a rede e quem modera com votos das pessoas decide isto.',
  "That isn't removed.": 'Isso não está removido.',
  "That removal isn't here yet. Try again in a moment.":
    'Essa remoção ainda não chegou aqui. Tente de novo em instantes.',
  "This isn't here yet. Try again in a moment.":
    'Isto ainda não chegou aqui. Tente de novo em instantes.',
  'This report is too long to send.': 'Esta denúncia é longa demais para enviar.',
  'Reported by {n} people': {
    one: 'Denunciado por {n} pessoa',
    other: 'Denunciado por {n} pessoas',
  },
  'Moderators already answered this report.': 'A moderação já respondeu a esta denúncia.',
  'You removed this before and it was put back, so another moderator decides now.':
    'Você já removeu isto e foi restaurado, então agora outra pessoa da moderação decide.',
  'Sexual or abusive material involving a child. Moderators can’t see private chats: enough reports hide it here, and the people here decide.':
    'Material sexual ou de abuso envolvendo uma criança. A moderação não vê conversas privadas: aqui, denúncias suficientes o ocultam, e as pessoas daqui decidem.',
  'Once enough people here report it, it’s hidden. The people here decide whether it goes.':
    'Quando pessoas suficientes daqui denunciarem, fica oculto. As pessoas daqui decidem se será removido.',
  'One of them can remove it at once. Until then, enough reports hide it.':
    'Qualquer uma delas pode remover na hora. Até lá, denúncias suficientes o ocultam.',
  'Founders, and moderators with enough votes (at least three), can remove reported child abuse material alone, at once. Anyone can read what they removed under Activity, and more than half of them can put it back.':
    'Quem fundou a rede, e quem modera com votos suficientes (pelo menos três), pode remover por conta própria, na hora, material de abuso infantil denunciado. Qualquer pessoa pode ler no Histórico o que foi removido, e mais da metade pode restaurar.',
  'Enough people reported it, so its words and pictures are hidden. You can vote on the report without seeing them.':
    'Pessoas suficientes denunciaram, então o texto e as imagens estão ocultos. Você pode votar na denúncia sem ver nada disso.',
  'Hidden once {n} people say yes': 'Fica oculto quando {n} pessoas disserem sim',
  'Voted out': 'Perder o lugar por votação',
  'Once as many people have voted as a seat needs, and at least three, less than 66% yes ends it at once. This goes for founders too.':
    'Quando tantas pessoas votarem quantas um lugar exige, e pelo menos três, menos de 66% de sim o encerra na hora. Vale também para quem fundou a rede.',
};
