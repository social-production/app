import type { Entry } from '../languages.ts';

/** Privacy policy, child safety rules, joining at 18 and deleting an account (docs/mockups/store-ready.html). */
export const storeScreens: Record<string, Entry> = {
  'A copy of everything public. For people who use the website also: their private chats, when they signed up and were last active, their passkeys (the public half), and what each browser says it is. For people who allow notifications: an address for each device.':
    'Una copia de todo lo público. De quienes usan también el sitio web: sus chats privados, cuándo se registraron y cuándo fue su última actividad, sus llaves de acceso (la mitad pública) y lo que cada navegador dice ser. De quienes permiten las notificaciones: una dirección por cada dispositivo.',
  'A place you search for, or the spot to be named, goes to OpenStreetMap’s Nominatim service. The map’s pictures come from CARTO or MapLibre, who see your internet address and which part of the map you look at.':
    'El lugar que buscas, o el punto al que hay que poner nombre, se envía al servicio Nominatim de OpenStreetMap. Las imágenes del mapa vienen de CARTO o MapLibre, que ven tu dirección de internet y qué parte del mapa miras.',
  Age: 'Edad',
  'Any sexual content involving someone under 18, also when it is drawn or made by a computer. Approaching a child sexually, or asking a child for pictures. Threatening a child with pictures. Sharing where to find such material.':
    'Cualquier contenido sexual en el que aparezca alguien menor de 18 años, también si está dibujado o hecho por computadora. Acercarse a un menor con fines sexuales o pedirle fotos. Amenazar a un menor con fotos. Compartir dónde encontrar ese tipo de material.',
  'Anyone can read these, also without an account, with your username on them: your profile; public projects, events, requests, posts, comments and project chats, with their photos, files and places; your votes, ratings and roles; who you follow and vouch for; reports you make about public posts; what you borrow or give in the commons; and donations, unless you give privately.':
    'Cualquiera puede leer esto, también sin cuenta, con tu nombre de usuario: tu perfil; los proyectos, eventos, solicitudes, publicaciones, comentarios y chats de proyecto públicos, con sus fotos, archivos y lugares; tus votos, valoraciones y roles; a quién sigues y a quién avalas; las denuncias que haces sobre publicaciones públicas; lo que pides prestado o das en los bienes comunes; y las donaciones, salvo que dones en privado.',
  'Anyone on the network can see that one account invited another, but not to what. Anyone in a chat can save a copy of it.':
    'Cualquiera en la red puede ver que una cuenta invitó a otra, pero no a qué. Cualquiera que esté en un chat puede guardar una copia.',
  'Block them. You can also report a message in the chat.':
    'Bloquea a esa persona. También puedes denunciar un mensaje en el chat.',
  'Call the police first. In Australia the number is 000.':
    'Llama primero a la policía. En Australia el número es el 000.',
  'Camera, microphone and files': 'Cámara, micrófono y archivos',
  'Changes to this policy are posted here.': 'Los cambios de esta política se publican aquí.',
  'Child safety rules': 'Normas de seguridad infantil',
  'Choose it below on their profile, tap ⋮, then Report.':
    'Búscalo más abajo en su perfil, toca ⋮ y luego Denunciar.',
  'Close my account anyway': 'Cerrar mi cuenta de todos modos',
  'Closing your account': 'Cerrando tu cuenta',
  'Computers in the network connect to each other, so the ones yours connects to can see your internet address. When you open the feed, search or look at the map, computers of other members or the seed answer, and get your search words or the place you are looking at.':
    'Las computadoras de la red se conectan entre sí, así que aquellas a las que se conecta la tuya pueden ver tu dirección de internet. Cuando abres el inicio, buscas o miras el mapa, responden las computadoras de otros miembros o la semilla, y reciben las palabras que buscas o el lugar que estás mirando.',
  'Copies on other people’s devices can’t be called back, so telling the police matters.':
    'Las copias en dispositivos de otras personas no se pueden recuperar, por eso es importante avisar a la policía.',
  'Copies on other people’s devices. Nobody can call those back.':
    'Las copias en dispositivos de otras personas. Nadie puede recuperarlas.',
  'Could not delete this account.': 'No se pudo eliminar esta cuenta.',
  'Delete your account any time in Settings. Your profile and your own posts go with it.':
    'Elimina tu cuenta cuando quieras en Ajustes. Tu perfil y tus propias publicaciones se van con ella.',
  'Deleted account': 'Cuenta eliminada',
  'Deleting your account': 'Eliminar tu cuenta',
  'Direct messages, groups, private communities and private events are held only by their members’ devices, and are encrypted while they travel.':
    'Los mensajes directos, los grupos, las comunidades privadas y los eventos privados se guardan solo en los dispositivos de sus miembros, y viajan cifrados.',
  'Donations go to a legal organisation that the network approved, through its own payment page or bank account. We never receive the money or see your card. The amount is public, and so is your name unless you give privately.':
    'Las donaciones van a una organización legal que la red aprobó, a través de su propia página de pago o cuenta bancaria. Nunca recibimos el dinero ni vemos tu tarjeta. La cantidad es pública, y también tu nombre, salvo que dones en privado.',
  'Don’t share it, not even to warn others. Tap ⋮ on it, then Report. Then write to {contact} and say where it is, without sending the material itself.':
    'No lo compartas, ni siquiera para avisar a otras personas. Toca ⋮ en ese contenido y luego Denunciar. Después escribe a {contact} y di dónde está, sin enviar el material.',
  'Emptying your profile': 'Vaciando tu perfil',
  'For good. Here is exactly what goes and what stays.':
    'Para siempre. Aquí ves exactamente qué se va y qué se queda.',
  'I am 18 or older': 'Tengo 18 años o más',
  'If a child is in danger now': 'Si un menor está en peligro ahora',
  'If you have lost your 24 words and are signed in nowhere, nobody can delete the account for you, because nobody else has the key.':
    'Si perdiste tus 24 palabras y no tienes la sesión abierta en ningún sitio, nadie puede eliminar la cuenta por ti, porque nadie más tiene la clave.',
  'If you see it': 'Si lo ves',
  'In Settings, under Account, choose Delete account. Your profile is emptied, your posts, threads and comments are taken down, and the account is closed for good. If you used the website, the seed deletes your private chats and sign-in records 30 days later.':
    'En Ajustes, en Cuenta, elige Eliminar cuenta. Tu perfil se vacía, tus publicaciones, hilos y comentarios se retiran, y la cuenta se cierra para siempre. Si usaste el sitio web, la semilla borra tus chats privados y registros de acceso 30 días después.',
  'In a call, the other person’s device can see your internet address, and a Google server helps the two devices find each other.':
    'En una llamada, el dispositivo de la otra persona puede ver tu dirección de internet, y un servidor de Google ayuda a los dos dispositivos a encontrarse.',
  'Calls use a relay, a computer in the network that passes the sound on. It sees the internet addresses of both devices but can’t hear the call. “Only call directly” in Settings keeps your calls away from relays.':
    'Las llamadas usan un relé, un ordenador de la red que transmite el sonido. Ve las direcciones de internet de los dos dispositivos, pero no puede oír la llamada. Con «Llamar solo directamente», en Ajustes, tus llamadas no pasan por relés.',
  'In the apps, each device makes a key of its own and keeps it. On the website, the seed runs one device of your account for you and holds its key.':
    'En las apps, cada dispositivo crea su propia clave y la guarda. En el sitio web, la semilla mantiene en marcha por ti un dispositivo de tu cuenta y guarda su clave.',
  'It isn’t a real person': 'No es una persona real',
  'Its letters (fonts) come from Google, which sees your internet address. Your sign-in, settings and drafts are kept in your browser. There are no advertising or tracking cookies.':
    'Su tipo de letra (las fuentes) viene de Google, que ve tu dirección de internet. Tu sesión, tus ajustes y tus borradores se guardan en tu navegador. No hay cookies de publicidad ni de rastreo.',
  'Keep the app open. If it closes, it carries on when you open it again.':
    'Mantén la app abierta. Si se cierra, continuará cuando la abras de nuevo.',
  'Last updated: {date}. Operator: {name}. Contact: {contact}.':
    'Última actualización: {date}. Operador: {name}. Contacto: {contact}.',
  'Mark the account as a bot. Members review it.':
    'Marca la cuenta como bot. Los miembros la revisan.',
  'Messages or calls to me': 'Mensajes o llamadas que recibo',
  'Never allowed': 'Nunca se permite',
  'Not possible right now.': 'No es posible en este momento.',
  'Only if you allow them, your device gets an address from Google, your UnifiedPush app or your browser’s maker, and gives it to the seed and up to two other computers that members approved. When you turn notifications off, sign out or delete your account, the address is taken back.':
    'Solo si las permites, tu dispositivo obtiene una dirección de Google, de tu app de UnifiedPush o del fabricante de tu navegador, y se la da a la semilla y a un máximo de otras dos computadoras que los miembros aprobaron. Cuando desactivas las notificaciones, cierras sesión o eliminas tu cuenta, la dirección se retira.',
  'Other people’s devices keep copies of all this. You can edit or delete a post, and the app then stops showing it, but the record stays on the network.':
    'Los dispositivos de otras personas guardan copias de todo esto. Puedes editar o eliminar una publicación, y la app deja entonces de mostrarla, pero el registro sigue en la red.',
  Payments: 'Pagos',
  'Privacy policy': 'Política de privacidad',
  'Projects, events and requests you started stay, without your name, and so do your votes and the messages you sent to others. Other people’s devices may keep copies of what was public, and nobody can call those back.':
    'Los proyectos, eventos y solicitudes que iniciaste se quedan, sin tu nombre, y también tus votos y los mensajes que enviaste a otras personas. Los dispositivos de otras personas pueden guardar copias de lo que era público, y nadie puede recuperarlas.',
  'Projects, events and requests you started, and your votes, under the name “Deleted account”. Other people take part in them.':
    'Los proyectos, eventos y solicitudes que iniciaste, y tus votos, con el nombre «Cuenta eliminada». Otras personas participan en ellos.',
  'Public things are public for good. We don’t sell data, show ads, or use analytics or tracking.':
    'Lo público es público para siempre. No vendemos datos, no mostramos anuncios ni usamos herramientas de análisis o rastreo.',
  'Public too are technical records the network needs: your public key and one for each of your devices, that you were active (at most once an hour), and your app’s version and storage setting.':
    'También son públicos los registros técnicos que la red necesita: tu clave pública y una por cada uno de tus dispositivos, que estuviste en actividad (como máximo una vez por hora), y la versión y el ajuste de almacenamiento de tu app.',
  'Report {name}': 'Denunciar a {name}',
  'Rules and privacy': 'Normas y privacidad',
  'Sexual content involving children, scams, and anything else that is against the law.':
    'Contenido sexual con menores, estafas y cualquier otra cosa que sea ilegal.',
  'Signing out': 'Cerrando sesión',
  'Social Production is a peer-to-peer network. What you publish is stored by the computers taking part, including yours. The operator runs the website and one server that is always on, the seed.':
    'Social Production es una red entre iguales. Lo que publicas se guarda en las computadoras que participan, incluida la tuya. El operador mantiene el sitio web y un servidor que está siempre encendido, la semilla.',
  'Social Production is for people aged 18 and over. Everyone confirms this when they join.':
    'Social Production es para personas de 18 años o más. Todas lo confirman al unirse.',
  'Something they wrote or posted': 'Algo que escribió o publicó',
  'Taking down your posts and comments': 'Retirando tus publicaciones y comentarios',
  'The app asks where you are only when you tap to use it, and only roughly. It never follows you or asks in the background.':
    'La app pregunta dónde estás solo cuando tocas para usarlo, y solo de forma aproximada. Nunca te sigue ni lo pregunta en segundo plano.',
  'The camera is used only to scan QR codes, and the microphone only in calls, which are encrypted and never recorded. Only the photos and files you choose are used. Photos are made smaller first, which removes the location a camera may have saved in them. Other files are sent as they are.':
    'La cámara se usa solo para escanear códigos QR, y el micrófono solo en las llamadas, que van cifradas y nunca se graban. Solo se usan las fotos y los archivos que eliges. Las fotos se reducen primero, lo que quita la ubicación que la cámara haya podido guardar en ellas. Los demás archivos se envían tal como están.',
  'The short version': 'En pocas palabras',
  'Their name, picture or bio, or something illegal': 'Su nombre, foto o biografía, o algo ilegal',
  'There is one exception. If a member uses the website, the seed holds that member’s copy, and the operator would technically be able to read it. [We don’t: to be confirmed.]':
    'Hay una excepción. Si un miembro usa el sitio web, la semilla guarda la copia de ese miembro, y el operador técnicamente podría leerla. [No lo hacemos: por confirmar.]',
  'This account was deleted. Its votes, and projects others are in, stay.':
    'Esta cuenta se eliminó. Sus votos, y los proyectos en los que hay otras personas, se quedan.',
  'What a notification says is sealed so that only your device can open it, and the seed if you use the website. Those in between see that something was sent to your device, and by which account.':
    'Lo que dice una notificación va sellado para que solo pueda abrirlo tu dispositivo, y la semilla si usas el sitio web. Los intermediarios ven que se envió algo a tu dispositivo, y desde qué cuenta.',
  'What is it about?': '¿De qué se trata?',
  'What is private': 'Qué es privado',
  'What is public': 'Qué es público',
  'What other computers can see': 'Qué pueden ver otras computadoras',
  'What the seed keeps': 'Qué guarda la semilla',
  'What we do': 'Qué hacemos',
  'Who to contact': 'Con quién contactar',
  'Write to {contact}. If someone is in danger now, call the police first.':
    'Escribe a {contact}. Si alguien está en peligro ahora, llama primero a la policía.',
  'You blocked them. You can also report a message in the chat.':
    'Bloqueaste a esta persona. También puedes denunciar un mensaje en el chat.',
  'You can see and change what you published in the app, and save a copy of your chats in Settings. For anything the seed holds, or to complain, write to {contact}. We answer within [30 days]. In Australia you can also turn to the Office of the Australian Information Commissioner (oaic.gov.au).':
    'Puedes ver y cambiar lo que publicaste en la app, y guardar una copia de tus chats en Ajustes. Para cualquier cosa que guarde la semilla, o para reclamar, escribe a {contact}. Respondemos en un plazo de [30 días]. En Australia también puedes acudir a la Oficina del Comisionado de Información de Australia (Office of the Australian Information Commissioner, oaic.gov.au).',
  'You marked this account as a bot.': 'Marcaste esta cuenta como bot.',
  'Your account': 'Tu cuenta',
  'Your account is made from 24 words. There is no email address, phone number or password, and nobody can reset it for you.':
    'Tu cuenta se crea a partir de 24 palabras. No hay correo electrónico, número de teléfono ni contraseña, y nadie puede restablecerla por ti.',
  'Your account, for good: nobody, you included, can sign in or post as you again.':
    'Tu cuenta, para siempre: nadie, tampoco tú, puede volver a entrar ni publicar en tu nombre.',
  'Your default place stays on your device. A place you add to something public is public.':
    'Tu lugar predeterminado se queda en tu dispositivo. Un lugar que añades a algo público es público.',
  'Your internet address is kept in memory only, for at most a day, to limit sign-ups and searches. The hosting company may keep connection logs of its own. The servers are in {country}.':
    'Tu dirección de internet se guarda solo en la memoria, durante un día como máximo, para limitar los registros y las búsquedas. La empresa de alojamiento puede llevar sus propios registros de conexión. Los servidores están en {country}.',
  'Your name, pictures, bio and area.': 'Tu nombre, fotos, biografía y zona.',
  'Your public posts, threads and comments, from every page of the app.':
    'Tus publicaciones, hilos y comentarios públicos, de todas las páginas de la app.',
  'Your rights': 'Tus derechos',
  '[We remove what we can from our own server and from view in the app, and report it to the authorities as the law requires.]':
    '[Retiramos lo que podemos de nuestro propio servidor y de lo que se ve en la app, y lo denunciamos a las autoridades como exige la ley.]',
  '{done} of {total}': '{done} de {total}',
  '{n} couldn’t be taken down: the places they are in aren’t answering now. Once your account is closed, nobody can take them down.':
    '{n} no se pudieron retirar: los lugares donde están no responden ahora. Una vez cerrada tu cuenta, nadie podrá retirarlas.',
  'Choose Child abuse as the reason. Moderators are then told straight away, except about private chats, which they can’t see.':
    'Elige Abuso infantil como motivo. Así se avisa enseguida a los moderadores, salvo en los chats privados, que no pueden ver.',
};
