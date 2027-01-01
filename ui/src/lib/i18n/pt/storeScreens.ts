import type { Entry } from '../languages.ts';

/** Privacy policy, child safety rules, joining at 18 and deleting an account (docs/mockups/store-ready.html). */
export const storeScreens: Record<string, Entry> = {
  'A copy of everything public. For people who use the website also: their private chats, when they signed up and were last active, their passkeys (the public half), and what each browser says it is. For people who allow notifications: an address for each device.':
    'Uma cópia de tudo o que é público. De quem também usa o site: seus chats privados, quando se cadastrou e quando foi sua última atividade, suas chaves de acesso (a metade pública) e o que cada navegador diz ser. De quem permite notificações: um endereço para cada dispositivo.',
  'A place you search for, or the spot to be named, goes to OpenStreetMap’s Nominatim service. The map’s pictures come from CARTO or MapLibre, who see your internet address and which part of the map you look at.':
    'O lugar que você busca, ou o ponto a ser nomeado, é enviado ao serviço Nominatim do OpenStreetMap. As imagens do mapa vêm do CARTO ou do MapLibre, que veem seu endereço de internet e que parte do mapa você está olhando.',
  Age: 'Idade',
  'Any sexual content involving someone under 18, also when it is drawn or made by a computer. Approaching a child sexually, or asking a child for pictures. Threatening a child with pictures. Sharing where to find such material.':
    'Qualquer conteúdo sexual envolvendo alguém com menos de 18 anos, mesmo que seja desenhado ou feito por computador. Abordar uma criança com fins sexuais ou pedir fotos a uma criança. Ameaçar uma criança com fotos. Compartilhar onde encontrar esse tipo de material.',
  'Anyone can read these, also without an account, with your username on them: your profile; public projects, events, requests, posts, comments and project chats, with their photos, files and places; your votes, ratings and roles; who you follow and vouch for; reports you make about public posts; what you borrow or give in the commons; and donations, unless you give privately.':
    'Qualquer pessoa pode ler isto, mesmo sem conta, com seu nome de usuário: seu perfil; projetos, eventos, pedidos, publicações, comentários e chats de projeto públicos, com suas fotos, arquivos e lugares; seus votos, avaliações e funções; quem você segue e a quem dá aval; denúncias que você faz sobre publicações públicas; o que você pega emprestado ou doa nos bens comuns; e doações, a menos que você doe de forma privada.',
  'Anyone on the network can see that one account invited another, but not to what. Anyone in a chat can save a copy of it.':
    'Qualquer pessoa na rede pode ver que uma conta convidou outra, mas não para quê. Qualquer pessoa em um chat pode salvar uma cópia dele.',
  'Block them. You can also report a message in the chat.':
    'Bloqueie essa pessoa. Você também pode denunciar uma mensagem no chat.',
  'Call the police first. In Australia the number is 000.':
    'Ligue primeiro para a polícia. Na Austrália, o número é 000.',
  'Camera, microphone and files': 'Câmera, microfone e arquivos',
  'Changes to this policy are posted here.': 'As mudanças nesta política são publicadas aqui.',
  'Child safety rules': 'Regras de proteção infantil',
  'Choose it below on their profile, tap ⋮, then Report.':
    'Escolha o item mais abaixo no perfil da pessoa, toque em ⋮ e depois em Denunciar.',
  'Close my account anyway': 'Encerrar minha conta mesmo assim',
  'Closing your account': 'Encerrando sua conta',
  'Computers in the network connect to each other, so the ones yours connects to can see your internet address. When you open the feed, search or look at the map, computers of other members or the seed answer, and get your search words or the place you are looking at.':
    'Os computadores da rede se conectam uns aos outros, então aqueles a que o seu se conecta podem ver seu endereço de internet. Quando você abre o feed, faz uma busca ou olha o mapa, computadores de outros membros ou a semente respondem e recebem as palavras da sua busca ou o lugar que você está olhando.',
  'Copies on other people’s devices can’t be called back, so telling the police matters.':
    'As cópias nos dispositivos de outras pessoas não podem ser recolhidas, por isso é importante avisar a polícia.',
  'Copies on other people’s devices. Nobody can call those back.':
    'Cópias nos dispositivos de outras pessoas. Ninguém pode recolhê-las.',
  'Could not delete this account.': 'Não foi possível excluir esta conta.',
  'Delete your account any time in Settings. Your profile and your own posts go with it.':
    'Exclua sua conta quando quiser nas Configurações. Seu perfil e suas próprias publicações vão junto com ela.',
  'Deleted account': 'Conta excluída',
  'Deleting your account': 'Excluir sua conta',
  'Direct messages, groups, private communities and private events are held only by their members’ devices, and are encrypted while they travel.':
    'Mensagens diretas, grupos, comunidades privadas e eventos privados ficam guardados apenas nos dispositivos de seus membros e são criptografados enquanto trafegam.',
  'Donations go to a legal organisation that the network approved, through its own payment page or bank account. We never receive the money or see your card. The amount is public, and so is your name unless you give privately.':
    'As doações vão para uma organização legal que a rede aprovou, pela própria página de pagamento ou conta bancária dela. Nós nunca recebemos o dinheiro nem vemos seu cartão. O valor é público, e seu nome também, a menos que você doe de forma privada.',
  'Don’t share it, not even to warn others. Tap ⋮ on it, then Report. Then write to {contact} and say where it is, without sending the material itself.':
    'Não compartilhe, nem mesmo para alertar outras pessoas. Toque em ⋮ no conteúdo e depois em Denunciar. Em seguida, escreva para {contact} e diga onde está, sem enviar o material em si.',
  'Emptying your profile': 'Esvaziando seu perfil',
  'For good. Here is exactly what goes and what stays.':
    'Para sempre. Aqui está exatamente o que some e o que fica.',
  'I am 18 or older': 'Tenho 18 anos ou mais',
  'If a child is in danger now': 'Se uma criança está em perigo agora',
  'If you have lost your 24 words and are signed in nowhere, nobody can delete the account for you, because nobody else has the key.':
    'Se você perdeu suas 24 palavras e não está com a conta aberta em nenhum lugar, ninguém pode excluir a conta por você, porque ninguém mais tem a chave.',
  'If you see it': 'Se você vir algo assim',
  'In Settings, under Account, choose Delete account. Your profile is emptied, your posts, threads and comments are taken down, and the account is closed for good. If you used the website, the seed deletes your private chats and sign-in records 30 days later.':
    'Em Configurações, na seção Conta, escolha Excluir conta. Seu perfil é esvaziado, suas publicações, tópicos e comentários são retirados, e a conta é encerrada para sempre. Se você usou o site, a semente apaga seus chats privados e registros de acesso 30 dias depois.',
  'In a call, the other person’s device can see your internet address, and a Google server helps the two devices find each other.':
    'Em uma chamada, o dispositivo da outra pessoa pode ver seu endereço de internet, e um servidor do Google ajuda os dois dispositivos a se encontrarem.',
  'Calls use a relay, a computer in the network that passes the sound on. It sees the internet addresses of both devices but can’t hear the call. “Only call directly” in Settings keeps your calls away from relays.':
    'As chamadas usam um retransmissor, um computador da rede que repassa o som. Ele vê os endereços de internet dos dois dispositivos, mas não consegue ouvir a chamada. Com “Ligar só diretamente”, em Configurações, suas chamadas não passam por retransmissores.',
  'In the apps, each device makes a key of its own and keeps it. On the website, the seed runs one device of your account for you and holds its key.':
    'Nos aplicativos, cada dispositivo cria sua própria chave e a guarda. No site, a semente mantém funcionando para você um dispositivo da sua conta e guarda a chave dele.',
  'It isn’t a real person': 'Não é uma pessoa real',
  'Its letters (fonts) come from Google, which sees your internet address. Your sign-in, settings and drafts are kept in your browser. There are no advertising or tracking cookies.':
    'Suas letras (fontes) vêm do Google, que vê seu endereço de internet. Seu acesso, suas configurações e seus rascunhos ficam guardados no seu navegador. Não há cookies de publicidade nem de rastreamento.',
  'Keep the app open. If it closes, it carries on when you open it again.':
    'Mantenha o app aberto. Se ele fechar, continuará quando você o abrir de novo.',
  'Last updated: {date}. Operator: {name}. Contact: {contact}.':
    'Última atualização: {date}. Operador: {name}. Contato: {contact}.',
  'Mark the account as a bot. Members review it.':
    'Marque a conta como bot. Os membros a analisam.',
  'Messages or calls to me': 'Mensagens ou chamadas para mim',
  'Never allowed': 'Nunca permitido',
  'Not possible right now.': 'Não é possível no momento.',
  'Only if you allow them, your device gets an address from Google, your UnifiedPush app or your browser’s maker, and gives it to the seed and up to two other computers that members approved. When you turn notifications off, sign out or delete your account, the address is taken back.':
    'Somente se você permitir, seu dispositivo recebe um endereço do Google, do seu app UnifiedPush ou do fabricante do seu navegador, e o entrega à semente e a no máximo outros dois computadores que os membros aprovaram. Quando você desativa as notificações, sai da conta ou exclui sua conta, o endereço é retirado.',
  'Other people’s devices keep copies of all this. You can edit or delete a post, and the app then stops showing it, but the record stays on the network.':
    'Os dispositivos de outras pessoas guardam cópias de tudo isso. Você pode editar ou apagar uma publicação, e o app então deixa de mostrá-la, mas o registro continua na rede.',
  Payments: 'Pagamentos',
  'Privacy policy': 'Política de privacidade',
  'Projects, events and requests you started stay, without your name, and so do your votes and the messages you sent to others. Other people’s devices may keep copies of what was public, and nobody can call those back.':
    'Os projetos, eventos e pedidos que você iniciou ficam, sem seu nome, assim como seus votos e as mensagens que você enviou a outras pessoas. Os dispositivos de outras pessoas podem guardar cópias do que era público, e ninguém pode recolhê-las.',
  'Projects, events and requests you started, and your votes, under the name “Deleted account”. Other people take part in them.':
    'Os projetos, eventos e pedidos que você iniciou, e seus votos, com o nome “Conta excluída”. Outras pessoas participam deles.',
  'Public things are public for good. We don’t sell data, show ads, or use analytics or tracking.':
    'O que é público é público para sempre. Não vendemos dados, não mostramos anúncios nem usamos ferramentas de análise ou rastreamento.',
  'Public too are technical records the network needs: your public key and one for each of your devices, that you were active (at most once an hour), and your app’s version and storage setting.':
    'Também são públicos os registros técnicos de que a rede precisa: sua chave pública e uma para cada um dos seus dispositivos, que você esteve em atividade (no máximo uma vez por hora), e a versão e a configuração de armazenamento do seu app.',
  'Report {name}': 'Denunciar {name}',
  'Rules and privacy': 'Regras e privacidade',
  'Sexual content involving children, scams, and anything else that is against the law.':
    'Conteúdo sexual envolvendo crianças, golpes e qualquer outra coisa que seja contra a lei.',
  'Signing out': 'Saindo da conta',
  'Social Production is a peer-to-peer network. What you publish is stored by the computers taking part, including yours. The operator runs the website and one server that is always on, the seed.':
    'Social Production é uma rede entre pares. O que você publica fica guardado nos computadores que participam, incluindo o seu. O operador mantém o site e um servidor que está sempre ligado, a semente.',
  'Social Production is for people aged 18 and over. Everyone confirms this when they join.':
    'Social Production é para pessoas com 18 anos ou mais. Todas confirmam isso ao entrar.',
  'Something they wrote or posted': 'Algo que a pessoa escreveu ou publicou',
  'Taking down your posts and comments': 'Retirando suas publicações e comentários',
  'The app asks where you are only when you tap to use it, and only roughly. It never follows you or asks in the background.':
    'O app pergunta onde você está somente quando você toca para usar isso, e só de forma aproximada. Ele nunca segue você nem pergunta em segundo plano.',
  'The camera is used only to scan QR codes, and the microphone only in calls, which are encrypted and never recorded. Only the photos and files you choose are used. Photos are made smaller first, which removes the location a camera may have saved in them. Other files are sent as they are.':
    'A câmera é usada somente para ler códigos QR, e o microfone somente em chamadas, que são criptografadas e nunca gravadas. Somente as fotos e os arquivos que você escolhe são usados. As fotos são reduzidas primeiro, o que remove a localização que a câmera possa ter salvado nelas. Os outros arquivos são enviados como estão.',
  'The short version': 'Em resumo',
  'Their name, picture or bio, or something illegal':
    'O nome, a foto ou a bio da pessoa, ou algo ilegal',
  'There is one exception. If a member uses the website, the seed holds that member’s copy, and the operator would technically be able to read it. [We don’t: to be confirmed.]':
    'Há uma exceção. Se um membro usa o site, a semente guarda a cópia desse membro, e o operador tecnicamente conseguiria lê-la. [Não fazemos isso: a confirmar.]',
  'This account was deleted. Its votes, and projects others are in, stay.':
    'Esta conta foi excluída. Seus votos, e os projetos em que há outras pessoas, ficam.',
  'What a notification says is sealed so that only your device can open it, and the seed if you use the website. Those in between see that something was sent to your device, and by which account.':
    'O que uma notificação diz vai lacrado para que só seu dispositivo possa abrir, e a semente, se você usa o site. Os intermediários veem que algo foi enviado ao seu dispositivo, e por qual conta.',
  'What is it about?': 'Do que se trata?',
  'What is private': 'O que é privado',
  'What is public': 'O que é público',
  'What other computers can see': 'O que outros computadores podem ver',
  'What the seed keeps': 'O que a semente guarda',
  'What we do': 'O que fazemos',
  'Who to contact': 'Com quem falar',
  'Write to {contact}. If someone is in danger now, call the police first.':
    'Escreva para {contact}. Se alguém está em perigo agora, ligue primeiro para a polícia.',
  'You blocked them. You can also report a message in the chat.':
    'Você bloqueou essa pessoa. Você também pode denunciar uma mensagem no chat.',
  'You can see and change what you published in the app, and save a copy of your chats in Settings. For anything the seed holds, or to complain, write to {contact}. We answer within [30 days]. In Australia you can also turn to the Office of the Australian Information Commissioner (oaic.gov.au).':
    'Você pode ver e mudar o que publicou no app e salvar uma cópia dos seus chats em Configurações. Para qualquer coisa que a semente guarde, ou para reclamar, escreva para {contact}. Respondemos em até [30 dias]. Na Austrália, você também pode recorrer ao Escritório do Comissário de Informação da Austrália (Office of the Australian Information Commissioner, oaic.gov.au).',
  'You marked this account as a bot.': 'Você marcou esta conta como bot.',
  'Your account': 'Sua conta',
  'Your account is made from 24 words. There is no email address, phone number or password, and nobody can reset it for you.':
    'Sua conta é feita a partir de 24 palavras. Não há e-mail, número de telefone nem senha, e ninguém pode redefini-la para você.',
  'Your account, for good: nobody, you included, can sign in or post as you again.':
    'Sua conta, para sempre: ninguém, nem mesmo você, poderá entrar ou publicar em seu nome de novo.',
  'Your default place stays on your device. A place you add to something public is public.':
    'Seu lugar padrão fica no seu dispositivo. Um lugar que você adiciona a algo público é público.',
  'Your internet address is kept in memory only, for at most a day, to limit sign-ups and searches. The hosting company may keep connection logs of its own. The servers are in {country}.':
    'Seu endereço de internet é mantido apenas na memória, por no máximo um dia, para limitar cadastros e buscas. A empresa de hospedagem pode manter seus próprios registros de conexão. Os servidores ficam neste país: {country}.',
  'Your name, pictures, bio and area.': 'Seu nome, fotos, bio e região.',
  'Your public posts, threads and comments, from every page of the app.':
    'Suas publicações, tópicos e comentários públicos, de todas as páginas do app.',
  'Your rights': 'Seus direitos',
  '[We remove what we can from our own server and from view in the app, and report it to the authorities as the law requires.]':
    '[Removemos o que podemos do nosso próprio servidor e do que aparece no app, e denunciamos às autoridades conforme a lei exige.]',
  '{done} of {total}': '{done} de {total}',
  '{n} couldn’t be taken down: the places they are in aren’t answering now. Once your account is closed, nobody can take them down.':
    '{n} não puderam ser retirados: os lugares onde estão não respondem agora. Depois que sua conta for encerrada, ninguém poderá retirá-los.',
  'Choose Child abuse as the reason. Moderators are then told straight away, except about private chats, which they can’t see.':
    'Escolha Abuso infantil como motivo. Os moderadores são avisados na hora, exceto em chats privados, que eles não podem ver.',
};
