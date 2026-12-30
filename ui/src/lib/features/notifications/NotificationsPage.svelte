<script lang="ts">
  import { t } from '#lib/i18n/index.ts';
  import Loading from '#lib/components/loading/Loading.svelte';
  import EmptyState from '#lib/components/empty/EmptyState.svelte';
  import { untrack } from 'svelte';

  import { goto } from '$app/navigation';
  import { resolve } from '$app/paths';
  import NotificationCard from '#lib/components/cards/NotificationCard.svelte';
  import { accepted, type NotificationItem } from '#lib/domain/notifications.ts';
  import { explain } from '#lib/services/errors.ts';
  import { decideFollow } from '#lib/services/follows.ts';
  import {
    markAllNotificationsRead,
    markNotificationRead,
    myNotifications,
    projectPageOf,
  } from '#lib/services/notifications.ts';
  import { nameIn } from '#lib/domain/people.ts';
  import { namesFor } from '#lib/services/names.ts';
  import {
    notifications,
    notificationsOff,
    showKeptNotifications,
    showNotifications,
  } from '#lib/stores/notifications.svelte.ts';
  import { pageGate } from '#lib/stores/pageGate.svelte.ts';
  import { onReturn } from '#lib/stores/returns.ts';

  import '#lib/components/styles/messages.css';
  import '#lib/components/styles/notifications.css';
  import { spaceHref } from '#lib/components/cards/spaceHref.ts';

  /** web's NotificationsPage: the list, newest first, with "Mark all read". */
  let names = $state<Record<string, string>>({});
  let opening = $state('');
  let deciding = $state('');

  let error = $state('');
  let loaded = $state(false);
  /** Older ones are still being read, below the first screenful. */
  let more = $state(false);

  // The last list this device had shows whole at once; the fresh one replaces it in one go.
  // With none, the page waits for it (ADR 0205).
  $effect(() =>
    untrack(() => {
      showKeptNotifications();
      if (notifications.items.length === 0) return void refresh();
      void nameAll(notifications.items);
      return pageGate.whenWhole(() => void refresh());
    }),
  );
  $effect(() => onReturn(refresh));

  async function refresh(): Promise<void> {
    try {
      const { items, since } = await myNotifications(notificationsOff.categories, true);
      await nameAll(items);
      // The older ones on screen stay until they are read again.
      showNotifications([...items, ...notifications.items.filter((n) => n.createdAt < since)]);
      error = '';
      more = since > 0;
      if (more) pageGate.whenWhole(() => void readOlder());
    } catch (e) {
      error = explain(e);
    }
    loaded = true;
  }

  async function readOlder(): Promise<void> {
    try {
      const { items } = await myNotifications(notificationsOff.categories);
      await nameAll(items);
      showNotifications(items);
    } catch {
      // The bell's next round brings them.
    }
    more = false;
  }

  const nameAll = (items: NotificationItem[]): Promise<void> =>
    namesFor(
      items.map((n) => n.actor).filter((a) => a && !names[a]),
      (agent, name) => (names[agent] = name),
    );
  // The bell's own rounds show here too, with new people in them.
  $effect(() => {
    const items = notifications.items;
    untrack(() => void nameAll(items));
  });

  /** web's "Mark read" (also when a card is opened). */
  async function read(item: NotificationItem): Promise<void> {
    if (!item.isUnread) return;
    await markNotificationRead(item, notifications.items);
    showNotifications(
      notifications.items.map((n) => (n.id === item.id ? { ...n, isUnread: false } : n)),
    );
  }

  async function readAll(): Promise<void> {
    await markAllNotificationsRead(notifications.items);
    showNotifications(notifications.items.map((n) => ({ ...n, isUnread: false })));
  }

  /** web's follow-request card actions: decide, then read the card and show it as answered. */
  async function decide(item: NotificationItem, accept: boolean): Promise<void> {
    deciding = item.id;
    try {
      await decideFollow(item.actor, accept);
      await read(item);
      showNotifications(
        notifications.items.flatMap((n) => (n.id !== item.id ? [n] : accept ? [accepted(n)] : [])),
      );
    } catch (e) {
      error = explain(e);
    } finally {
      deciding = '';
    }
  }

  /** web's activateNotification: read it, then open the project where it happened. */
  async function activate(item: NotificationItem): Promise<void> {
    if (opening) return;
    opening = item.id;
    try {
      await read(item);
      if (item.subject === 'invites') {
        await goto(resolve('/invites'));
        return;
      }
      if (item.subject === 'profile') {
        await goto(resolve('/profile/[agent]', { agent: item.actor }));
        return;
      }
      const t = item.target;
      if (t && 'profile' in t) {
        await goto(resolve('/profile/[agent]', { agent: t.profile }));
        return;
      }
      if (t && 'urgent' in t) {
        await goto(resolve('/urgent'));
        return;
      }
      if (t && 'home' in t) {
        await goto(resolve('/'));
        return;
      }
      if (t && 'conversation' in t) {
        await goto(`${resolve('/messages')}?conversation=${encodeURIComponent(t.conversation)}`);
        return;
      }
      if (t && 'request' in t) {
        const page = spaceHref('personal-service', t.request.project);
        await goto(`${page}?request=${encodeURIComponent(t.request.id)}`);
        return;
      }
      if (t && 'space' in t) {
        await goto(spaceHref(item.projectMode, t.space));
        return;
      }
      const id = await projectPageOf(item.seed);
      if (!id) return;
      const page = spaceHref(item.projectMode, id);
      const query = !t
        ? ''
        : 'tab' in t
          ? `?tab=chat&comment=${encodeURIComponent(t.comment)}`
          : 'activity' in t
            ? `?activity=${encodeURIComponent(t.activity)}`
            : `?open=vote&voteKind=${t.voteKind ?? 'phase_change'}&voteTarget=${encodeURIComponent(t.voteTarget)}`;
      await goto(`${page}${query}`);
    } finally {
      opening = '';
    }
  }
</script>

<section class="page notifications-page">
  <header class="page-header">
    <div class="copy">
      <h1>{t('Notifications')}</h1>
      <p>{t('Project activity and event invites from your network.')}</p>
    </div>
    <div class="actions">
      <button class="secondary-button" type="button" onclick={readAll}>{t('Mark all read')}</button>
    </div>
  </header>

  {#if error}
    <p class="error-note">{error}</p>
  {/if}

  {#if !loaded && notifications.items.length === 0}
    <Loading />
  {:else if !error && notifications.items.length === 0}
    <EmptyState
      icon="bell"
      title={t('No notifications yet')}
      text={t('Votes, replies, roles and invites from your projects show up here.')}
    />
  {/if}

  <div class="stack">
    {#each notifications.items as item (item.id)}
      <NotificationCard
        {item}
        actorName={nameIn(names, item.actor)}
        onRead={() => read(item)}
        onActivate={() => activate(item)}
        deciding={deciding === item.id}
        onDecide={(accept) => decide(item, accept)}
      />
    {/each}
  </div>
  {#if more && loaded}<Loading />{/if}
</section>
