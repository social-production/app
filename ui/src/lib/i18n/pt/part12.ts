import type { Entry } from '../languages.ts';

export const part12: Record<string, Entry> = {
  'Help and service activity here is voluntary mutual aid. No payment is expected, accepted, or offered for the work.':
    'A ajuda e os serviços aqui são ajuda mútua voluntária. Nenhum pagamento é esperado, aceito nem oferecido pelo trabalho.',
  'Plans must describe work for direct use only. Do not plan to sell outputs, charge for access, or run paid facilitation.':
    'Os planos devem descrever trabalho só para uso direto. Não planeje vender o que for produzido, cobrar pelo acesso nem realizar facilitação paga.',
  'AGPL v3 by default — keep the commons open':
    'AGPL v3 por padrão: mantenha os bens comuns abertos',
  'Software plans on Social Production use the GNU Affero General Public License v3. That keeps source open, requires improvements to flow back when the software is offered as a service, and blocks private capture of collectively produced code.':
    'Os planos de software no Social Production usam a GNU Affero General Public License v3. Ela mantém o código aberto, exige que as melhorias voltem quando o software é oferecido como serviço e impede a apropriação privada de código produzido coletivamente.',
  'Derivative work stays open source instead of becoming proprietary.':
    'Trabalhos derivados continuam em código aberto em vez de se tornarem proprietários.',
  'Network/service use still requires publishing modifications (closes the GPL service loophole).':
    'O uso em rede ou como serviço também exige publicar as modificações (fecha a brecha de serviços da GPL).',
  'The output stays in the commons for direct use — not private commercial enclosure.':
    'O resultado fica nos bens comuns para uso direto, sem cercamento comercial privado.',
  'Hide profile activity from non-followers': 'Ocultar a atividade do perfil de quem não me segue',
  'Only followers see your projects, threads, events and posts on your profile.':
    'Só quem segue você vê seus projetos, tópicos, eventos e publicações no seu perfil.',
  'Hide personal posts from non-followers': 'Ocultar publicações pessoais de quem não me segue',
  'People who don’t follow you don’t see your posts.':
    'Quem não segue você não vê suas publicações.',
  'Hide my public activity from others’ personal feeds':
    'Ocultar minha atividade pública dos feeds pessoais de outras pessoas',
  'Your projects, threads and events stay out of your followers’ Home feeds.':
    'Seus projetos, tópicos e eventos ficam fora do Início de quem segue você.',
  'Build or produce something new — e.g. construction, materials, tools, or software from scratch.':
    'Construir ou produzir algo novo: por exemplo, obras, materiais, ferramentas ou software do zero.',
  'Maintain, update, or operate something already in use — e.g. keep software running, dinner service, shared care.':
    'Manter, atualizar ou operar algo já em uso: por exemplo, manter um software funcionando, servir jantares, cuidados compartilhados.',
  'Personal service': 'Serviço pessoal',
  'One person offering time or skill through calendar slots and/or written requests.':
    'Uma pessoa que oferece tempo ou habilidade por horários no calendário e/ou pedidos por escrito.',
  'Calendar booking': 'Reserva pelo calendário',
  'Show availability on the calendar and let people request a slot.':
    'Mostre sua disponibilidade no calendário e deixe as pessoas pedirem um horário.',
  'Direct requests': 'Pedidos diretos',
  'Let people send written requests without calendar booking.':
    'Deixe as pessoas enviarem pedidos por escrito sem reservar no calendário.',
  'Calendar + direct': 'Calendário + direto',
  'Keep slot booking and allow standalone written requests.':
    'Mantenha a reserva de horários e permita também pedidos avulsos por escrito.',
  'Action · merge needed': 'Ação · falta o merge',
  'Vote · pull request': 'Voto · pull request',
  'Vote · merge capability': 'Voto · permissão de merge',
  'Vote · repository': 'Voto · repositório',
  'phase change': 'mudança de fase',
  plan: 'plano',
  update: 'atualização',
  edit: 'edição',
  link: 'link',
  'ending a link': 'encerramento de link',
  'pull request': 'pull request',
  'pull request merge': 'merge de pull request',
  'merge capability': 'permissão de merge',
  'repository replacement': 'troca de repositório',
  'Service request': 'Pedido de serviço',
  'Meetup activity': 'Atividade de encontro',
  'Event activity': 'Atividade de evento',
  'Project activity': 'Atividade de projeto',
  'serious harm': 'dano grave',
  spam: 'spam',
  'This project was removed after a {reason} report.':
    'Este projeto foi removido após uma denúncia de {reason}.',
  'Request {status}': 'Pedido {status}',
  'Request not met': 'Pedido não atendido',
  'Unknown requester': 'Pessoa desconhecida',
  '{label} is required': 'Campo obrigatório: {label}',
  '{label} cannot contain spaces': '{label}: não pode conter espaços',
  '{label} must be 3–32 characters': '{label}: deve ter de 3 a 32 caracteres',
  'Use 3–32 characters: letters, numbers, hyphens, or underscores. No spaces, and no leading, trailing, or repeated separators.':
    'Use de 3 a 32 caracteres: letras, números, hífens ou sublinhados. Sem espaços e sem separadores no início, no fim ou repetidos.',
  'That channel name is reserved': 'Esse nome de canal é reservado',
  '{n} channels': { one: '{n} canal', other: '{n} canais' },
  '{n} communities': { one: '{n} comunidade', other: '{n} comunidades' },
  'The channel for the whole network. Follow it to see platform-wide projects, events, and governance.':
    'O canal de toda a rede. Siga-o para ver projetos, eventos e decisões de toda a plataforma.',
  Profile: 'Perfil',
  platform: 'plataforma',
  community: 'comunidade',
  event: 'evento',
  'Not taking requests.': 'Não aceita pedidos.',
  'Calendar requests require a start and finish time':
    'Pedidos pelo calendário precisam de horário de início e de término',
  'This service only accepts direct unscheduled requests':
    'Este serviço só aceita pedidos diretos, sem horário',
  'That time is outside the listed availability slots. Off-schedule requests are turned off.':
    'Esse horário está fora dos horários disponíveis. Pedidos fora da agenda estão desativados.',
  Disabled: 'Desativados',
  'Calendar and direct': 'Calendário e diretos',
  'Direct only': 'Só diretos',
  'Calendar only': 'Só calendário',
  'Slot-bound only': 'Só nos horários listados',
  'Off-schedule allowed': 'Fora da agenda permitido',
  Email: 'E-mail',
  'A project was shared with you.': 'Compartilharam um projeto com você.',
  'An event was shared with you.': 'Compartilharam um evento com você.',
  'A request was shared with you.': 'Compartilharam um pedido com você.',
  'A thread was shared with you.': 'Compartilharam um tópico com você.',
  'A post was shared with you.': 'Compartilharam uma publicação com você.',
  '{title} was shared with you.': 'Compartilharam {title} com você.',
  'A private event': 'Um evento privado',
  'Stage 2 of 3: merge needed': 'Etapa 2 de 3: falta o merge',
  'Stage 3 of 3: merge confirmation needed': 'Etapa 3 de 3: falta confirmar o merge',
  'Stage 1 of 3: pull request vote needed': 'Etapa 1 de 3: falta votar o pull request',
  'Awaiting a merge-capable member to record the merge ID and merge link.':
    'Esperando um membro com permissão de merge registrar o ID e o link do merge.',
  'Awaiting confirmation that the recorded merge matches this pull request.':
    'Esperando a confirmação de que o merge registrado corresponde a este pull request.',
  'Awaiting approval before anyone can record a merge.':
    'Esperando aprovação antes que alguém possa registrar um merge.',
  '{percent}% yes · {n}/{total} voted · {needed}% needed':
    '{percent}% sim · {n}/{total} votaram · precisa de {needed}%',
  'Pull request approved': 'Pull request aprovado',
  'Voting passed and your pull request is approved for merge.':
    'A votação foi aprovada e seu pull request está liberado para merge.',
  Revoke: 'Retirar',
  Grant: 'Conceder',
  'Pull request vote': 'Votação do pull request',
  'Merge confirmation': 'Confirmação do merge',
  'Merge needed': 'Falta o merge',
  'Record merge': 'Registrar merge',
  'Merge capability': 'Permissão de merge',
  member: 'membro',
  'Repository replacement': 'Troca de repositório',
  'Revoke merge capability': 'Retirar permissão de merge',
  'Grant merge capability': 'Conceder permissão de merge',
  'Stop {name} merging?': 'Impedir {name} de fazer merge?',
  'Let {name} merge?': 'Permitir que {name} faça merge?',
  'Pull request': 'Pull request',
  'Pull request approval': 'Aprovação do pull request',
  unknown: 'desconhecido',
  'Merge capability change': 'Mudança na permissão de merge',
  'from {name}': 'de {name}',
  'to {name}': 'para {name}',
  '{n} waiting': '{n} à espera',
  '{n}m': '{n} min',
  '{n}h': '{n} h',
  '{n}d': '{n} d',
  'created {when}': 'criado {when}',
  'updated {when}': 'atualizado {when}',
  'Importance {n} of 10': 'Importância {n} de 10',
  Member: 'Membro',
  Convert: 'Converter',
  'Phase change': 'Mudança de fase',
  'New details': 'Novos detalhes',
  'New title': 'Novo título',
  'New description': 'Nova descrição',
  'New location': 'Novo local',
  'New update': 'Nova atualização',
  'Remove member': 'Remover membro',
  'Request settings': 'Configuração de pedidos',
  'Move to {phase}': 'Mudar para {phase}',
  'About Social Production': 'Sobre o Social Production',
  'Organising useful work together, for use rather than sale.':
    'Organizar juntos o trabalho útil, para o uso e não para a venda.',
  '{title} in short': '{title} em resumo',
  'Further reading': 'Para ler mais',
  'Get involved!': 'Participe!',
  'Get the app': 'Instale o app',
  "You're using the installed app.": 'Você está usando o app instalado.',
};
