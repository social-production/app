import type { Entry } from '../languages.ts';

/** The words of what the owner agreed to on 26 Dec 2026 (#636): borrowing, requests, follows. */
export const agreed: Record<string, Entry> = {
  'Ask to borrow': 'Pedir prestado',
  'Ask to borrow {n} items': 'Pedir prestados {n} artículos',
  'Both sides said yes': 'Ambas partes dijeron que sí',
  'Both sides vote on it': 'Ambas partes lo votan',
  'Look for what the network already has first. What you ask to borrow is voted on in Take part.':
    'Mira primero lo que ya tiene la red. Lo que pidas prestado se vota en Participar.',
  'Nothing here can be borrowed yet.': 'Aquí todavía no hay nada que se pueda pedir prestado.',
  "Only the person asking adds a request's activity.":
    'Solo quien pide puede añadir la actividad de una solicitud.',
  "Requests don't take proposals.": 'Las solicitudes no admiten propuestas.',
  'Someone else has asked for this for overlapping dates. Both go to a vote; the first to pass gets it.':
    'Otra persona lo ha pedido para fechas que coinciden. Ambas peticiones van a votación; la primera que se apruebe se lo queda.',
  'When you ask to borrow again, the others see this as a flag; nothing is blocked.':
    'Cuando vuelvas a pedir prestado, los demás lo verán como aviso; no se bloquea nada.',
  'You borrow it in your name and answer for it until it’s back. The lending group sees only “A private event”.':
    'Lo pides prestado a tu nombre y respondes por ello hasta que se devuelva. El grupo que presta solo ve “Un evento privado”.',
  'You can answer in Notifications or on your profile.':
    'Puedes responder en Notificaciones o en tu perfil.',
  '{n} people want to follow you.': {
    one: '{n} persona quiere seguirte.',
    other: '{n} personas quieren seguirte.',
  },
  'Your profile': 'Tu perfil',
};
