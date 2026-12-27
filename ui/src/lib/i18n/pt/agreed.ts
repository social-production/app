import type { Entry } from '../languages.ts';

/** The words of what the owner agreed to on 26 Dec 2026 (#636): borrowing, requests, follows. */
export const agreed: Record<string, Entry> = {
  'Ask to borrow': 'Pedir emprestado',
  'Ask to borrow {n} items': 'Pedir {n} itens emprestados',
  'Both sides said yes': 'Os dois lados disseram sim',
  'Both sides vote on it': 'Os dois lados votam',
  'Look for what the network already has first. What you ask to borrow is voted on in Take part.':
    'Veja primeiro o que a rede já tem. O que você pedir emprestado é votado em Participar.',
  'Nothing here can be borrowed yet.': 'Ainda não há nada aqui para pegar emprestado.',
  "Only the person asking adds a request's activity.":
    'Só quem pede adiciona a atividade de um pedido.',
  "Requests don't take proposals.": 'Pedidos não aceitam propostas.',
  'Someone else has asked for this for overlapping dates. Both go to a vote; the first to pass gets it.':
    'Outra pessoa pediu isto para datas que se sobrepõem. Os dois vão a votação; o primeiro aprovado fica com o item.',
  'When you ask to borrow again, the others see this as a flag; nothing is blocked.':
    'Quando você pedir algo emprestado de novo, os outros verão isto como aviso; nada é bloqueado.',
  'You borrow it in your name and answer for it until it’s back. The lending group sees only “A private event”.':
    'Você pega emprestado em seu nome e responde pelo item até a devolução. O grupo que empresta vê só “Um evento privado”.',
  'You can answer in Notifications or on your profile.':
    'Você pode responder em Notificações ou no seu perfil.',
  '{n} people want to follow you.': {
    one: '{n} pessoa quer seguir você.',
    other: '{n} pessoas querem seguir você.',
  },
  'Your profile': 'Seu perfil',
};
