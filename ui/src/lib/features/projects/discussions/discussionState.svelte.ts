import { untrack } from 'svelte';

import {
  commentPath,
  type CommentSort,
  type DiscussionComment,
  type VoteDirection,
} from '#lib/domain/discussions.ts';
import { standsIn, type Moderation } from '#lib/domain/moderation.ts';
import type { Project, Stance } from '#lib/domain/projects.ts';
import { rememberedAccount } from '#lib/services/account.ts';
import { deleteMessage, queued } from '#lib/services/chat.ts';
import { blockedSet } from '#lib/services/blocks.ts';
import { addComment, listComments, voteComment } from '#lib/services/discussions.ts';
import { explain } from '#lib/services/errors.ts';
import { namesAsTheyCome } from '#lib/services/names.ts';
import { myAgent } from '#lib/services/people.ts';
import { pageFirst } from '#lib/services/priority.ts';
import { getProject, setSignal } from '#lib/services/projects.ts';
import { noteComment, unnoteComment } from '#lib/services/profileNotes.ts';
import {
  editComment,
  spaceDeleted,
  spaceVersion,
  type PhotoEdit,
  type SpaceVersion,
} from '#lib/services/spaceEdits.ts';
import { requireViewer } from '#lib/stores/authNotice.svelte.ts';
import { readPageCopy, savePageCopy } from '#lib/stores/pageCopies.ts';
import { overHeld, withSignal, type HeldSignal } from '../detail/heldSignal.ts';
import { ModerationLoader } from '../detail/moderationState.svelte.ts';

/** Every comment in the tree with `id` changed by `change`. */
function mapTree(
  list: DiscussionComment[],
  id: string,
  change: (c: DiscussionComment) => DiscussionComment,
): DiscussionComment[] {
  return list.map((c) =>
    c.id === id ? change(c) : { ...c, replies: mapTree(c.replies, id, change) },
  );
}

/** The author of comment `id` anywhere in the tree. */
function authorOf(list: DiscussionComment[], id: string): string | null {
  for (const c of list) {
    if (c.id === id) return c.author;
    const found = authorOf(c.replies, id);
    if (found) return found;
  }
  return null;
}

function authors(list: DiscussionComment[]): string[] {
  return list.flatMap((c) => [c.author, ...authors(c.replies)]);
}

const NO_ONE: ReadonlySet<string> = new Set();

type PostCopy = Pick<DiscussionState, 'project' | 'comments' | 'names'>;

/** One thread or post page (web's ThreadPageData / PostPageData, ADR 0070). */
export class DiscussionState {
  project = $state<Project>();
  #held: HeldSignal | null = null;
  comments = $state<DiscussionComment[]>([]);
  /** The comments are here, even if there are none. */
  commentsRead = $state(false);
  names = $state<Record<string, string>>({});
  // eslint-disable-next-line svelte/prefer-svelte-reactivity -- bookkeeping, never rendered
  readonly #asked = new Set<string>();
  sortMode = $state<CommentSort>('oldest');
  error = $state<string>();
  message = $state('');
  /** People you blocked: their comments fold (ADR 0133). */
  blocked = $state.raw<ReadonlySet<string>>(NO_ONE);
  /** The post's or thread's photos and its author's edits (ADR 0151). */
  version = $state<SpaceVersion | null>(null);
  /** Its author deleted it. */
  deleted = $state(false);
  /** Your post's or thread's edit sheet is open; its Delete waits for a confirm. */
  editingSpace = $state(false);
  deletingSpace = $state(false);
  /** Your comment the composer is editing. */
  editing = $state<DiscussionComment | null>(null);
  /** Your comment waiting for Delete's confirm. */
  deleting = $state<DiscussionComment | null>(null);

  /** web's ⋮ report menu and the removed notice (ADR 0071). */
  readonly moderation: ModerationLoader;

  private checked: Promise<void> = Promise.resolve();

  constructor(readonly id: string) {
    this.moderation = new ModerationLoader(id);
  }

  /** First load: a thread or post just created may take a few seconds to reach this node. */
  async open(): Promise<void> {
    this.showCopy();
    this.checked = this.moderation.load();
    void blockedSet().then((b) => (this.blocked = b));
    void this.readVersion();
    void spaceDeleted(this.id).then((gone) => (this.deleted = gone));
    for (let attempt = 1; ; attempt++) {
      try {
        await this.fetch();
        return;
      } catch (e) {
        if (attempt >= 15) {
          this.error = explain(e);
          return;
        }
      }
      await new Promise((resolve) => setTimeout(resolve, 2000));
    }
  }

  async fetch(): Promise<void> {
    const reads = pageFirst(this.id, () => {
      // The post shows as soon as it is read; its comments take longer (votes, moderation).
      // Its reports first, so that a covered one never shows for a moment.
      const project = getProject(this.id).then((p) => this.checked.then(() => this.showSpace(p)));
      return Promise.all([project, listComments(this.id)]);
    });
    const [, comments] = await reads;
    this.comments = comments;
    this.commentsRead = true;
    this.error = undefined;
    this.keepCopy();
    await this.loadNames(authors(comments));
    this.keepCopy();
  }

  private showSpace(project: Project): void {
    [this.project, this.#held] = overHeld(project, this.#held);
    void this.loadNames([project.creator]);
  }

  private async loadNames(agents: string[]): Promise<void> {
    // Once per opening, also for names that came with the copy: people rename or leave.
    const missing = agents.filter((a, i) => !this.#asked.has(a) && agents.indexOf(a) === i);
    for (const agent of missing) this.#asked.add(agent);
    await namesAsTheyCome(missing, (agent, name) => (this.names[agent] = name));
  }

  /** This device's last copy of the page, while the fresh read runs (ADR 0160). */
  private showCopy(): void {
    const viewer = rememberedAccount();
    const copy = viewer ? readPageCopy<PostCopy>(viewer, this.id) : null;
    if (!copy?.project || untrack(() => this.project)) return;
    this.project = copy.project;
    this.comments = copy.comments;
    this.names = copy.names;
    // The copy may have been kept before every name had come.
    void this.loadNames([copy.project.creator, ...authors(copy.comments)]);
  }

  private keepCopy(): void {
    const viewer = rememberedAccount();
    const { project, comments, names } = this;
    // What was removed or covered isn't kept.
    if (!viewer || !project || this.deleted || standsIn(this.moderation.value)) return;
    savePageCopy(viewer, this.id, { project, comments: forCopy(comments), names });
  }

  /** Re-read the edits and photos (after opening, and after the author saves). */
  async readVersion(): Promise<void> {
    this.version = await spaceVersion(this.id).catch(() => this.version);
  }

  /** web's vote on the thread or post: its Support/Oppose signal. */
  async vote(next: Stance | null): Promise<void> {
    if (!requireViewer('Sign in to vote.')) throw new Error('signed out');
    // One write at a time per chain: comments and comment votes share this queue.
    await queued(() => setSignal(this.id, next));
    if (this.project) [this.project, this.#held] = withSignal(this.project, next);
    void this.fetch().catch(() => undefined);
  }

  /** web's comment vote (`direction` is the new vote); the strip rolls back if this throws. */
  async voteComment(comment: string, direction: VoteDirection): Promise<void> {
    if (!requireViewer('Sign in to vote.')) throw new Error('signed out');
    await voteComment(this.id, comment, direction);
    this.comments = mapTree(this.comments, comment, (c) => ({
      ...c,
      activeVote: direction,
      voteCount: c.voteCount - c.activeVote + direction,
    }));
  }

  /** A report or vote on a comment (ADR 0071 part b) shows at once. */
  setCommentModeration(comment: string, next: Moderation): void {
    this.comments = mapTree(this.comments, comment, (c) => ({ ...c, moderation: next }));
  }

  /** A comment shown at once, marked "Sending…", until the page reads it back. */
  private async pending(parent: string | null, body: string): Promise<void> {
    const author = await myAgent().catch(() => '');
    const draft: DiscussionComment = {
      id: `sending-${Date.now()}`,
      author,
      body: body.trim(),
      createdAt: Date.now() * 1000,
      voteCount: 0,
      activeVote: 0,
      replies: [],
      sending: true,
    };
    this.comments = parent
      ? mapTree(this.comments, parent, (c) => ({ ...c, replies: [...c.replies, draft] }))
      : [...this.comments, draft];
  }

  /** web's addComment: true once written (the composer then clears). */
  async comment(parent: string | null, body: string, photos: File[] = []): Promise<boolean> {
    if (!requireViewer('Sign in to comment.') || (!body.trim() && !photos.length)) return false;
    this.message = '';
    const shown = this.pending(parent, body);
    try {
      const id = await addComment(this.id, body, parent, photos);
      // ADR 0107: the note lists it on your profile and followers' Home.
      const answered = parent ? authorOf(this.comments, parent) : null;
      await noteComment(this.id, id, body, answered, photos.length);
      await this.fetch();
      return true;
    } catch (e) {
      await shown;
      this.comments = dropSending(this.comments);
      this.message = explain(e);
      return false;
    }
  }

  /** Save your comment's new words and photos (ADR 0151): true once written. */
  async saveEdit(body: string, photos: PhotoEdit): Promise<boolean> {
    const comment = this.editing;
    if (!comment || (!body.trim() && !photos.keep.length && !photos.add.length)) return false;
    this.message = '';
    this.editing = null;
    try {
      await editComment(this.id, comment.id, body, photos, answeredBy(this.comments, comment.id));
      await this.fetch();
      return true;
    } catch (e) {
      this.editing = comment;
      this.message = explain(e);
      return false;
    }
  }

  /** Delete the comment waiting for its confirm; `ok` false keeps it. */
  async settleDelete(ok: boolean): Promise<void> {
    const comment = this.deleting;
    this.deleting = null;
    if (!ok || !comment) return;
    this.message = '';
    try {
      await deleteMessage(this.id, comment.id);
      await unnoteComment(comment.id);
      await this.fetch();
    } catch (e) {
      this.message = explain(e);
    }
  }
}

/** The author of the comment `id` answers, if any. */
function answeredBy(list: DiscussionComment[], id: string): string | null {
  return commentPath(list, id)?.at(-2)?.author ?? null;
}

/** The comments as the kept copy holds them: a covered or removed one without its words. */
function forCopy(list: DiscussionComment[]): DiscussionComment[] {
  return dropSending(list).map((c) => ({
    ...c,
    ...(c.moderation && standsIn(c.moderation) ? { body: '', attachments: [] } : {}),
    replies: forCopy(c.replies),
  }));
}

function dropSending(list: DiscussionComment[]): DiscussionComment[] {
  return list.filter((c) => !c.sending).map((c) => ({ ...c, replies: dropSending(c.replies) }));
}
