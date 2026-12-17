import type { CommentActivity } from '#lib/domain/commentNotes.ts';
import { feedRules, postShown } from '#lib/domain/privacy.ts';
import type { ProfileAudience, ProfileTab } from '#lib/domain/profileFeed.ts';
import type { FeedSort } from '#lib/domain/projects.ts';
import { followView } from '#lib/services/follows.ts';
import { cachedPerson } from '#lib/services/people.ts';
import { commentsOf } from '#lib/services/profileNotes.ts';

import { FeedState } from './feedState.svelte.ts';

/**
 * A person's profile feed: their cards, their comments, whether they keep posts to followers
 * (ADR 0112) and their name, read together. It is `settled` once all of them are in, so the
 * page shows the rows once instead of cards, then comments slotting in, then posts dropping out
 * (owner, 2026-12-17: "it loads and then reloads content").
 */
export class ProfileFeedState {
  readonly feed: FeedState;
  comments = $state<CommentActivity[]>([]);
  postsHidden = $state(false);
  name = $state('');
  settled = $state(false);
  /** The tab and audience you picked, kept with the feed for Back. */
  tab = $state<ProfileTab>('all');
  audience = $state<ProfileAudience>('all');

  constructor(
    readonly who: string,
    private readonly me: string,
    readonly own: boolean,
  ) {
    this.feed = new FeedState(() => '', who);
  }

  async load(sort: FeedSort): Promise<void> {
    this.settled = false;
    this.feed.sort = sort;
    await Promise.all([
      this.feed.reload(),
      this.readName(),
      this.readPrivacy(),
      this.readComments(),
    ]);
    this.settled = true;
  }

  private async readName(): Promise<void> {
    this.name = await cachedPerson(this.who).then(
      (p) => p.profile?.name ?? '',
      () => '',
    );
  }

  private async readPrivacy(): Promise<void> {
    if (this.own) return;
    const view = await followView(this.who).catch(() => null);
    if (!view) return;
    const followers = view.followers.filter((f) => f.status === 'accepted');
    const insiders = [...followers.map((f) => f.agent), ...(this.me ? [this.me] : [])];
    const hiders = view.privacy.includes('hide-posts') ? [this.who] : [];
    this.postsHidden = !postShown(feedRules([], insiders, hiders), this.who);
  }

  private async readComments(): Promise<void> {
    this.comments = await commentsOf([this.who]).catch(() => this.comments);
  }
}
