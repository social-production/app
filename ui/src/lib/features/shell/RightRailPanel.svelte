<script lang="ts">
  import { locale, t } from '#lib/i18n/index.ts';
  import { goto } from '$app/navigation';
  import { page } from '$app/state';
  import { resolve } from '$app/paths';

  import EmptyState from '#lib/components/empty/EmptyState.svelte';
  import ToolbarIcon from '#lib/components/icons/ToolbarIcon.svelte';
  import RailCleared from '#lib/components/rail/RailCleared.svelte';
  import RailHistory from '#lib/components/rail/RailHistory.svelte';
  import RailRow from '#lib/components/rail/RailRow.svelte';
  import type { RailItem } from '#lib/domain/activityRail.ts';
  import { byRailDay } from '#lib/domain/railDays.ts';
  import { isHelpKind } from '#lib/domain/helpRail.ts';
  import { projectPageOf } from '#lib/services/notifications.ts';
  import {
    activityRail,
    dismissRailItem,
    markRailItemSeen,
    restoreAllRailItems,
    restoreRailItem,
  } from '#lib/stores/activityRail.svelte.ts';

  import RailWeek from './RailWeek.svelte';
  import '#lib/components/styles/rail.css';
  import { spaceHref } from '#lib/components/cards/spaceHref.ts';

  /**
   * Your activity (Screen Review §1, owner 2026-11-18): three tabs with counts instead of web's
   * four disclosure lists. Coming up is what you're in (web's Project Activity & Events); Votes
   * is web's Votes to cast; Requests merges help requests (yours, your sign-ups, open ones in
   * your channels and communities) and service requests you can answer (ADR 0076). History and
   * Cleared stay below.
   */
  let { onClose }: { onClose: () => void } = $props();
  const todayLine = new Date().toLocaleDateString(locale(), {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  });

  const visible = $derived(
    activityRail.items.filter((i) => !activityRail.dismissed.includes(i.id)),
  );
  const cleared = $derived(activityRail.items.filter((i) => activityRail.dismissed.includes(i.id)));
  const activities = $derived(visible.filter((i) => i.kind === 'project'));
  const days = $derived(byRailDay(activities, (i) => i.createdAt));
  const votes = $derived(visible.filter((i) => i.kind === 'vote'));
  const requests = $derived(visible.filter((i) => i.kind === 'request'));
  const help = $derived(visible.filter((i) => isHelpKind(i.kind)));
  const unseen = (item: RailItem): boolean => !activityRail.seen.includes(item.id);
  type Tab = 'coming' | 'votes' | 'requests';
  let tab = $state<Tab>('coming');
  const tabs = $derived([
    {
      id: 'coming' as Tab,
      icon: 'calendar',
      label: t('Coming up'),
      count: activities.length,
      hot: activities.some(unseen),
    },
    {
      id: 'votes' as Tab,
      icon: 'check',
      label: t('Votes'),
      count: votes.length,
      hot: votes.length > 0,
    },
    {
      id: 'requests' as Tab,
      icon: 'message',
      label: t('Requests'),
      count: help.length + requests.length,
      hot: help.some(unseen) || requests.some(unseen),
    },
  ]);

  /** web's handleOpenItem; a link into the page already open reloads it, so it opens there. */
  async function openItem(item: RailItem): Promise<void> {
    if (item.kind !== 'vote') markRailItemSeen(item.id);
    onClose();
    const id = item.projectId ?? (await projectPageOf(item.seed));
    if (!id) return;
    const path = spaceHref(item.projectMode, id);
    if (page.url.pathname === path) {
      window.location.assign(`${path}${item.query}`);
      return;
    }
    await goto(`${path}${item.query}`);
  }
</script>

<section class="rail-panel rail-tabs-panel">
  <div class="rail-head">
    <div class="rail-head-copy">
      <h2 class="rail-title">{t('My activity')}</h2>
      <p class="rail-date">{todayLine}</p>
    </div>
    <button
      type="button"
      class="rail-calendar-button"
      onclick={() => {
        onClose();
        void goto(resolve('/calendar'));
      }}><ToolbarIcon name="calendar" />{t('Calendar')}</button
    >
    <button type="button" class="rail-close" aria-label={t('Close')} onclick={onClose}>×</button>
  </div>
  <RailWeek {onClose} />
  <div class="rail-tabs" role="tablist" aria-label={t('My activity')}>
    {#each tabs as tb (tb.id)}
      <button
        type="button"
        role="tab"
        aria-selected={tab === tb.id}
        class:on={tab === tb.id}
        aria-label={tb.count > 0 ? `${tb.label}, ${tb.count}` : tb.label}
        onclick={() => (tab = tb.id)}
      >
        <!-- A segmented control, the count beside each label (calendar mockup, owner 2026-12-18). -->
        <span class="rail-tab-label">{tb.label}</span>
        {#if tb.count > 0}<span class="rail-tab-count" class:hot={tb.hot}>{tb.count}</span>{/if}
      </button>
    {/each}
  </div>

  {#if tab === 'coming'}
    <div class="rail-tab-panel" role="tabpanel">
      {#each days as group (group.day)}
        <h3 class="rail-day">{group.day}</h3>
        {#each group.items as item (item.id)}
          <RailRow
            {item}
            unseen={unseen(item)}
            rowClass=""
            dismissLabel={t('Dismiss activity card')}
            onOpen={() => openItem(item)}
            onDismiss={() => dismissRailItem(item.id)}
          />
        {/each}
      {:else}
        <EmptyState
          icon="calendar"
          title={t('No activity yet')}
          text={t('Activities and events you join show up here.')}
        />
      {/each}
    </div>
  {:else if tab === 'votes'}
    <div class="rail-tab-panel rail-section-votes" role="tabpanel">
      {#if votes.length > 0}<h3 class="rail-day">{t('Waiting for your vote')}</h3>{/if}
      {#each votes as item (item.id)}
        <RailRow
          {item}
          unseen={false}
          rowClass="vote-row"
          dismissLabel={t('Dismiss vote card')}
          onOpen={() => openItem(item)}
          onDismiss={() => dismissRailItem(item.id)}
        >
          {#snippet actions()}
            <div class="vote-row-actions">
              <button
                class="vote-action-button assess-button"
                type="button"
                onclick={() => openItem(item)}
              >
                {item.voteKindLabel === 'pull_request_merge' ? t('Record merge') : t('Assess')}
              </button>
            </div>
          {/snippet}
        </RailRow>
      {:else}
        <EmptyState
          icon="check"
          title={t('No votes waiting')}
          text={t(
            'Decisions that need your vote show up here. Once you vote, they move to History.',
          )}
        />
      {/each}
    </div>
  {:else}
    <div class="rail-tab-panel" role="tabpanel">
      <div class="rail-section-help-requests">
        {#each help as item (item.id)}
          <RailRow
            {item}
            unseen={unseen(item)}
            rowClass="help-request-row"
            dismissLabel={t('Dismiss request card')}
            onOpen={() => openItem(item)}
            onDismiss={() => dismissRailItem(item.id)}
          />
        {/each}
      </div>
      <div class="rail-section-requests">
        {#each requests as item (item.id)}
          <RailRow
            {item}
            unseen={unseen(item)}
            rowClass=""
            dismissLabel={t('Dismiss request card')}
            onOpen={() => openItem(item)}
            onDismiss={() => dismissRailItem(item.id)}
          />
        {/each}
      </div>
      {#if help.length + requests.length === 0}
        <EmptyState
          icon="message"
          title={t('No requests to answer')}
          text={t('Requests in your projects and channels show up here.')}
        />
      {/if}
    </div>
  {/if}

  {#if activityRail.history.length > 0}
    <RailHistory items={activityRail.history} onOpen={openItem} />
  {/if}

  {#if cleared.length > 0}
    <RailCleared
      items={cleared}
      onOpen={openItem}
      onRestore={restoreRailItem}
      onRestoreAll={restoreAllRailItems}
    />
  {/if}
</section>
