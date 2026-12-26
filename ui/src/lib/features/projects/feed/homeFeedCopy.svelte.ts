import type { CommentActivity } from '#lib/domain/commentNotes.ts';
import {
  rowMaker,
  type FeedScope,
  type HomeAudience,
  type HomeFeedRow,
} from '#lib/domain/homeFeed.ts';
import { feedRules } from '#lib/domain/privacy.ts';
import type { FeedSort, FeedWindow, ProjectCard } from '#lib/domain/projects.ts';
import type { RegionItem } from '#lib/domain/regionFeed.ts';

import { news, type Found } from './catchUp.svelte.ts';
import type { FeedPage } from './feedState.svelte.ts';
import { HomeFeedState } from './homeFeedState.svelte.ts';
import { freshen, refreshed } from './lookAtCards.ts';

/**
 * The Home feed as plain data (ADR 0176): kept on the device to open on, and used to put a newer
 * feed on screen in one go.
 */
export interface HomeFeedCopy {
  /** When it was loaded (ms): what came after is new. */
  at: number;
  signedIn: boolean;
  scope: FeedScope;
  audience: HomeAudience;
  sort: FeedSort;
  window: FeedWindow;
  public: FeedPage;
  personal: FeedPage;
  joined: FeedPage;
  region: { items: RegionItem[]; total: number };
  events: ProjectCard[];
  comments: CommentActivity[];
  following: string[];
  rules: { quiet: string[]; insiders: string[]; hiders: string[] };
}

export function copyOf(feed: HomeFeedState): HomeFeedCopy {
  const { quietFollows, insiders, postHiders } = feed.rules;
  return {
    at: feed.loadedAt,
    signedIn: feed.signedIn,
    scope: feed.scope,
    audience: feed.audience,
    sort: feed.sort,
    window: feed.window,
    public: feed.public.page(),
    personal: feed.personal.page(),
    joined: feed.joined.page(),
    region: {
      items: $state.snapshot(feed.region.items) as RegionItem[],
      total: feed.region.total,
    },
    events: $state.snapshot(feed.communityEvents) as ProjectCard[],
    comments: $state.snapshot(feed.comments) as CommentActivity[],
    following: [...feed.following],
    rules: { quiet: [...quietFollows], insiders: [...insiders], hiders: [...postHiders] },
  };
}

export function showCopy(feed: HomeFeedState, copy: HomeFeedCopy): void {
  feed.signedIn = copy.signedIn;
  feed.scope = copy.scope;
  feed.audience = copy.audience;
  feed.rules = feedRules(copy.rules.quiet, copy.rules.insiders, copy.rules.hiders);
  feed.following = copy.following;
  feed.public.show(copy.public);
  feed.public.sort = copy.sort;
  feed.public.window = copy.window;
  feed.personal.show(copy.personal);
  feed.joined.show(copy.joined);
  feed.region.show(copy.region.items, copy.region.total);
  feed.communityEvents = copy.events;
  feed.comments = copy.comments;
  feed.loadedAt = copy.at;
  feed.settled = true;
}

/** The same feed, empty, to load beside the one on screen. */
function twin(feed: HomeFeedState): HomeFeedState {
  const other = new HomeFeedState(feed.search);
  other.scope = feed.scope;
  other.audience = feed.audience;
  other.public.sort = feed.sort;
  other.public.window = feed.window;
  const { lat, lon, placeQuery, placeName, radius, includeOnline, order, me } = feed.region;
  Object.assign(other.region, {
    lat,
    lon,
    placeQuery,
    placeName,
    radius,
    includeOnline,
    order,
    me,
  });
  return other;
}

/** Loads the feed again beside the one on screen and says what's new in it. `keep`: the rows the
 * person's filter shows. */
export async function lookAtHome(
  feed: HomeFeedState,
  keep: (row: HomeFeedRow) => boolean,
  me: string,
  warm: (rows: unknown[]) => Promise<void>,
): Promise<Found | null> {
  const now = twin(feed);
  await now.reload(feed.signedIn);
  if (now.error) return null;
  const kept = now.rows.filter(keep);
  await warm(kept);
  const rows = kept.map((row) => ({ key: row.key, ...rowMaker(row) }));
  return {
    ...news(feed.rows, rows, feed.loadedAt, me),
    show: () => showCopy(feed, copyOf(now)),
    update: () => {
      freshen(feed.public, now.public);
      freshen(feed.personal, now.personal);
      freshen(feed.joined, now.joined);
      feed.region.items = refreshed(feed.region.items, now.region.items, !now.region.hasMore);
      feed.communityEvents = refreshed(feed.communityEvents, now.communityEvents, true);
      feed.comments = refreshed(feed.comments, now.comments, true);
      feed.rules = now.rules;
      feed.loadedAt = now.loadedAt;
    },
  };
}
