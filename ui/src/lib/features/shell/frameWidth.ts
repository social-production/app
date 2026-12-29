import { feedLook } from '#lib/stores/feedLook.svelte.ts';

/** Pages read as one column on a computer (approved drawings "The app on a big screen", 24 Dec
 * 2026): every project, event, request, post and thread. */
const COLUMN = /^\/(projects|events|help-requests|posts|threads)\/[^/]+\/?$/;
/** Pages that are a feed: as wide as the person chose (ADR 0203). */
const FEED = /^\/(platform|profile|(profile|channels|communities)\/[^/]+)?\/?$/;

/** The choice of columns and cards, on the page that holds a feed, for `ux/feedlook.css`. */
export function feedAttributes(path: string): Record<string, string | number> {
  const look = FEED.test(path) ? feedLook.shown : null;
  if (!look) return {};
  return {
    'data-feed-look': look.cards ? 'cards' : 'feed',
    'data-feed-columns': look.columns,
    style: `--feed-columns: ${look.columns}`,
  };
}

/** How wide the page in the middle may grow. Phones always use the whole screen. */
export function frameWidth(
  path: string,
  shell: { compact: boolean; rails: boolean; feed: number },
): string {
  if (shell.compact) return 'none';
  // The same with the rails open or closed, so opening one never re-wraps what you're reading.
  if (FEED.test(path)) return `${shell.feed}px`;
  if (COLUMN.test(path)) return '720px';
  return shell.rails ? 'none' : 'min(80%, 1200px)';
}
