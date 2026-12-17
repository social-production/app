import {
  mergeHomeFeed,
  type FeedScope,
  type HomeAudience,
  type HomeFeedRow,
} from '#lib/domain/homeFeed.ts';
import type { CommentActivity } from '#lib/domain/commentNotes.ts';
import type { FeedSort, FeedWindow, ProjectCard, Stance } from '#lib/domain/projects.ts';
import type { RegionLink } from '#lib/domain/regionFeed.ts';
import { scopeTag } from '#lib/domain/scopes.ts';
import { communityEventCards } from '#lib/services/closedCommunities.ts';
import { feedRules, keepPersonal, postHidersIn, type FeedRules } from '#lib/domain/privacy.ts';
import { followCircles, privacyOf } from '#lib/services/follows.ts';
import { myAgent } from '#lib/services/people.ts';
import { commentsOf } from '#lib/services/profileNotes.ts';
import { myScopes } from '#lib/services/scopes.ts';
import { wakeAccount } from '#lib/services/awake.ts';
import { explain } from '#lib/services/errors.ts';

import { FeedState } from './feedState.svelte.ts';
import { RegionFeedState } from './regionState.svelte.ts';

const KEYS = { scope: 'sp_feed_scope', audience: 'sp_home_audience' };

function read<T extends string>(key: string, allowed: readonly T[], fallback: T): T {
  try {
    const value = localStorage.getItem(key);
    return allowed.includes(value as T) ? (value as T) : fallback;
  } catch {
    return fallback;
  }
}

function keep(key: string, value: string): void {
  try {
    localStorage.setItem(key, value);
  } catch {
    // Private windows may refuse storage; the choice then lasts for this page only.
  }
}

const DAY_MICROS = 86_400_000_000;

/** The oldest comment a feed window shows, in microseconds. */
function windowStart(window: FeedWindow): number {
  const days = { today: 1, week: 7, month: 31 }[window as string] ?? 0;
  return days ? Date.now() * 1000 - days * DAY_MICROS : 0;
}

/** Your private communities' events matching the search (the index never sees them). */
function matching(cards: ProjectCard[], q: string): ProjectCard[] {
  const needle = q.trim().toLowerCase();
  if (!needle) return cards;
  return cards.filter((c) => `${c.title} ${c.summary}`.toLowerCase().includes(needle));
}

/**
 * web's PublicFeed with its default `combineFeeds` (the app has no setting for it): signed in,
 * the public rows (Global, or Home: items tagged with any channel or community you joined, plus
 * the events listed on your private communities, as web-backend's home feed) merge with the
 * personal feed (web-backend's `get_personal_feed`: what the people you follow made, plus your
 * own posts; "Following + popular" adds everyone else's posts and threads). Global mixes in
 * your channels' and communities' items with the personal feed. Scope and audience
 * are kept per device (web keeps them in its settings).
 */
export class HomeFeedState {
  scope = $state<FeedScope>(read(KEYS.scope, ['home', 'global', 'region'], 'global'));
  audience = $state<HomeAudience>(read(KEYS.audience, ['following', 'popular'], 'popular'));
  readonly public = new FeedState(() => this.search());
  readonly personal = new FeedState(() => '');
  /** Global: items tagged with your channels and communities, mixed in with the people you
   * follow so Global leans towards what you joined. */
  readonly joined = new FeedState(() => this.search());
  /** web's Region scope (ADR 0084): its own centre, radius and pages. */
  readonly region = new RegionFeedState(() => ({ sort: this.sort, window: this.window }));
  private signedIn = $state(false);
  /** Home: events listed on your private communities (ADR 0069), read from their networks. */
  private communityEvents = $state<ProjectCard[]>([]);
  /** Comments by the people you follow (ADR 0107), within the feed's time window. */
  private comments = $state<CommentActivity[]>([]);
  /** Who you follow: their cards get a "Maya Kim proposed this" line. */
  following = $state<string[]>([]);
  /** What the authors' privacy switches leave out of Home (ADR 0112). */
  private rules = $state<FeedRules>(feedRules([], []));

  constructor(private readonly search: () => string) {}

  get sort(): FeedSort {
    return this.public.sort;
  }

  get window(): FeedWindow {
    return this.public.window;
  }

  /** What the stack shows: Home before the first load settles shows "Loading feed...". */
  /** Signed out, Home shows Global as on web (the choice is kept for when you sign in). */
  /** Region works signed out too (web); Home needs an account. */
  readonly shownScope = $derived<FeedScope>(
    this.signedIn || this.scope === 'region' ? this.scope : 'global',
  );

  readonly rows = $derived.by((): HomeFeedRow[] => {
    const shown =
      this.shownScope === 'region'
        ? this.region.items
        : this.shownScope === 'home'
          ? [...this.public.items, ...this.closedEvents]
          : this.public.items;
    if (!this.signedIn) return mergeHomeFeed(shown, [], 'trending');
    const sort = this.public.sort === 'recent' ? 'recent' : 'trending';
    const rules = this.rules;
    const followed = this.personal.items.filter((c) => keepPersonal(rules, c.creator, c.mode));
    const joined = this.shownScope === 'global' ? [...this.joined.items, ...this.closedEvents] : [];
    const extra = joined.filter((c) => !followed.some((f) => f.id === c.id));
    return mergeHomeFeed(
      shown,
      [...followed, ...extra],
      sort,
      this.comments.filter((c) => !rules.quietFollows.has(c.author)),
    );
  });

  private readonly closedEvents = $derived.by(() => matching(this.communityEvents, this.search()));
  private readonly regional = $derived(this.shownScope === 'region');
  readonly loading = $derived(
    (this.regional ? this.region.loading : this.public.loading) || this.personal.loading,
  );
  readonly error = $derived(
    (this.regional ? this.region.error : this.public.error) ?? this.personal.error,
  );
  readonly hasMore = $derived(
    (this.regional ? this.region.hasMore : this.public.hasMore) ||
      (this.signedIn && this.personal.hasMore),
  );

  /** False from the start of a reload until every part of it (public, the people you follow,
   * your channels, comments, privacy checks) is in, so the first cards you see are the ones
   * that stay at the top (owner, 2026-12-15: a flash of cards, then different ones on top). */
  settled = $state(false);
  #reloads = 0;

  async reload(signedIn: boolean): Promise<void> {
    const round = ++this.#reloads;
    this.settled = false;
    try {
      await this.load(signedIn);
    } finally {
      if (round === this.#reloads) this.settled = true;
    }
  }

  private async load(signedIn: boolean): Promise<void> {
    this.signedIn = signedIn;
    this.personal.sort = this.public.sort;
    this.personal.window = this.public.window;
    this.joined.sort = this.public.sort;
    this.joined.window = this.public.window;
    await Promise.all([this.reloadPublic(), this.reloadPersonal()]);
  }

  async more(): Promise<void> {
    const shown = this.regional ? this.region : this.public;
    await Promise.all([
      shown.hasMore ? shown.more() : undefined,
      this.signedIn && this.personal.hasMore ? this.personal.more() : undefined,
    ]);
    await this.checkPosts();
  }

  setScope(scope: FeedScope): Promise<void> {
    this.scope = scope;
    keep(KEYS.scope, scope);
    return this.reload(this.signedIn);
  }

  /** The map's "Open as list": Region on the link's place, radius and window. */
  openRegion(link: RegionLink, signedIn: boolean): Promise<void> {
    this.signedIn = signedIn;
    this.region.follow(link);
    const window = ['today', 'week', 'month', 'all'].find((w) => w === link.window);
    if (window) this.public.window = window as FeedWindow;
    return this.setScope('region');
  }

  setAudience(audience: HomeAudience): Promise<void> {
    this.audience = audience;
    keep(KEYS.audience, audience);
    return this.signedIn ? this.reloadPersonal() : Promise.resolve();
  }

  setSort(sort: FeedSort): Promise<void> {
    this.public.sort = sort;
    return this.reload(this.signedIn);
  }

  setWindow(window: FeedWindow): Promise<void> {
    this.public.window = window;
    return this.reload(this.signedIn);
  }

  signal(card: ProjectCard, next: Stance | null): Promise<void> {
    return this.public.signal(card, next);
  }

  private async reloadPublic(): Promise<void> {
    this.communityEvents = [];
    if (this.shownScope === 'region') return this.region.reload();
    this.joined.items = [];
    const global = this.shownScope === 'global';
    if (global) this.public.tag = undefined;
    else this.public.loading = true;
    const scopes = this.signedIn ? await this.joinedScopes() : [];
    if (scopes === null) return;
    const open = scopes.filter((s) => !s.isPrivate);
    const closed = scopes.filter((s) => s.isPrivate);
    const tag = open.map((s) => scopeTag(s.kind, s.slug)).join(',');
    const events = this.loadCommunityEvents(closed.map((s) => s.id));
    if (global) {
      this.joined.tag = tag;
      await Promise.all([this.public.reload(), tag ? this.joined.reload() : undefined, events]);
      return;
    }
    this.public.tag = tag;
    await Promise.all([open.length > 0 ? this.public.reload() : this.clearPublic(), events]);
  }

  /** Your channels and communities. A failed read used to count as none, and the Home feed
   * showed empty after reopening the app (owner, 2026-12-17): it is tried again once the
   * account is awake, and otherwise shows the error and its retry. */
  private async joinedScopes(): Promise<Awaited<ReturnType<typeof myScopes>> | null> {
    try {
      return await myScopes();
    } catch {
      await wakeAccount();
    }
    try {
      return await myScopes();
    } catch (e) {
      this.public.error = explain(e);
      this.public.loading = false;
      return null;
    }
  }

  /** web-backend's home feed: no memberships, no public rows. */
  private clearPublic(): void {
    this.public.items = [];
    this.public.total = 0;
    this.public.loading = false;
    this.public.error = undefined;
  }

  private async loadCommunityEvents(communities: string[]): Promise<void> {
    const found = await Promise.allSettled(communities.map((c) => communityEventCards(c)));
    const cards = found.flatMap((r) => (r.status === 'fulfilled' ? r.value : []));
    // An event is listed on one community, but a stale listing may repeat it.
    this.communityEvents = cards.filter((c, i) => cards.findIndex((o) => o.id === c.id) === i);
  }

  private async reloadPersonal(): Promise<void> {
    if (!this.signedIn) {
      this.personal.items = [];
      this.personal.total = 0;
      this.personal.loading = false;
      this.comments = [];
      return;
    }
    const [{ following, quiet }, me] = await Promise.all([followCircles(), myAgent()]);
    this.following = following;
    this.rules = feedRules(quiet, [...following, me]);
    this.personal.creator = following.join(',');
    this.personal.personal = { me, popular: this.audience === 'popular' };
    await Promise.all([this.personal.reload(), this.loadComments(following)]);
    await this.checkPosts();
  }

  /** "Following + popular" brings posts by people you don't follow: leave out those whose
   * authors show their posts to followers only (ADR 0112). */
  private async checkPosts(): Promise<void> {
    const { insiders, postHiders } = this.rules;
    const authors = this.personal.items
      .filter((c) => c.mode === 'post' && !insiders.has(c.creator) && !postHiders.has(c.creator))
      .map((c) => c.creator);
    if (!authors.length) return;
    const hiders = postHidersIn(await privacyOf(authors));
    if (hiders.length) {
      const { quietFollows } = this.rules;
      this.rules = feedRules([...quietFollows], [...insiders], [...postHiders, ...hiders]);
    }
  }

  private async loadComments(following: string[]): Promise<void> {
    const since = windowStart(this.window);
    const found = following.length ? await commentsOf(following).catch(() => []) : [];
    this.comments = found.filter((c) => c.createdAt >= since);
  }
}
