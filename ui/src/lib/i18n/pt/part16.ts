import type { Entry } from '../languages.ts';

export const part16: Record<string, Entry> = {
  'Chat menu': 'Menu do chat',
  'Could not update the chat': 'Não foi possível atualizar o chat',
  'Chat info': 'Dados do chat',
  'Delete chat': 'Apagar conversa',
  'Could not leave the group.': 'Não foi possível sair do grupo.',
  'Leave this group?': 'Sair deste grupo?',
  "You'll stop getting its messages. You started it, so the longest-standing member takes over managing it. Someone in the group can add you back.":
    'Você deixará de receber as mensagens dele. Como foi você quem o criou, o membro mais antigo assume a administração. Alguém do grupo pode adicionar você de volta.',
  "You'll stop getting its messages. Someone in the group can add you back.":
    'Você deixará de receber as mensagens dele. Alguém do grupo pode adicionar você de volta.',
  'Write a message...': 'Escreva uma mensagem...',
  'No messages yet.': 'Ainda sem mensagens.',
  'The message could not be sent.': 'Não foi possível enviar a mensagem.',
  'No messages here yet.': 'Ainda não há mensagens aqui.',
  'Not sent yet.': 'Ainda não enviada.',
  'Direct messages, group chats, and the same project or event chat rooms you already use elsewhere.':
    'Mensagens diretas, chats em grupo e as mesmas salas de chat de projetos ou eventos que você já usa em outros lugares.',
  'Messages tabs': 'Abas de mensagens',
  Personal: 'Pessoais',
  Public: 'Públicas',
  "Your chats didn't load": 'Não foi possível carregar seus chats',
  'No messages yet': 'Ainda sem mensagens',
  'Start a chat with someone you work with.': 'Comece um chat com alguém com quem você trabalha.',
  'New message': 'Nova mensagem',
  '{n} unread': '{n} não lidas',
  'Give the group a name.': 'Dê um nome ao grupo.',
  'The group could not be created.': 'Não foi possível criar o grupo.',
  'New group': 'Novo grupo',
  'Creating the group…': 'Criando o grupo…',
  'Create group': 'Criar grupo',
  '{n} selected': '{n} pessoas selecionadas',
  'Selected people': 'Pessoas selecionadas',
  'Who would you like to add?': 'Quem você quer adicionar?',
  'People could not be loaded.': 'Não foi possível carregar as pessoas.',
  'Nobody else is here yet.': 'Ainda não há mais ninguém aqui.',
  'No public chats yet': 'Ainda não há chats públicos',
  'Join a project, event or request and its chat shows here, next to everyone taking part.':
    'Participe de um projeto, evento ou pedido e o chat dele aparece aqui, com todas as pessoas que participam.',
  'Event chat ·': 'Chat do evento ·',
  'Meetup chat ·': 'Chat do encontro ·',
  'Request chat ·': 'Chat do pedido ·',
  'Proposal chat ·': 'Chat da proposta ·',
  'This project is still loading. Try again in a moment.':
    'Este projeto ainda está carregando. Tente de novo em instantes.',
  'Project chat ·': 'Chat do projeto ·',
  'Message members...': 'Mensagem para os membros...',
  'Message the project...': 'Mensagem para o projeto...',
  'No event chat yet.': 'Ainda não há chat do evento.',
  'No project chat yet.': 'Ainda não há chat do projeto.',
  'Direct message': 'Mensagem direta',
  'Group chat': 'Chat em grupo',
  'A slice': 'Uma parte',
  'Light: only your own data. This desktop asks other nodes for the rest.':
    'Leve: só seus próprios dados. Este computador pede o resto a outros nós.',
  'A slice: your own data and a share of every public space, sized automatically.':
    'Uma parte: seus próprios dados e uma parcela de cada espaço público, com tamanho automático.',
  'Everything: a whole copy of every public space and the feed index, so phones nearby can use this desktop.':
    'Tudo: uma cópia inteira de cada espaço público e do índice do feed, para que celulares por perto possam usar este computador.',
  'This desktop': 'Este computador',
  'Version {v}': 'Versão {v}',
  'up to date': 'atualizado',
  'Updating…': 'Atualizando…',
  'Update to {v} and restart': 'Atualizar para {v} e reiniciar',
  '{used} of {limit} limit': '{used} do limite de {limit}',
  'How much this desktop holds': 'Quanto este computador guarda',
  'Set when the app was started; it can’t be changed here.':
    'Definido quando o app foi iniciado; não pode ser mudado aqui.',
  'Use at most': 'Usar no máximo',
  'Your own data and spaces you joined are always kept, whatever the limit.':
    'Seus próprios dados e os espaços em que você entrou são sempre guardados, qualquer que seja o limite.',
  'This desktop holds more than your limit. While the network is small, every always-on node keeps a full copy; once there are about 30, each keeps a share inside its limit.':
    'Este computador guarda mais do que o seu limite. Enquanto a rede é pequena, cada nó sempre ligado mantém uma cópia completa; quando houver cerca de 30, cada um guardará uma parte dentro do seu limite.',
  'While the network is small, every always-on node keeps a full copy. Once there are about 30, each keeps a share inside its limit and they spread the rest between them.':
    'Enquanto a rede é pequena, cada nó sempre ligado mantém uma cópia completa. Quando houver cerca de 30, cada um guardará uma parte dentro do seu limite, e o resto será dividido entre eles.',
  'Restarting…': 'Reiniciando…',
  'Save and restart': 'Salvar e reiniciar',
  'Help the network': 'Ajudar a rede',
  'Not running': 'Não está funcionando',
  'Run a bootstrap server on this computer, so new people can find the network even if the built-in servers stop. Others must be able to reach it: forward the port on your router (or use a server with its own address), and keep the app open.':
    'Opere um servidor de entrada neste computador, para que pessoas novas encontrem a rede mesmo se os servidores incluídos pararem. Os outros precisam conseguir acessá-lo: redirecione a porta no seu roteador (ou use um servidor com endereço próprio) e mantenha o app aberto.',
  'Running and announced at {url}': 'Funcionando e anunciado em {url}',
  'Port on this computer': 'Porta neste computador',
  'Address other people use': 'Endereço que as outras pessoas usam',
  'Address other people use, e.g. http://203.0.113.5:8787':
    'Endereço que as outras pessoas usam, ex.: http://203.0.113.5:8787',
  'How the network is doing, and what this device holds.':
    'Como está a rede e o que este dispositivo guarda.',
  'Your account lives on a seed node.': 'Sua conta vive em um nó semente.',
  'Its keys and your chats are kept by the seed’s operator. Move to the app to keep them on your own phone or desktop, and to help hold the network.':
    'As chaves dela e seus chats são guardados por quem opera a semente. Mude para o app para mantê-los no seu próprio celular ou computador e ajudar a sustentar a rede.',
  'The network’s numbers aren’t available right now.':
    'Os números da rede não estão disponíveis agora.',
  'This app finds other people through a bootstrap server. It tries yours first, then the built-in list, and uses the first that answers.':
    'Este app encontra outras pessoas por um servidor de entrada. Ele tenta primeiro o seu, depois a lista incluída, e usa o primeiro que responder.',
  'Your server': 'Seu servidor',
  None: 'Nenhum',
  'A community copy of the bootstrap server. Saving restarts the app.':
    'Uma cópia do servidor de entrada mantida pela comunidade. Salvar reinicia o app.',
  'Server address': 'Endereço do servidor',
  'Use the built-in list': 'Usar a lista incluída',
  'Applied. The network is voting on this computer.':
    'Candidatura enviada. A rede está votando sobre este computador.',
  'The keys aren’t valid JSON.': 'As chaves não são um JSON válido.',
  'Saved. This computer relays from its next start.':
    'Salvo. Este computador fará a retransmissão a partir do próximo início.',
  'Push relay': 'Retransmissor push',
  'Has keys': 'Tem chaves',
  'Wake people’s phones when their app is closed. Apply first; if the network approves this computer, you’ll be given the relay keys to paste here. Keep it on and online.':
    'Acorde os celulares das pessoas quando o app delas estiver fechado. Primeiro, candidate-se; se a rede aprovar este computador, você receberá as chaves de retransmissão para colar aqui. Mantenha-o ligado e online.',
  'Relay name': 'Nome do retransmissor',
  'Where it runs': 'Onde fica',
  'Where it runs, e.g. Melbourne': 'Onde fica, ex.: Melbourne',
  'Relay keys': 'Chaves de retransmissão',
  'Relay keys (after approval)': 'Chaves de retransmissão (após a aprovação)',
  'Save keys': 'Salvar chaves',
  'Push relays': 'Retransmissores push',
  'Always-on computers that wake your phone when something arrives while the app is closed. They pass on sealed nudges they can’t read; the network votes on which to trust.':
    'Computadores sempre ligados que acordam seu celular quando algo chega com o app fechado. Eles repassam avisos selados que não conseguem ler; a rede vota em quais confiar.',
  'No relays yet.': 'Ainda não há retransmissores.',
  '{area} · the first relay': '{area} · o primeiro retransmissor',
  'Project activity and event invites from your network.':
    'Atividade dos projetos e convites para eventos da sua rede.',
  'Mark all read': 'Marcar tudo como lido',
  'No notifications yet': 'Ainda sem notificações',
  'Votes, replies, roles and invites from your projects show up here.':
    'Votos, respostas, funções e convites dos seus projetos aparecem aqui.',
  Block: 'Bloquear',
  'Block {name}?': 'Bloquear {name}?',
  'They won’t be told. You can unblock them any time in Settings.':
    'A pessoa não será avisada. Você pode desbloqueá-la quando quiser nas Configurações.',
  'You stop seeing their posts, comments and messages. Spaces they’re in still show; their part is folded away.':
    'Você deixa de ver as publicações, os comentários e as mensagens dessa pessoa. Os espaços em que ela está ainda aparecem; a parte dela fica recolhida.',
  'They can’t message you or add you to a chat. Your app turns their invitations away.':
    'Ela não pode enviar mensagens a você nem adicionar você a um chat. Seu app recusa os convites dela.',
  'No notifications from anything they do.': 'Nenhuma notificação de nada que ela faça.',
  'Votes don’t change: theirs still count, and so do yours.':
    'Os votos não mudam: os dela continuam contando, e os seus também.',
  'On an open network anyone can read what’s public, so they can still see your public posts and spaces. Blocking keeps them out of your feed and your messages.':
    'Em uma rede aberta, qualquer pessoa pode ler o que é público, então ela ainda pode ver suas publicações e seus espaços públicos. Bloquear a mantém fora do seu feed e das suas mensagens.',
  'Harassing people or posting spam? Mark them or report what they post as well.':
    'Está assediando pessoas ou publicando spam? Marque-a ou denuncie o que ela publica também.',
  'Re-review open': 'Nova análise aberta',
  'Bot review open': 'Análise de bot aberta',
  'People are voting on whether this account belongs to a real person. You can keep using the site meanwhile.':
    'As pessoas estão votando se esta conta pertence a uma pessoa real. Enquanto isso, você pode continuar usando o site.',
  'People are voting on whether this account belongs to a real person.':
    'As pessoas estão votando se esta conta pertence a uma pessoa real.',
  '{bot} bot · {real} real': '{bot} bot · {real} real',
  '{n} of {total} votes': '{n} de {total} votos',
  'needs {percent}% bot': 'precisa de {percent}% bot',
  'Closes {date}': 'Termina em {date}',
  'Real person': 'Pessoa real',
  Bot: 'Bot',
  'Tap the other to change your vote.': 'Toque no outro para mudar seu voto.',
  'Found to be a bot': 'Considerada um bot',
  'A community review decided this account is a bot, so it is read-only.':
    'Uma análise da comunidade decidiu que esta conta é um bot, então ela é somente leitura.',
  'Ask for a re-review': 'Pedir nova análise',
  'You can ask for one re-review from {date}.':
    'Você pode pedir uma única nova análise a partir de {date}.',
  'Edit profile': 'Editar perfil',
  'Change cover': 'Trocar capa',
  'Add a cover': 'Adicionar capa',
  'Cover photo': 'Foto de capa',
  'Profile photo': 'Foto de perfil',
};
