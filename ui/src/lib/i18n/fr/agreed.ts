import type { Entry } from '../languages.ts';

/** The words of what the owner agreed to on 26 Dec 2026 (#636): borrowing, requests, follows. */
export const agreed: Record<string, Entry> = {
  'Ask to borrow': 'Demander à emprunter',
  'Ask to borrow {n} items': 'Demander à emprunter {n} biens',
  'Both sides said yes': 'Les deux côtés ont dit oui',
  'Both sides vote on it': 'Les deux côtés votent',
  'Look for what the network already has first. What you ask to borrow is voted on in Take part.':
    'Cherchez d’abord ce que le réseau a déjà. Ce que vous demandez à emprunter est voté dans Participer.',
  'Nothing here can be borrowed yet.': 'Rien ne peut encore être emprunté ici.',
  "Only the person asking adds a request's activity.":
    'Seule la personne qui demande ajoute l’activité d’une demande.',
  "Requests don't take proposals.": 'Les demandes n’acceptent pas de propositions.',
  'Someone else has asked for this for overlapping dates. Both go to a vote; the first to pass gets it.':
    'Quelqu’un d’autre l’a demandé pour des dates qui se chevauchent. Les deux sont mis au vote ; le premier adopté l’obtient.',
  'When you ask to borrow again, the others see this as a flag; nothing is blocked.':
    'Quand vous demanderez à emprunter de nouveau, les autres verront ce signalement ; rien n’est bloqué.',
  'You borrow it in your name and answer for it until it’s back. The lending group sees only “A private event”.':
    'Vous l’empruntez à votre nom et vous en répondez jusqu’à son retour. Le groupe prêteur voit seulement « Un événement privé ».',
  'You can answer in Notifications or on your profile.':
    'Vous pouvez répondre dans Notifications ou sur votre profil.',
  '{n} people want to follow you.': {
    one: '{n} personne souhaite vous suivre.',
    other: '{n} personnes souhaitent vous suivre.',
  },
  'Your profile': 'Votre profil',
};
