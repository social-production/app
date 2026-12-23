import type { Entry } from '../languages.ts';

/** Reading a chat back to its start, and saved copies of it (ADR 0169, 0171). */
export const chats: Record<string, Entry> = {
  'Older messages': 'Mensajes anteriores',
  'Loading older messages…': 'Cargando mensajes anteriores…',
  "Older messages didn't load.": 'No se cargaron los mensajes anteriores.',
  'This is the start of the chat.': 'Aquí empieza el chat.',
  '{n} older messages are on devices that are offline now.': {
    one: '{n} mensaje anterior está en un dispositivo sin conexión ahora.',
    other: '{n} mensajes anteriores están en dispositivos sin conexión ahora.',
  },
  '{n} messages aren’t in it, because nobody who has them is online. Try again later.': {
    one: 'Falta {n} mensaje, porque nadie que lo tenga está en línea. Inténtalo más tarde.',
    other: 'Faltan {n} mensajes, porque nadie que los tenga está en línea. Inténtalo más tarde.',
  },
  'New posts': 'Publicaciones nuevas',
  'A new version is ready': 'Hay una versión nueva',
  'Your phone downloads it and asks you to confirm.':
    'Tu teléfono la descarga y te pide confirmar la instalación.',
  'The app restarts to finish.': 'La app se reinicia al terminar.',
  'Update [app]': 'Actualizar',
  'Not now': 'Ahora no',
};
