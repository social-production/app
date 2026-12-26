/** Pages read as one column on a computer (approved drawings "The app on a big screen", 24 Dec
 * 2026): the feed, #platform, channels, communities and profiles, and every project, event,
 * request, post and thread. */
const COLUMN =
  /^\/(platform|profile|(profile|channels|communities|projects|events|help-requests|posts|threads)\/[^/]+)?\/?$/;

/** How wide the page in the middle may grow. Phones always use the whole screen. */
export function frameWidth(path: string, shell: { compact: boolean; rails: boolean }): string {
  if (shell.compact) return 'none';
  // The same with the rails open or closed, so opening one never re-wraps what you're reading.
  if (COLUMN.test(path)) return '720px';
  return shell.rails ? 'none' : 'min(80%, 1200px)';
}
