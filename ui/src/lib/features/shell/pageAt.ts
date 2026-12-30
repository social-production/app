/** Query parts that make another page of the same address: a chat in Messages. */
const OPENS = ['conversation', 'project', 'to', 'new', 'about'];

/** Pages of fixed text and forms: they read nothing before they can show. */
const AT_ONCE =
  /^\/(onboarding|create|about|agreement|privacy|child-safety|delete-account|link-device|search|map)(\/|$)/;

/** Which page an address is, or '' for one that shows at once. */
export function pageAt(
  url: Pick<URL, 'pathname'> & { searchParams: { get(key: string): string | null } },
): string {
  if (AT_ONCE.test(url.pathname)) return '';
  // The app on Linux, Mac and iPhone starts at `tauri://localhost`, whose path is empty.
  if (url.pathname !== '/messages') return url.pathname || '/';
  return url.pathname + OPENS.map((key) => url.searchParams.get(key) ?? '').join('|');
}
