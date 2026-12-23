import type { Entry } from '../languages.ts';

export const part14: Record<string, Entry> = {
  'Join Social Production': 'Participe do Social Production',
  'Organise useful work with the people around you.':
    'Organize trabalho útil com as pessoas ao seu redor.',
  'Account mode': 'Modo de acesso à conta',
  'Waiting for your passkey…': 'Esperando sua chave de acesso…',
  'Log in with a passkey': 'Entrar com chave de acesso',
  'Link with a signed-in device': 'Vincular com um dispositivo conectado',
  'Just looking?': 'Só dando uma olhada?',
  'Keep browsing without an account': 'Continuar navegando sem conta',
  Mine: 'Meus',
  Managers: 'Gestão',
  'Holding bodies': 'Entidades titulares',
  Holders: 'Titulares',
  Funds: 'Fundos',
  'Everything the network holds. Nothing here is ever sold.':
    'Tudo o que a rede mantém. Nada aqui é vendido, nunca.',
  'Add your home area to see whether a holding body covers it.':
    'Adicione sua região para ver se alguma entidade titular a atende.',
  'The commons and its funds are held by a non-profit for the place they’re in.':
    'Os bens comuns e seus fundos são mantidos por uma organização sem fins lucrativos do lugar em que estão.',
  'Add your home area': 'Adicionar sua região',
  'No holding body covers {place} yet.': 'Nenhuma entidade titular atende {place} ainda.',
  'No holding body covers your area yet.': 'Nenhuma entidade titular atende sua região ainda.',
  'The commons and its funds need a non-profit that holds them for the network, so nothing can be added here until one is approved. You can start one: the guide walks you through it.':
    'Os bens comuns e seus fundos precisam de uma organização sem fins lucrativos que os mantenha para a rede, então nada pode ser adicionado aqui até que uma seja aprovada. Você pode criar uma: o guia mostra o passo a passo.',
  'Set up a holding body': 'Criar uma entidade titular',
  'Legal name': 'Razão social',
  'Legal form': 'Forma jurídica',
  'Registration number': 'Número de registro',
  'Where it may hold the commons': 'Onde pode manter os bens comuns',
  'Country or region codes, comma separated: "AU" for all of Australia, "AU-VIC" for Victoria.':
    'Códigos de país ou região, separados por vírgulas: “AU” para toda a Austrália, “AU-VIC” para Victoria.',
  'Constitution (link)': 'Estatuto (link)',
  'All optional. Shown once the network approves the body. You and any purchaser can change them later on its page.':
    'Tudo opcional. Aparece quando a rede aprovar a entidade. Você e quem faz as compras podem mudar isso depois na página dela.',
  'You become its founder and first purchaser: shown publicly on its page, and told when a fund is full and the item needs buying.':
    'Você se torna fundador(a) e a primeira pessoa responsável pelas compras: isso aparece publicamente na página da entidade, e você recebe um aviso quando um fundo está completo e é preciso comprar o item.',
  'On behalf of this body, I sign holding agreement v1 and confirm its clauses are in our constitution.':
    'Em nome desta entidade, assino o acordo de titularidade v1 e confirmo que suas cláusulas estão no nosso estatuto.',
  'Send for a network vote': 'Enviar para votação da rede',
  'No holding bodies have applied yet.': 'Nenhuma entidade titular se candidatou ainda.',
  'At least 66% of the network supports it. Funds and commons items can be tied to it.':
    'Pelo menos 66% da rede apoia. Fundos e itens dos bens comuns podem ser ligados a ela.',
  'A new application. The whole network votes, like a Platform decision.':
    'Uma nova candidatura. A rede inteira vota, como em uma decisão da Plataforma.',
  'Support fell below 66% for too long. Its commons items stay listed and must move to another approved body in the same jurisdiction.':
    'O apoio ficou abaixo de 66% por tempo demais. Os itens dos bens comuns continuam na lista e precisam passar para outra entidade aprovada na mesma jurisdição.',
  'This holding body isn’t listed (yet).': 'Esta entidade titular não está na lista (ainda).',
  '{n}% support · {votes} votes': '{n}% de apoio · {votes} votos',
  '{n}% support · {votes} of {q} votes': '{n}% de apoio · {votes} de {q} votos',
  'needs 66%': 'precisa de 66%',
  'needs 66% and {q} votes': 'precisa de 66% e {q} votos',
  'Short of support: frozen on {date} unless it gets back to 66%.':
    'Apoio insuficiente: será congelada em {date} se não voltar a 66%.',
  'Your vote': 'Seu voto',
  Registration: 'Registro',
  'May hold in': 'Pode atuar em',
  Agreement: 'Acordo',
  'v{n} · applied {date}': 'v{n} · candidatura em {date}',
  Constitution: 'Estatuto',
  'Open the commons management project': 'Abrir o projeto de gestão dos bens comuns',
  'The network approved this body. Open its project to start recording the commons.':
    'A rede aprovou esta entidade. Abra o projeto dela para começar a registrar os bens comuns.',
  'Once the network approves it, a purchaser opens its commons management project.':
    'Quando a rede aprovar, uma pessoa responsável pelas compras abre o projeto de gestão dos bens comuns.',
  'Showing {country}, from where you are.': 'Mostrando {country}, de acordo com onde você está.',
  'No guide for your country yet, so this shows the United States.':
    'Ainda não há guia para o seu país, então aqui aparece o dos Estados Unidos.',
  Country: 'País',
  'Steps in {country}': 'Passos em {country}',
  'General guidance, not legal advice. Have a lawyer check your constitution.':
    'Orientação geral, não aconselhamento jurídico. Peça a um advogado para revisar seu estatuto.',
  'The holding agreement, v1': 'O acordo de titularidade, v1',
  Apply: 'Candidatar',
  Insurance: 'Seguro',
  'e.g. Public liability and tools, paid by a fund, renews March':
    'ex.: Responsabilidade civil e ferramentas, pago por um fundo, renova em março',
  'None recorded': 'Nenhum registrado',
  Change: 'Mudar',
  'Sealed to {n} purchasers.': 'Selada para {n} responsáveis pelas compras.',
  'Payment key': 'Chave de pagamentos',
  'A read-only key is sealed to you, so this app can confirm Stripe payments.':
    'Uma chave somente leitura está selada para você, para que este app possa confirmar pagamentos da Stripe.',
  'Paste a restricted key from the body’s Stripe account with one permission, Checkout Sessions: Read. It is sealed to each purchaser; nobody else can read it. Opening a project’s Assets tab on this app then records the paid Stripe donations to its funds.':
    'Cole uma chave restrita da conta Stripe da entidade com uma única permissão, Checkout Sessions: Read. Ela é selada para cada responsável pelas compras; ninguém mais pode lê-la. Depois, abrir a aba Bens comuns de um projeto neste app registra nos fundos dele as doações pagas pela Stripe.',
  'Restricted key': 'Chave restrita',
  'rk_live_…': 'rk_live_…',
  'Replace the key': 'Trocar a chave',
  'Seal the key': 'Selar a chave',
  'Commons management project': 'Projeto de gestão dos bens comuns',
  Items: 'Itens',
  'Open the project': 'Abrir o projeto',
  Money: 'Dinheiro',
  'Every dollar belongs to one fund. No balance is kept.':
    'Cada centavo pertence a um fundo. Nenhum saldo é mantido.',
  'No funds yet.': 'Ainda não há fundos.',
  'How to pay': 'Como pagar',
  'No payment details yet.': 'Ainda não há dados de pagamento.',
  'Donors see these once the network approves this body.':
    'Quem doa vê isto quando a rede aprovar esta entidade.',
  'Money goes straight to the body’s own account. Its purchasers record each payment.':
    'O dinheiro vai direto para a conta da própria entidade. Quem faz as compras dela registra cada pagamento.',
  'Change payment options': 'Mudar formas de pagamento',
  'Add payment options': 'Adicionar formas de pagamento',
  'Purchasers · {n}': 'Quem faz as compras · {n}',
  'They can spend from its bank account. They’re told when a fund is full and buy the item. Any purchaser can add others.':
    'Podem gastar da conta bancária da entidade. Recebem um aviso quando um fundo está completo e compram o item. Qualquer uma dessas pessoas pode adicionar outras.',
  founder: 'fundador(a)',
  '{n} purchases': '{n} compras',
  'Make founder': 'Tornar fundador(a)',
  'Add a purchaser': 'Adicionar responsável pelas compras',
  '+ Add a purchaser': '+ Adicionar responsável pelas compras',
  'Remove {name} as a purchaser?': 'Remover {name} das compras?',
  'Make {name} the founder?': 'Tornar {name} fundador(a)?',
  'They can no longer spend from the body’s account. The change shows in its history.':
    'A pessoa não poderá mais gastar da conta da entidade. A mudança aparece no histórico dela.',
  'Only the founder removes purchasers. You stay a purchaser.':
    'Só quem é fundador(a) remove responsáveis pelas compras. Você continua responsável pelas compras.',
  'You buy for · {n}': 'Você compra para · {n}',
  '{n} funds are full and waiting for you': {
    one: '{n} fundo está completo e espera por você',
    other: '{n} fundos estão completos e esperam por você',
  },
  'Nothing to buy right now': 'Nada para comprar agora',
  'Payment options': 'Formas de pagamento',
  '{n} to buy': '{n} para comprar',
  'Your donations · {n}': 'Suas doações · {n}',
  '{group} · you gave {amount} on {date}': '{group} · você deu {amount} em {date}',
  '{amount} back': '{amount} de volta',
  'Only donations you made with your name show here. A private donation’s donor is sealed so only the holding body can read it, for refunds.':
    'Só aparecem aqui as doações que você fez com seu nome. Em uma doação privada, a identidade de quem doou é selada para que só a entidade titular possa lê-la, para reembolsos.',
  'for {space}': 'para {space}',
  'for me': 'para mim',
  '{n} days late': '{n} dias de atraso',
  'Waiting for a vote': 'Esperando votação',
  'Only you see this tab. Groups see what they borrowed only on their own Commons tab.':
    'Só você vê esta aba. Os grupos veem o que pegaram emprestado só na própria aba Bens comuns.',
  'Nothing borrowed, bought or given yet. Borrow from the network before buying.':
    'Nada emprestado, comprado ou doado ainda. Pegue emprestado da rede antes de comprar.',
  '{n} overdue · {name}': '{n} em atraso · {name}',
  'Your next requests show this as a flag; nothing is blocked.':
    'Seus próximos pedidos mostram isto como um aviso; nada é bloqueado.',
  'Open its hand-over': 'Abrir a entrega',
  'With me · {n}': 'Comigo · {n}',
  'Hide past': 'Ocultar anteriores',
  'Show past ({n})': 'Mostrar anteriores ({n})',
  'Nothing borrowed right now.': 'Nada emprestado agora.',
  'Waiting for a vote · {n}': 'Esperando votação · {n}',
  'Search the commons': 'Buscar nos bens comuns',
  'Search {n} items': 'Buscar em {n} itens',
  'All types': 'Todos os tipos',
  Status: 'Situação',
  'Any group': 'Qualquer grupo',
  'Nothing held yet. Things join the commons as gifts or through funds, kept by commons management projects.':
    'Ainda não há nada. As coisas entram nos bens comuns como doações ou por meio de fundos, e projetos de gestão dos bens comuns cuidam delas.',
  'Nothing matches. Try another word or filter.':
    'Nada corresponde. Tente outra palavra ou filtro.',
  '{from}–{to} of {n}': '{from}–{to} de {n}',
  Previous: 'Anterior',
  'No funds under way. Any project can start one from its Commons tab.':
    'Nenhum fundo em andamento. Qualquer projeto pode abrir um na aba Bens comuns.',
  'Where are its things kept?': 'Onde ficam guardadas as coisas dele?',
  'Search the storage place': 'Buscar o lugar onde ficam',
  'It puts the project on the map, with lines to what it lends and gives.':
    'Isso coloca o projeto no mapa, com linhas para o que ele empresta e doa.',
  'Where is it shared?': 'Onde é compartilhado?',
  today: 'hoje',
};
