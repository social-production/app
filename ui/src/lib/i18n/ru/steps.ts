import type { Entry } from '../languages.ts';

/** Going back, going on and leaving (ADR 0192). */
export const steps: Record<string, Entry> = {
  'Keep writing': 'Продолжить писать',
  'Leave without finishing?': 'Выйти, не закончив?',
  'What you typed will be lost.': 'Всё, что вы написали, пропадёт.',
};
