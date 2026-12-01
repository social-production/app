<script lang="ts">
  import { t } from '#lib/i18n/index.ts';
  import AvatarBadge from '#lib/components/icons/AvatarBadge.svelte';
  import ToolbarIcon from '#lib/components/icons/ToolbarIcon.svelte';
  import { inChat, spaceKind, type CommentActivity } from '#lib/domain/commentNotes.ts';
  import { tagRef } from '#lib/domain/scopes.ts';
  import { describeUpdate, relativeCompact } from '#lib/domain/time.ts';

  import { resolve } from '$app/paths';
  import type { ResolvedPathname } from '$app/types';

  import { commentLike } from './commentLike.ts';
  import CommentPills from './CommentPills.svelte';
  import FeedSurface from './FeedSurface.svelte';
  import SpaceGlyph from './SpaceGlyph.svelte';
  import { spaceHref } from './spaceHref.ts';

  import '#lib/components/styles/cards.css';

  /**
   * A comment in a feed (ADR 0107), as a reply thread (Comment vs Quote Cards, option D; owner,
   * 1 Dec): what it was written on sits above it with its picture, joined to the author's photo
   * by a thread line, so it never looks like a quote post's card. A comment in a project's,
   * event's or request's chat says Chat there, names whom it replied to, and opens the chat.
   */
  interface Props {
    comment: CommentActivity;
    /** The viewer wrote it (no longer shown: the row carries the name). */
    you?: boolean;
  }

  let { comment }: Props = $props();

  const space = $derived(spaceHref(comment.space.mode, comment.space.id));
  const href = $derived(
    (inChat(comment.space.mode)
      ? `${space}?tab=chat&comment=${encodeURIComponent(comment.message)}`
      : `${space}?comment=${encodeURIComponent(comment.message)}`) as ResolvedPathname,
  );
  const scope = $derived(comment.space.tag ? tagRef(comment.space.tag).label : '');
  const chat = $derived(inChat(comment.space.mode));

  // A thread's or post's comment carries the feed rows' replies · votes · share row (owner,
  // 2026-11-24).
  const voter = commentLike();
</script>

<div class="comment-activity-card thread-reply">
  <FeedSurface {href} tone="personal" accent={null}>
    <!-- eslint-disable-next-line svelte/no-navigation-without-resolve -- spaceHref resolves it -->
    <a class="comment-parent" href={space}>
      <span class="comment-parent-col">
        <span class="comment-quote-glyph"
          ><SpaceGlyph mode={comment.space.mode} seed={comment.space.seed} /></span
        >
        <span class="comment-thread-line" aria-hidden="true"></span>
      </span>
      <span class="comment-quote-copy">
        <small
          >{scope ? `${scope} · ` : ''}{spaceKind(comment.space.mode)}{#if chat}
            <span class="comment-chat-tag"><ToolbarIcon name="message" />{t('Chat')}</span
            >{/if}</small
        >
        <strong>{comment.space.title}</strong>
      </span>
    </a>
    <div class="post-row">
      <AvatarBadge name={comment.authorName} agent={comment.author} />
      <div class="post-main">
        <div class="post-head">
          <a
            class="header-name"
            href={resolve('/profile/[agent]', { agent: comment.author })}
            title={comment.authorName}>{comment.authorName}</a
          >
          <span class="feed-card-time" title={describeUpdate(comment.createdAt, null)}
            >{relativeCompact(comment.createdAt)}</span
          >
        </div>
        {#if comment.replyToName}
          <p class="comment-reply-to">
            <ToolbarIcon name="reply" />{t('Replying to')} <strong>{comment.replyToName}</strong>
          </p>
        {/if}
        <p class="comment-excerpt">{comment.excerpt}</p>
        {#if comment.counts}
          <div class="comment-activity-acts">
            <CommentPills
              score={comment.counts.score}
              mine={comment.counts.mine}
              onVote={(direction) =>
                voter
                  ? voter.vote(comment.space.id, comment.message, direction)
                  : Promise.reject(new Error('no voter'))}
              replies={comment.counts.replies}
              replyHref={href}
              sharePath={href}
              shareTitle={`${comment.authorName}: ${comment.excerpt}`}
            />
          </div>
        {:else if chat}
          <!-- eslint-disable-next-line svelte/no-navigation-without-resolve -- built from spaceHref -->
          <a class="comment-open-chat" {href}><ToolbarIcon name="message" />{t('Open in chat')}</a>
        {/if}
      </div>
    </div>
  </FeedSurface>
</div>
