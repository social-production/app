<script lang="ts">
  import { msg, t } from '#lib/i18n/index.ts';
  import { isCovered } from '#lib/domain/moderation.ts';
  import SkeletonDetail from '#lib/components/loading/SkeletonDetail.svelte';
  import LoadingLine from '#lib/components/loading/LoadingLine.svelte';
  import FeedSurface from '#lib/components/cards/FeedSurface.svelte';
  import { MentionSource } from '#lib/components/chat/mentionSource.svelte.ts';
  import DiscussionPanel from '#lib/components/discussion/DiscussionPanel.svelte';
  import { provideCommentActions } from '#lib/components/discussion/commentActions.ts';
  import ConfirmDialog from '#lib/components/overlay/ConfirmDialog.svelte';
  import { commentPath, type DiscussionComment as Comment } from '#lib/domain/discussions.ts';
  import CoveredPage from '#lib/components/moderation/CoveredPage.svelte';
  import RemovedNote from '#lib/components/moderation/RemovedNote.svelte';
  import { modeAccent } from '#lib/domain/projects.ts';
  import { mentionPool } from '#lib/services/messages.ts';
  import { myAgent } from '#lib/services/people.ts';
  import { explain } from '#lib/services/errors.ts';
  import { deleteSpace } from '#lib/services/spaceEdits.ts';
  import { requireViewer } from '#lib/stores/authNotice.svelte.ts';
  import { connection } from '#lib/stores/connection.svelte.ts';
  import { onReturn } from '#lib/stores/returns.ts';

  import { goto } from '$app/navigation';
  import { resolve } from '$app/paths';
  import { page } from '$app/state';

  import { DiscussionState } from './discussionState.svelte.ts';
  import EditSpace from './EditSpace.svelte';
  import PostCommentView from './PostCommentView.svelte';
  import PostHeader from './PostHeader.svelte';
  import ThreadOverview from './ThreadOverview.svelte';

  import '#lib/components/styles/discussion.css';

  /**
   * web's ThreadDetailPage and PostDetailPage (ADR 0070): one surface with the item on top and
   * its comments below. The page is re-created per id, so reading `id` once is intended.
   */
  let { id, kind }: { id: string; kind: 'thread' | 'post' } = $props();

  // svelte-ignore state_referenced_locally
  const state = new DiscussionState(id);

  /** web's readCommentTarget: `#comment-<id>` or `?comment=<id>`. */
  const hash = page.url.hash;
  const highlighted = hash.startsWith('#comment-')
    ? hash.slice('#comment-'.length) || null
    : page.url.searchParams.get('comment');

  $effect(() => {
    void state.open();
  });
  $effect(() => onReturn(() => void state.fetch().catch(() => undefined)));

  /** Delete your post or thread (ADR 0151), then go to your profile. */
  async function settleSpaceDelete(ok: boolean): Promise<void> {
    state.deletingSpace = false;
    if (!ok) return;
    try {
      await deleteSpace(id);
      state.deleted = true;
      const agent = await myAgent();
      void goto(resolve('/profile/[agent]', { agent }), { replaceState: true });
    } catch (e) {
      state.message = explain(e);
    }
  }

  // Your own comments' Edit and Delete (ADR 0151).
  provideCommentActions({
    edit: (comment) => (state.editing = comment),
    remove: (comment) => (state.deleting = comment),
  });

  // Posts: a comment opens as its own view, `?reply=<id>` (owner, 2026-11-24); Back returns.
  // A link to a reply (a notification, a profile) opens the comment it answers.
  const linkedParent = $derived.by(() => {
    const path = highlighted ? commentPath(state.comments, highlighted) : null;
    return path && path.length > 1 ? (path.at(-2)?.id ?? null) : null;
  });
  const opened = $derived(
    kind === 'post' ? (page.url.searchParams.get('reply') ?? linkedParent) : null,
  );
  function openComment(comment: string): void {
    void goto(`${resolve('/posts/[id]', { id })}?reply=${encodeURIComponent(comment)}`);
  }

  // web's comment @mentions: people in this discussion come first (as in project chats).
  let me = ''; // read when a search runs, so it needn't be reactive
  const signedIn = $derived(connection.current.status === 'connected');
  const mentions = new MentionSource(
    () => mentionPool(),
    () => ({ me, agents: Object.keys(state.names), names: state.names }),
  );

  const bodies = (list: Comment[]): string[] => list.flatMap((c) => [c.body, ...bodies(c.replies)]);

  $effect(() => {
    if (signedIn) void myAgent().then((agent) => (me = agent));
  });

  $effect(() => {
    if (signedIn) mentions.watch(bodies(state.comments));
  });
</script>

<div class="discussion-page">
  <section class="page">
    {#if state.moderation.value.state === 'removed'}
      <RemovedNote moderation={state.moderation.value} />
    {:else if isCovered(state.moderation.value)}
      <CoveredPage
        {id}
        itemLabel={kind === 'post' ? msg('post') : msg('thread')}
        state={state.moderation}
        by={state.project?.creator}
      />
    {:else if state.error && !state.project}
      <p class="tab-loading">{state.error}</p>
    {:else if state.deleted}
      <p class="tab-loading space-deleted">
        {kind === 'post' ? t('This post was deleted.') : t('This thread was deleted.')}
      </p>
    {:else if !state.project?.charter}
      <LoadingLine /><SkeletonDetail tabs={false} dock={false} />
    {:else}
      <FeedSurface
        tone={kind === 'post' ? 'personal' : 'public'}
        accent={modeAccent(kind)}
        clampExcerpts={false}
      >
        {#if kind === 'thread'}
          <ThreadOverview {state} />
        {:else}
          <PostHeader {state} above={!!opened} />
        {/if}
        {#if state.message}<p class="status-note" role="alert">{state.message}</p>{/if}
        {#if opened}
          <PostCommentView
            {state}
            space={id}
            focus={opened}
            {highlighted}
            {signedIn}
            mentions={signedIn ? mentions : null}
            onSignIn={(message) => requireViewer(message)}
            onOpen={openComment}
          />
        {:else}
          <DiscussionPanel
            comments={state.comments}
            loading={!state.commentsRead}
            space={id}
            names={state.names}
            sortMode={state.sortMode}
            {highlighted}
            embedded
            flat={kind === 'post'}
            {signedIn}
            mentions={signedIn ? mentions : null}
            onSignIn={(message) => requireViewer(message)}
            onVote={(c, d) => state.voteComment(c, d)}
            onComment={(parent, body, photos) => state.comment(parent, body, photos)}
            editing={state.editing}
            onSaveEdit={(body, photos) => state.saveEdit(body, photos)}
            onCancelEdit={() => (state.editing = null)}
            onModeration={(c, next) => state.setCommentModeration(c, next)}
            onOpen={kind === 'post' ? openComment : undefined}
            blocked={state.blocked}
          />
        {/if}
      </FeedSurface>
    {/if}
  </section>
</div>

{#if state.editingSpace}
  <EditSpace discussion={state} {kind} onClose={() => (state.editingSpace = false)} />
{/if}

<ConfirmDialog
  open={state.deletingSpace}
  title={kind === 'post' ? t('Delete this post?') : t('Delete this thread?')}
  body={t(
    "It leaves every feed and your profile, with its photos and comments. This can't be undone.",
  )}
  confirmLabel={t('Delete')}
  danger
  onSettle={(ok) => void settleSpaceDelete(ok)}
/>

<ConfirmDialog
  open={state.deleting !== null}
  title={t('Delete this comment?')}
  body={t('It is removed for everyone. Replies to it stay, under "Comment deleted".')}
  confirmLabel={t('Delete')}
  danger
  onSettle={(ok) => void state.settleDelete(ok)}
/>
