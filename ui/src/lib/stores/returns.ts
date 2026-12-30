/**
 * What the page on screen does when you come back to the app after a while (ADR 0176): it checks
 * for news itself and keeps showing what it had. `features/shell/refreshOnReturn.ts` calls these.
 * Pulling the page down (ADR 0206) asks every part of the page to read again.
 */
interface Page {
  check?: () => void;
  renew: () => unknown;
}
const pages = new Set<Page>();

function add(page: Page): () => void {
  pages.add(page);
  return () => pages.delete(page);
}

/** Run `check` when the person comes back, and `renew` (else `check`) when they pull the page down.
 * Returns the cleanup, so an `$effect` can return it. */
export const onReturn = (check: () => void, renew: () => unknown = check): (() => void) =>
  add({ check, renew });

/** Run `renew` only when they pull the page down: a part of a page, or one that comes back by
 * being made anew. */
export const onPull = (renew: () => unknown): (() => void) => add({ renew });

/** Ask the page to check; false when nothing on it knows how. */
export function checkPage(): boolean {
  const known = [...pages].filter((page) => page.check);
  for (const page of known) page.check?.();
  return known.length > 0;
}

/** Something the page shows has changed, and the new answers are here: every part of it looks again.
 * Telling only those with a `check` left a tab with its own data on what the device had kept. */
export function showNews(): void {
  for (const page of [...pages]) void (page.check ?? page.renew)();
}

/** Ask every part of the page to look again, and wait for it. */
export async function renewPage(): Promise<void> {
  await Promise.all([...pages].map((page) => page.renew()));
}
