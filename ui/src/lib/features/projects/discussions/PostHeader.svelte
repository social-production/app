<script lang="ts">
  import PostPhotos from '#lib/components/cards/PostPhotos.svelte';
  import LinkedPostBody from '#lib/components/cards/LinkedPostBody.svelte';
  import AvatarBadge from '#lib/components/icons/AvatarBadge.svelte';
  import ReportControl from '#lib/components/moderation/ReportControl.svelte';
  import RestrictionNotice from '#lib/components/moderation/RestrictionNotice.svelte';
  import PersonName from '#lib/components/people/PersonName.svelte';
  import { isHidden } from '#lib/domain/moderation.ts';
  import { NAME_COMING } from '#lib/domain/people.ts';
  import { postedAt } from '#lib/domain/time.ts';
  import { msg, t } from '#lib/i18n/index.ts';

  import { resolve } from '$app/paths';

  import DiscussionActions from './DiscussionActions.svelte';
  import type { DiscussionState } from './discussionState.svelte.ts';

  /**
   * web's PostDetailPage header, laid out as the feed's post row opened up (ADR 0100): the
   * author and when they posted, with web's ⋮ report menu (ADR 0071), the body, and the soft
   * action pills (votes, comments, Share) above the comments' heading and Sort.
   */
  // `above`: a comment of this post is open below it, so the post leads into it on a line
  // and the post's own comments heading gives way (owner, 2026-11-24).
  let { state, above = false }: { state: DiscussionState; above?: boolean } = $props();

  const project = $derived(state.project);
  const charter = $derived(state.project?.charter);
  const name = $derived(project ? (state.names[project.creator] ?? NAME_COMING) : NAME_COMING);
</script>

{#if project && charter}
  <section class="item-head post-head-detail" class:post-above={above}>
    <div class="item-author">
      <AvatarBadge {name} agent={project.creator} />
      <div class="item-author-text">
        <a
          class="name header-name"
          href={resolve('/profile/[agent]', { agent: project.creator })}
          title={name}><PersonName {name} /></a
        >
        <span class="item-when"
          >{postedAt(project.createdAt)}{#if state.version?.editedAt}<span class="space-edited"
              >{` · ${t('Edited')}`}</span
            >{/if}</span
        >
      </div>
      <ReportControl
        id={state.id}
        itemLabel={msg('post')}
        moderation={state.moderation.value}
        owner={project.creator}
        owned={[
          { label: t('Edit post'), run: () => (state.editingSpace = true) },
          {
            label: t('Delete post'),
            danger: true,
            run: () => (state.deletingSpace = true),
          },
        ]}
        copyUrl={`${location.origin}${location.pathname}`}
        onChange={(next) => state.moderation.set(next)}
      />
    </div>

    <RestrictionNotice active={isHidden(state.moderation.value)}>
      <LinkedPostBody body={state.version?.text ?? charter.description} variant="detail" />
      <PostPhotos post={state.id} open attachments={state.version?.photos ?? null} />
    </RestrictionNotice>

    <DiscussionActions {state} kind="post" title={t("{name}'s post", { name })} head={!above} />
  </section>
{/if}
