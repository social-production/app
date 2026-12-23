/**
 * What the page on screen does when you come back to the app after a while (ADR 0176): it checks
 * for news itself and keeps showing what it had. `features/shell/refreshOnReturn.ts` calls these.
 */
const checks = new Set<() => void>();

/** Run `check` when the person comes back. Returns the cleanup, so an `$effect` can return it. */
export function onReturn(check: () => void): () => void {
  checks.add(check);
  return () => checks.delete(check);
}

/** Ask the page to check; false when nothing on it knows how. */
export function checkPage(): boolean {
  for (const check of checks) check();
  return checks.size > 0;
}
