<script lang="ts">
  import { untrack } from 'svelte';

  import { t } from '#lib/i18n/index.ts';
  import { NAME_COMING } from '#lib/domain/people.ts';
  import {
    COMMENT_PHOTOS_MAX,
    sortComments,
    type CommentSort,
    type DiscussionComment as Comment,
    type VoteDirection,
  } from '#lib/domain/discussions.ts';
  import type { Moderation } from '#lib/domain/moderation.ts';
  import type { ChatAttachment } from '#lib/domain/chat.ts';

  import BackButton from '#lib/components/BackButton.svelte';
  import { postPhotoSource } from '#lib/components/cards/postPhotoSource.ts';
  import {
    addPicks,
    dropPick,
    splitPicks,
    type PhotoPick,
  } from '#lib/components/photos/photoPicks.ts';

  import type { CommentMentions } from './commentMentions.ts';
  import SkeletonRows from '#lib/components/loading/SkeletonRows.svelte';
  import CommentComposer from './CommentComposer.svelte';
  import DiscussionComment from './DiscussionComment.svelte';
  import FoldedLine from '#lib/components/chat/FoldedLine.svelte';

  import '#lib/components/styles/discussion.css';

  /**
   * web's DiscussionPanel: the comment composer and the comments, top-level ones in the chosen
   * order (ADR 0070). On phones the composer is a floating bar with a back button in the
   * nav's place (ADR 0100). It is the page's only composer: Reply points it at a comment, and
   * a bar above it says whom you answer until you send or press × (Profiles and Comments
   * mockups §4).
   */
  interface Props {
    comments: Comment[];
    /** The comments are still being read. */
    loading?: boolean;
    /** The thread's or post's listing id. */
    space: string;
    names: Record<string, string>;
    sortMode: CommentSort;
    highlighted: string | null;
    embedded?: boolean;
    /** Posts (ADR 0100): Twitter-style comments, replies at the same level. Threads nest. */
    flat?: boolean;
    signedIn: boolean;
    onSignIn: (message: string) => void;
    onVote: (id: string, direction: VoteDirection) => Promise<void>;
    /** Writes a comment (`parent` null) or a reply, with up to four photos; resolves true once
     * written. */
    onComment: (parent: string | null, body: string, photos: File[]) => Promise<boolean>;
    /** Your comment being edited (ADR 0151): the composer holds its words and photos. */
    editing?: Comment | null;
    onSaveEdit?: (
      body: string,
      photos: { keep: ChatAttachment[]; add: File[] },
    ) => Promise<boolean>;
    onCancelEdit?: () => void;
    onModeration: (id: string, next: Moderation) => void;
    mentions?: CommentMentions | null;
    /** Posts: a comment opens its own view (its replies are not listed under it). */
    onOpen?: ((id: string) => void) | undefined;
    /** An opened comment: what the composer answers when no Reply was pressed. */
    parent?: { id: string; author: string } | null;
    /** People you blocked: their comments fold away until you choose Show (ADR 0133). */
    blocked?: ReadonlySet<string>;
  }

  let {
    comments,
    loading = false,
    space,
    names,
    sortMode,
    highlighted,
    embedded = false,
    flat = false,
    signedIn,
    onSignIn,
    onVote,
    onComment,
    blocked,
    onModeration,
    mentions = null,
    onOpen,
    parent = null,
    editing = null,
    onSaveEdit,
    onCancelEdit,
  }: Props = $props();

  let draft = $state('');
  let replying = $state<{ id: string; author: string } | null>(null);
  // Names may arrive after Reply is pressed.
  const answering = $derived(replying ?? parent);
  const replyName = $derived(answering ? (names[answering.author] ?? NAME_COMING) : '');
  let focus = $state(0);
  let picks = $state<PhotoPick[]>([]);
  let problem = $state('');
  const photoSource = postPhotoSource();
  const sorted = $derived(sortComments(comments, sortMode));

  async function pickPhotos(files: File[]): Promise<void> {
    const added = await addPicks(picks, files, COMMENT_PHOTOS_MAX);
    picks = added.picks;
    problem = added.problem;
  }

  function clearPicks(): void {
    picks.forEach((p) => p.file && URL.revokeObjectURL(p.url));
    picks = [];
    problem = '';
  }

  // Edit (your ⋮ menu): the composer takes the comment's words and photos; × puts back yours.
  let editingId = '';
  let saved = '';
  $effect(() => {
    const comment = editing;
    untrack(() => startEdit(comment));
  });

  function startEdit(comment: Comment | null): void {
    if ((comment?.id ?? '') === editingId) return;
    if (comment && !editingId) saved = draft;
    editingId = comment?.id ?? '';
    clearPicks();
    if (!comment) {
      draft = saved;
      return;
    }
    replying = null;
    draft = comment.body;
    picks = (comment.attachments ?? []).map((kept) => ({ url: '', kept }));
    picks.forEach((pick, i) => {
      if (!pick.kept) return;
      void photoSource.url(space, pick.kept).then(
        (url) => {
          if (picks[i]?.kept === pick.kept) picks[i] = { ...pick, url };
        },
        () => undefined,
      );
    });
    focus++;
  }

  function startReply(id: string, author: string): void {
    if (!signedIn) return onSignIn(t('Sign in to reply.'));
    if (editing) onCancelEdit?.();
    replying = { id, author };
    focus++;
    // The comment being answered goes to the top of the screen, once the keyboard is up
    // (owner, 2026-11-24).
    setTimeout(
      () =>
        document
          .getElementById(`comment-${id}`)
          ?.scrollIntoView({ block: 'start', behavior: 'smooth' }),
      350,
    );
  }

  async function submit(): Promise<void> {
    const body = draft;
    const kept = picks;
    draft = '';
    picks = [];
    problem = '';
    if (editing) {
      saved = '';
      if (!(await onSaveEdit?.(body, splitPicks(kept)))) [draft, picks] = [body, kept];
      return;
    }
    const to = answering?.id ?? null;
    replying = null;
    if (await onComment(to, body, splitPicks(kept).add))
      kept.forEach((p) => p.file && URL.revokeObjectURL(p.url));
    else [draft, picks] = [body, kept];
  }
</script>

<section class:embedded class="discussion-shell" id="comments">
  <div class="composer-card" class:replying={!!replying || !!editing}>
    {#if picks.length > 0}
      <div class="composer-picks">
        {#each picks as pick, i (pick.kept ? pick.kept.chunks.join('.') : pick.url)}
          <div class="composer-pick">
            {#if pick.url}<img src={pick.url} alt={t('Photo {n}', { n: i + 1 })} />{/if}
            <button
              type="button"
              aria-label={t('Remove photo {n}', { n: i + 1 })}
              onclick={() => (picks = dropPick(picks, i))}>×</button
            >
          </div>
        {/each}
      </div>
    {/if}
    {#if problem}<p class="composer-problem" role="alert">{problem}</p>{/if}
    {#if editing}
      <div class="reply-bar">
        <span>{t('Editing your comment')}</span>
        <button type="button" aria-label={t('Cancel edit')} onclick={() => onCancelEdit?.()}
          >×</button
        >
      </div>
    {:else if replying}
      <div class="reply-bar">
        <span>{t('Replying to')} <b>{replyName}</b></span>
        <button type="button" aria-label={t('Cancel reply')} onclick={() => (replying = null)}
          >×</button
        >
      </div>
    {/if}
    {#if !editing}<BackButton />{/if}
    <CommentComposer
      bind:value={draft}
      placeholder={editing
        ? t('Edit your comment')
        : answering
          ? t('Reply to {name}', { name: replyName })
          : t('Add a comment')}
      submitLabel={editing ? t('Save') : answering ? t('Post reply') : t('Post comment')}
      photos={{
        count: picks.length,
        max: COMMENT_PHOTOS_MAX,
        onPick: (files) => void pickPhotos(files),
      }}
      {focus}
      {signedIn}
      {onSignIn}
      mentionSearch={mentions?.search}
      onSubmit={() => void submit()}
    />
  </div>

  <div class="stack">
    {#if loading && comments.length === 0}<SkeletonRows kind="row" count={2} />{/if}
    {#each sorted as comment (comment.id)}
      <FoldedLine
        folded={!!blocked?.has(comment.author)}
        label={t('1 comment from someone you blocked')}
      >
        <DiscussionComment
          {comment}
          {space}
          {names}
          {highlighted}
          {embedded}
          {flat}
          replyTarget={replying?.id ?? null}
          {onVote}
          onReply={startReply}
          {onModeration}
          {mentions}
          {onOpen}
        />
      </FoldedLine>
    {/each}
  </div>
</section>
