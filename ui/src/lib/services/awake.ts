import { pingAlive } from '#lib/holo/index.ts';

/** Wake this account's app on the seed if it slept while the page was away (ADR 0149). */
export function wakeAccount(): Promise<boolean> {
  return pingAlive();
}
