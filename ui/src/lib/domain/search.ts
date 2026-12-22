import { msg, t } from '#lib/i18n/index.ts';

/** web's search result kinds (types/search.ts) that the app has (no activities yet). */
export type SearchResultKind =
  | 'project'
  | 'thread'
  | 'event'
  | 'meetup'
  | 'channel'
  | 'community'
  | 'profile'
  | 'help-request'
  | 'post';

/** web's `SearchEntityType` filter values for the kinds the app has. */
export type SearchType =
  | 'all'
  | 'project'
  | 'thread'
  | 'event'
  | 'help_request'
  | 'post'
  | 'channel'
  | 'community'
  | 'user';

const SEARCH_TYPES: readonly string[] = [
  'project',
  'thread',
  'event',
  'help_request',
  'post',
  'channel',
  'community',
  'user',
];

export interface SearchResultItem {
  id: string;
  kind: SearchResultKind;
  title: string;
  summary: string;
  meta: string;
  href: string;
}

/** web's searchKindLabels. */
export const searchKindLabels: Record<SearchResultKind, string> = {
  project: t('Project'),
  thread: msg('Thread'),
  event: msg('Event'),
  meetup: msg('Meetup'),
  channel: t('Channel'),
  community: t('Community'),
  profile: t('Profile'),
  'help-request': msg('Request'),
  post: msg('Post'),
};

/** web's DEFAULT_SUGGESTED_QUERIES: chips shown before anything is typed. */
export const suggestedQueries = [msg('platform'), msg('community'), msg('project'), msg('event')];

/** web's formatSearchMeta: schedule labels pass through; everything else shows its kind. */
export function formatSearchMeta(_meta: string, kind: SearchResultKind): string {
  return searchKindLabels[kind];
}

export function readSearchType(value: string | null): SearchType {
  return value && SEARCH_TYPES.includes(value) ? (value as SearchType) : 'all';
}

/** web-backend's `_scope_match_rank`: the handle itself, then a prefix, then anywhere. */
export function scopeMatchRank(name: string, slug: string, needle: string): number {
  const [n, s] = [name.toLowerCase(), slug.toLowerCase()];
  if (needle === n || needle === s) return 2;
  if (n.startsWith(needle) || s.startsWith(needle)) return 1;
  return 0.2;
}
