<script lang="ts">
  import { msg, t } from '#lib/i18n/index.ts';
  import { resolve } from '$app/paths';
  import AnswerPair from '#lib/components/governance/AnswerPair.svelte';
  import AvatarBadge from '#lib/components/icons/AvatarBadge.svelte';
  import PersonName from '#lib/components/people/PersonName.svelte';
  import type { NotificationItem } from '#lib/domain/notifications.ts';
  import KindGlyph from '#lib/components/icons/KindGlyph.svelte';
  import { kindColor, kindOf, type Kind } from '#lib/domain/kindGlyphs.ts';

  import SurfaceIcon from '#lib/components/icons/SurfaceIcon.svelte';
  import { relativeCompact } from '#lib/domain/time.ts';

  import '#lib/components/styles/notifications.css';

  /** web's inbox NotificationCard as drawn (Remaining Screens §2): a round type icon (a face
   * for people), one bold line, the time at the right and a green dot while unread; tapping
   * the dot marks it read, tapping the row opens it. */
  interface Props {
    item: NotificationItem;
    /** `NAME_COMING` while it is read. */
    actorName: string;
    onRead: () => void;
    onActivate: () => void;
    /** Follow requests nobody answered yet: Decline / Accept (ADR 0190). */
    deciding?: boolean;
    onDecide?: ((accept: boolean) => void) | undefined;
  }

  let { item, actorName, onRead, onActivate, deciding = false, onDecide }: Props = $props();

  const social = $derived(item.subject === 'profile');
  const subject = $derived(
    item.subject === 'account'
      ? msg('Account')
      : item.subject === 'thread' || item.projectMode === 'thread'
        ? msg('Thread')
        : item.projectMode === 'post'
          ? msg('Post')
          : item.projectMode === 'event'
            ? msg('Event')
            : item.projectMode === 'help-request'
              ? msg('Request')
              : t('Project'),
  );
  /** The map pins' and feed cards' symbol and colour for what the notice is about. */
  const kind = $derived<Kind>(
    subject === 'Thread'
      ? 'thread'
      : subject === 'Post'
        ? 'post'
        : subject === 'Event'
          ? 'event'
          : subject === 'Request'
            ? 'request'
            : kindOf(item.projectMode),
  );

  function handleCardClick(event: MouseEvent): void {
    if ((event.target as HTMLElement).closest('a, button')) return;
    onActivate();
  }

  function handleCardKeydown(event: KeyboardEvent): void {
    if (event.key !== 'Enter' && event.key !== ' ') return;
    event.preventDefault();
    onActivate();
  }
</script>

<div
  class:unread={item.isUnread}
  class:social
  class="notification-card notification-row"
  onclick={handleCardClick}
  onkeydown={handleCardKeydown}
  role="link"
  tabindex="0"
>
  {#if social}
    <a
      class="note-icon"
      href={resolve('/profile/[agent]', { agent: item.actor })}
      aria-label={actorName}><AvatarBadge size="md" name={actorName} avatar={null} /></a
    >
  {:else}
    <span
      class="note-icon"
      class:kind-tile={subject !== 'Account'}
      style={`--note-accent: ${kindColor(kind)}`}
      aria-hidden="true"
    >
      {#if subject === 'Account'}
        <SurfaceIcon icon="user" size="md" />
      {:else}
        <KindGlyph {kind} size={20} />
      {/if}
    </span>
  {/if}
  <div class="note-copy">
    <p class="title-text">
      {#if item.lead}{t(item.lead)}{:else if social}<a
          href={resolve('/profile/[agent]', { agent: item.actor })}
          ><PersonName name={actorName} /></a
        >
        {item.body}{:else}{item.title}{/if}
    </p>
    {#if item.lead && item.body}
      <p class="body excerpt">{item.body}</p>
    {:else if !item.lead && !social && item.body}
      <p class="body">{item.body}</p>
    {/if}
    {#if !social && item.actor}<p class="note-by">
        {t(subject)} · <PersonName name={actorName} />
      </p>{/if}
    {#if item.kind === 'follow-request' && onDecide}
      <div class="note-actions">
        <AnswerPair
          kind="person"
          no={t('Decline')}
          yes={t('Accept')}
          disabled={deciding}
          label={actorName}
          onAnswer={onDecide}
        />
      </div>
    {/if}
  </div>
  <div class="note-end">
    <span class="note-time">{relativeCompact(item.createdAt)}</span>
    {#if item.isUnread}
      <button
        class="unread-dot"
        type="button"
        aria-label={t('Mark read')}
        title={t('Mark read')}
        onclick={onRead}
      ></button>
    {/if}
  </div>
</div>
