import { t } from '#lib/i18n/index.ts';
import type { Contact } from '#lib/domain/messages.ts';
import { displayName, type Person } from '#lib/domain/people.ts';
import type { Project } from '#lib/domain/projects.ts';
import {
  isPlatform,
  parseInvite,
  platformPlaceholder,
  scopeTag,
  type Scope,
  type ScopeKind,
} from '#lib/domain/scopes.ts';
import {
  closedCommunity,
  communityEventCards,
  inviteToCommunity,
} from '#lib/services/closedCommunities.ts';
import { explain } from '#lib/services/errors.ts';
import { getPerson, myAgent } from '#lib/services/people.ts';
import { pageFirst } from '#lib/services/priority.ts';
import { getProject, joinProject } from '#lib/services/projects.ts';
import { findScope, foundPlatform, myScopes } from '#lib/services/scopes.ts';
import { requireViewer } from '#lib/stores/authNotice.svelte.ts';
import { showMyScopes } from '#lib/stores/myScopes.svelte.ts';

import { CatchUp } from '../feed/catchUp.svelte.ts';
import { FeedState } from '../feed/feedState.svelte.ts';
import { lookAtCards } from '../feed/lookAtCards.ts';
import { ScopeGovernance } from './scopeGovernance.svelte.ts';

/** One channel's or community's page (web's ScopePageData): the scope, its members, its feed. */
export class ScopeState {
  scope = $state<Scope | null>(null);
  project = $state<Project>();
  members = $state<Person[]>([]);
  error = $state<string>();
  loaded = $state(false);
  /** Its feed and decisions are read too: the page shows its cards from here on. */
  settled = $state(false);
  joining = $state(false);
  /** Its decisions (web's scope settings), once the scope is found. */
  gov = $state<ScopeGovernance>();
  /** web's CommunityInvitePanel: the pasted link or code, and what happened. */
  inviteDraft = $state('');
  invitePending = $state(false);
  inviteFeedback = $state('');
  inviteWarning = $state(false);
  me = $state('');
  readonly feed: FeedState;
  /** Gets cards' photos ready before they come in; the page sets it. */
  warm: (rows: unknown[]) => Promise<void> = () => Promise.resolve();
  /** New posts while the page stays as it is (ADR 0176). */
  readonly news: CatchUp;
  /** The fixed Platform channel (ADR 0095): no settings, a moderator board, and votes only on
   * its pins (ADR 0129). */
  readonly platform: boolean;

  /** `invite`: a closed community's seed from an invite link's fragment (ADR 0068). */
  constructor(
    readonly kind: ScopeKind,
    readonly slug: string,
    readonly invite: string | null = null,
  ) {
    this.feed = new FeedState(() => '', undefined, scopeTag(kind, slug));
    this.news = new CatchUp(
      () => lookAtCards(this.feed, this.me, this.warm),
      () => this.feed.loadedAt,
    );
    this.platform = isPlatform(kind, slug);
    if (invite) this.inviteDraft = invite;
  }

  async open(): Promise<void> {
    try {
      const invited = this.invite && this.kind === 'community';
      this.scope = invited
        ? await closedCommunity(this.invite as string)
        : await findScope(this.slug, this.kind);
      // Nobody has followed the Platform channel yet: its record is written on first follow.
      if (!this.scope && this.platform) this.scope = platformPlaceholder();
      this.loaded = true;
      if (!this.scope) return void (this.settled = true);
      if (this.platform && !this.scope.id) {
        await this.feed.reload();
        this.settled = true;
        return;
      }
      this.gov = new ScopeGovernance(this.scope.id, () => !!this.project?.amMember);
      // The index can't read a closed community: its feed is the events listed on it.
      await Promise.all([this.load(), this.scope.isPrivate ? null : this.feed.reload()]);
      this.settled = true;
      await this.gov.load();
    } catch (e) {
      this.error = this.invite
        ? `${t("That invite link or code is invalid, or the community hasn't reached you yet.")} ${explain(e)}`
        : explain(e);
      this.loaded = true;
      this.settled = true;
    }
  }

  /** A closed community's events (ADR 0069), for members only, in the feed's list. */
  private async loadPrivateFeed(): Promise<void> {
    const feed = this.feed;
    feed.loading = true;
    try {
      const scope = this.scope;
      feed.items = scope && this.project?.amMember ? await communityEventCards(scope.id) : [];
      feed.total = feed.items.length;
    } catch (e) {
      feed.error = explain(e);
    } finally {
      feed.loading = false;
    }
  }

  /** Back in the app: look for news quietly. A closed community's events are read with it. */
  check = (): void => {
    if (!this.settled || !this.scope) return;
    void this.load().catch(() => undefined);
    if (!this.scope.isPrivate) void this.news.check();
  };

  /** Pulled down: everything again, with new posts at once. */
  renew = async (): Promise<void> => {
    await Promise.all([this.load(), this.scope?.isPrivate ? undefined : this.news.renew()]);
  };

  /** After joining, removing someone or adding an organizer. */
  async reload(): Promise<void> {
    try {
      await this.load();
    } catch (e) {
      this.error = explain(e);
    }
  }

  private async load(): Promise<void> {
    if (!this.scope?.id) return;
    const { id } = this.scope;
    this.project = await pageFirst(id, () => getProject(id));
    this.me ||= await myAgent().catch(() => '');
    this.members = await Promise.all(this.project.members.map(getPerson));
    if (this.scope.isPrivate) await this.loadPrivateFeed();
  }

  /** Members other than you, by name (whom a private community's settings act on). */
  get others(): Contact[] {
    return this.members
      .filter((m) => m.agent !== this.me)
      .map((m) => ({ agent: m.agent, name: displayName(m) }));
  }

  /** A member's name for decisions that name them. */
  memberName = (agent: string): string => {
    const person = this.members.find((m) => m.agent === agent);
    return person ? displayName(person) : t('a member');
  };

  /** web's handleMembershipToggle: join, or leave. */
  async toggleJoin(): Promise<void> {
    if (!this.scope || this.joining) return;
    if (!this.project && this.scope.id) return;
    if (!requireViewer(t('Sign in to join {handle}.', { handle: this.scope.handle }))) return;
    this.joining = true;
    try {
      if (!this.scope.id) {
        // The first follow writes the Platform channel; its writer is its first member.
        this.scope = await foundPlatform();
        await this.load();
        if (!this.project?.amMember) await joinProject(this.scope.id, true);
      } else {
        await joinProject(this.scope.id, !this.project?.amMember);
      }
      await this.load();
      // The left rail lists what you joined.
      showMyScopes(await myScopes().catch(() => []));
    } catch (e) {
      this.error = explain(e);
    } finally {
      this.joining = false;
    }
  }
}

/** web's handleInviteRedeem: join the closed community a pasted link or code names. Returns
 * it, so the page can open it when it's another community. */
export async function redeemInvite(s: ScopeState): Promise<Scope | null> {
  const seed = parseInvite(s.inviteDraft);
  if (!seed || s.invitePending) {
    s.inviteFeedback = t('That invite link or code is invalid or expired.');
    s.inviteWarning = true;
    return null;
  }
  s.invitePending = true;
  s.inviteFeedback = '';
  try {
    const scope = await closedCommunity(seed);
    if (!scope) throw new Error(t('That invite link or code is invalid or expired.'));
    await joinProject(seed, true);
    showMyScopes(await myScopes().catch(() => []));
    if (seed === s.scope?.id) await s.reload();
    return scope;
  } catch (e) {
    s.inviteFeedback = explain(e);
    s.inviteWarning = true;
    return null;
  } finally {
    s.invitePending = false;
  }
}

/** web's inviteUserToCommunity: an inbox invite; they join once they accept. */
export async function sendInvite(s: ScopeState, contact: Contact): Promise<void> {
  if (!s.scope || s.invitePending) return;
  s.invitePending = true;
  s.inviteFeedback = '';
  s.inviteWarning = false;
  try {
    if (s.project?.members.includes(contact.agent)) {
      s.inviteFeedback = t('{name} is already in this community.', { name: contact.name });
      return;
    }
    await inviteToCommunity(contact.agent, s.scope.id);
    s.inviteFeedback = t('Invite sent to {name}. They join once they accept.', {
      name: contact.name,
    });
  } catch {
    s.inviteFeedback = t('That user could not be invited. Check the username and try again.');
    s.inviteWarning = true;
  } finally {
    s.invitePending = false;
  }
}
