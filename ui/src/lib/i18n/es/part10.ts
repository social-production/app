import type { Entry } from '../languages.ts';

export const part10: Record<string, Entry> = {
  '{n} people have not voted': {
    one: '{n} persona no ha votado',
    other: '{n} personas no han votado',
  },
  '{percent}% approval': '{percent}% de aprobación',
  Active: 'Activo',
  Rejected: 'Rechazado',
  'Apply here': 'Solicitarlo aquí',
  'The whole network votes. Once approved, its asset management project opens in Activity.':
    'Vota toda la red. Una vez aprobada, su proyecto de gestión de bienes se abre en Actividad.',
  'Open a bank account': 'Abrir una cuenta bancaria',
  'In its name. Link a payment provider so the app confirms each donation.':
    'A su nombre. Vincula un proveedor de pagos para que la app confirme cada donación.',
  'United States': 'Estados Unidos',
  'Northside Commons, Inc.': 'Northside Commons, Inc.',
  'Nonprofit corporation, 501(c)(3)': 'Corporación sin ánimo de lucro, 501(c)(3)',
  'EIN 12-3456789': 'EIN 12-3456789',
  'Pick a legal form': 'Elegir una forma jurídica',
  'A nonprofit corporation in your state. Apply to the IRS for 501(c)(3) status (Form 1023-EZ if small) so donations are tax-deductible.':
    'Una corporación sin ánimo de lucro (nonprofit corporation) en tu estado. Solicita al IRS la condición 501(c)(3) (formulario 1023-EZ si es pequeña) para que las donaciones desgraven.',
  'Put the agreement in its articles': 'Incluir el acuerdo en su acta constitutiva',
  'Your articles of incorporation need a dissolution clause anyway: make it the holding agreement, word for word.':
    'Tu acta constitutiva (articles of incorporation) necesita de todos modos una cláusula de disolución: usa el acuerdo de titularidad, palabra por palabra.',
  'Register it': 'Registrarla',
  'File articles with your Secretary of State, then get an EIN from the IRS.':
    'Presenta el acta ante el Secretary of State de tu estado y luego pide un EIN al IRS.',
  'In its name, using the EIN. Link a payment provider so the app confirms each donation.':
    'A su nombre, con el EIN. Vincula un proveedor de pagos para que la app confirme cada donación.',
  'United Kingdom': 'Reino Unido',
  'Northside Commons CIO': 'Northside Commons CIO',
  'Charitable incorporated organisation': 'Organización benéfica con personalidad jurídica (CIO)',
  'Charity no. 1201234': 'Charity no. 1201234',
  'A charitable incorporated organisation (CIO), or a community interest company (CIC) limited by guarantee, which comes with a statutory asset lock.':
    'Una charitable incorporated organisation (CIO), o una community interest company (CIC) limitada por garantía, que incluye por ley un bloqueo de activos.',
  'Put the agreement in its constitution': 'Incluir el acuerdo en sus estatutos',
  'Add the clauses to the CIO constitution or the CIC articles alongside the asset lock.':
    'Añade las cláusulas a los estatutos de la CIO o de la CIC, junto al bloqueo de activos.',
  'A CIO with the Charity Commission; a CIC with Companies House and the CIC Regulator.':
    'Una CIO, ante la Charity Commission; una CIC, ante Companies House y el CIC Regulator.',
  Canada: 'Canadá',
  'Northside Commons': 'Northside Commons',
  'Not-for-profit corporation (CNCA)': 'Corporación sin ánimo de lucro (CNCA)',
  'Corp. no. 1234567-8': 'Corp. no. 1234567-8',
  'A not-for-profit corporation, federally under the CNCA or in your province. Charity registration with the CRA is optional.':
    'Una corporación sin ánimo de lucro, federal según la CNCA o en tu provincia. Registrarse como organización benéfica ante la CRA es opcional.',
  'Put the agreement in its by-laws': 'Incluir el acuerdo en su reglamento',
  'Include the clauses in the articles and by-laws, especially distribution of property on dissolution.':
    'Incluye las cláusulas en el acta y el reglamento, sobre todo el destino de los bienes al disolverse.',
  'With Corporations Canada or your provincial registry.':
    'Ante Corporations Canada o el registro de tu provincia.',
  Australia: 'Australia',
  'Northside Commons Inc.': 'Northside Commons Inc.',
  'Incorporated association': 'Asociación registrada (incorporated association)',
  'An incorporated association in your state, or a company limited by guarantee for all of Australia. ACNC charity registration is optional.':
    'Una incorporated association en tu estado, o una company limited by guarantee para toda Australia. Registrarse como organización benéfica en la ACNC es opcional.',
  'Put the agreement in its rules': 'Incluir el acuerdo en sus normas',
  'Add the clauses to its rules or constitution, including where assets go on winding up.':
    'Añade las cláusulas a sus normas o estatutos, incluido a dónde van los bienes al liquidarse.',
  'With your state regulator (e.g. Consumer Affairs Victoria) or with ASIC, then get an ABN.':
    'Ante el regulador de tu estado (p. ej. Consumer Affairs Victoria) o ante ASIC; después pide un ABN.',
  Germany: 'Alemania',
  'Gemeingut Werkzeug e.V.': 'Gemeingut Werkzeug e.V.',
  'Eingetragener Verein (e.V.)': 'Eingetragener Verein (e.V.)',
  'VR 12345': 'VR 12345',
  'A registered association (e.V.), founded by at least 7 members. Ask the Finanzamt for non-profit status (Gemeinnützigkeit).':
    'Una asociación registrada (e.V.), fundada por al menos 7 miembros. Pide al Finanzamt el reconocimiento como entidad de interés general (Gemeinnützigkeit).',
  'Put the agreement in its Satzung': 'Incluir el acuerdo en su Satzung',
  'Add the clauses to the statutes, including the Vermögensbindung on dissolution.':
    'Añade las cláusulas a los estatutos, incluida la Vermögensbindung en caso de disolución.',
  'At the Vereinsregister of your local Amtsgericht, through a notary.':
    'En el Vereinsregister de tu Amtsgericht, a través de un notario.',
  'Assets are held for the network and never sold, rented out or used as security.':
    'Los bienes se conservan para la red y nunca se venden, se alquilan ni se usan como garantía.',
  'Their use, lending, moves and write-offs are decided by the network’s votes in the app.':
    'Su uso, préstamo, traslado y baja se deciden con las votaciones de la red en la app.',
  'Fund money is spent only on its item, or returned to donors.':
    'El dinero de un fondo se gasta solo en su artículo o se devuelve a los donantes.',
  'If support is withdrawn, all assets pass to another approved body in the same jurisdiction.':
    'Si se retira el apoyo, todos los bienes pasan a otra entidad aprobada de la misma jurisdicción.',
  'Any member of the network may enforce these rules.':
    'Cualquier miembro de la red puede exigir que se cumplan estas normas.',
  'You were invited to an event: {title}. Accept or decline it in Invites.':
    'Te invitaron a un evento: {title}. Acepta o rechaza en Invitaciones.',
  'You were invited to join {title}. Accept or decline it in Invites.':
    'Te invitaron a unirte a {title}. Acepta o rechaza en Invitaciones.',
  'A browser': 'Un navegador',
  '{browser} on {system}': '{browser} en {system}',
  Link: 'Enlazar',
  Sever: 'Romper',
  'Voted links': 'Enlaces votados',
  'Commons lent': 'Bienes prestados',
  'Commons given or used up': 'Bienes entregados o consumidos',
  'Produce delivered': 'Producción entregada',
  'Bought by a fund': 'Comprado con un fondo',
  'Use links to connect this with related projects, events and requests.':
    'Usa los enlaces para conectar esto con proyectos, eventos y solicitudes relacionados.',
  'Waiting for this project to receive the request.':
    'Esperando a que este proyecto reciba la solicitud.',
  'Approved on this side.': 'Aprobado por esta parte.',
  'This side can no longer approve the request.': 'Esta parte ya no puede aprobar la solicitud.',
  'Waiting for more approvals.': 'Esperando más aprobaciones.',
  'Sever open': 'Ruptura abierta',
  'not decided': 'sin decidir',
  '{name} said no': '{name} dijo que no',
  'this project said no': 'este proyecto dijo que no',
  'Link ended': 'Enlace terminado',
  'both sides voted': 'votaron ambas partes',
  'Vote to end the link': 'Votación para terminar el enlace',
  'Not linked': 'No enlazado',
  Kept: 'Conservado',
  Out: 'Prestado',
  Overdue: 'Con retraso',
  Returned: 'Devuelto',
  '{n} going · needs {more} more': 'Van {n} · faltan {more}',
  '{n}/{total} signed up': '{n}/{total} apuntados',
  '10 km': '10 km',
  '25 km': '25 km',
  '50 km': '50 km',
  '100 km': '100 km',
  '250 km': '250 km',
  '500 km': '500 km',
  '1000 km': '1000 km',
  '{day}s': 'Cada {day}',
  'Whenever members set a session': 'Cuando los miembros fijen una sesión',
  Hidden: 'Oculto',
  'Under review': 'En revisión',
  Removed: 'Retirado',
  Dismissed: 'Desestimada',
  'sized from audience of ~{n}': 'calculado para un público de ~{n}',
  'Delete at {n} votes cast': 'Se elimina con {n} votos emitidos',
  '{percent}% yes': '{percent}% de síes',
  'Hide at {n} votes cast': 'Se oculta con {n} votos emitidos',
  'Hidden at {n} votes cast': 'Se ocultó con {n} votos emitidos',
  'Current: {yes} yes · {no} no · {total} total': 'Ahora: {yes} sí · {no} no · {total} en total',
  'Removed for spam': 'Retirado por spam',
  'Removed for serious harm': 'Retirado por daño grave',
  'not signed up': 'no te has apuntado',
  'for you': 'para ti',
  'for {name}': 'para {name}',
  'Pick up {name}': 'Recoger {name}',
  'Collect {name}': 'Recoger {name}',
  'Commons · pick up': 'Bienes comunes · recogida',
  'Return {name}': 'Devolver {name}',
  'Commons · return by': 'Bienes comunes · devolver antes de',
  'Commons · overdue': 'Bienes comunes · con retraso',
  '{n} GB': '{n} GB',
  '{n} of {of} going': 'Van {n} de {of}',
  '+{n} more': { one: '+{n} más', other: '+{n} más' },
  Now: 'Ahora',
  'Vote on advancing to {phase}.': 'Vota si pasa a {phase}.',
  'Project phase change executed': 'Cambio de fase del proyecto',
  'The project phase changed to {phase}.': 'El proyecto pasó a la fase {phase}.',
  'Replied to your thread': 'Respondió a tu hilo',
  'Replied to your post': 'Respondió a tu publicación',
  'Replied to your event': 'Respondió a tu evento',
  'Replied to your request': 'Respondió a tu solicitud',
  'Replied to your proposal': 'Respondió a tu propuesta',
  'You were mentioned.': 'Te mencionaron.',
  'Replied to your project': 'Respondió a tu proyecto',
  'Replied to your comment': 'Respondió a tu comentario',
};
