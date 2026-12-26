<script lang="ts">
  import { plural, t } from '#lib/i18n/index.ts';
  import SkeletonRows from '#lib/components/loading/SkeletonRows.svelte';
  import { untrack } from 'svelte';

  import SurfaceIcon from '#lib/components/icons/SurfaceIcon.svelte';
  import OverlaySheet from '#lib/components/overlay/OverlaySheet.svelte';
  import { explain } from '#lib/services/errors.ts';
  import { joinProject } from '#lib/services/projects.ts';
  import { listScopes, myScopes as loadMyScopes } from '#lib/services/scopes.ts';
  import { requireViewer } from '#lib/stores/authNotice.svelte.ts';
  import { myScopes, showMyScopes } from '#lib/stores/myScopes.svelte.ts';

  import { resolve } from '$app/paths';
  import type { Scope, ScopeKind } from '#lib/domain/scopes.ts';

  import { scopeHref, withPictures } from './myScopesLoop.ts';

  import '#lib/components/styles/scopes.css';

  /** web's ScopeDiscoverSheet (left rail "Discover"), as drawn (Plan, Phase and Feedback
   * Screens, 6): a pill search field, a segmented filter, rows with the kind, members and a
   * Join pill, and an offer to start one. The private communities you're in are added from
   * your own (nothing lists them). */
  interface Props {
    open: boolean;
    /** Words typed into the rail's field. */
    initialQuery?: string;
    onClose: () => void;
    /** Called after a row is chosen (closes the phone rails). */
    onNavigate: () => void;
  }

  let { open, initialQuery = '', onClose, onNavigate }: Props = $props();

  type DiscoverFilter = 'all' | ScopeKind;

  const filters: { value: DiscoverFilter; label: string }[] = [
    { value: 'all', label: t('All') },
    { value: 'channel', label: t('Channels') },
    { value: 'community', label: t('Communities') },
  ];

  let query = $state('');
  let activeFilter = $state<DiscoverFilter>('all');
  let scopes = $state<Scope[]>([]);
  let loading = $state(false);
  let loadError = $state('');
  let requestId = 0;

  // Opening starts from the rail's words, if any.
  $effect(() => {
    if (open) query = untrack(() => initialQuery);
  });

  $effect(() => {
    if (!open) {
      query = '';
      activeFilter = 'all';
      return;
    }
    const needle = query.trim();
    const timer = setTimeout(() => void load(needle), needle ? 180 : 0);
    return () => clearTimeout(timer);
  });

  async function load(needle: string): Promise<void> {
    const current = ++requestId;
    if (scopes.length === 0) loading = true;
    loadError = '';
    try {
      const found = await withPictures(await listScopes(needle, 200));
      if (current === requestId) scopes = found;
    } catch {
      if (current === requestId) loadError = t('Could not load channels and communities.');
    } finally {
      if (current === requestId) loading = false;
    }
  }

  const joined = $derived(
    new Set([...myScopes.channels, ...myScopes.communities].map((s) => s.id)),
  );
  const needle = $derived(query.trim().toLowerCase());
  const listed = $derived([...scopes, ...myScopes.communities.filter((s) => s.isPrivate)]);
  // web lists channels then communities, or both by member count under "All".
  const filtered = $derived(
    (activeFilter === 'all'
      ? [...listed].sort((a, b) => b.members - a.members)
      : listed.filter((s) => s.kind === activeFilter)
    ).filter((s) => !needle || s.handle.toLowerCase().includes(needle) || s.slug.includes(needle)),
  );
  const emptyNoun = $derived(
    activeFilter === 'channel'
      ? t('channels')
      : activeFilter === 'community'
        ? t('communities')
        : t('channels or communities'),
  );

  const memberLabel = (count: number): string => `${plural(count, '{n} member', '{n} members')}`;

  let joining = $state<string | null>(null);
  let joinError = $state('');

  /** Join from the list (Plan, Phase and Feedback Screens, 6); the rail then lists it. */
  async function join(scope: Scope): Promise<void> {
    if (!requireViewer(t('Sign in to join {handle}.', { handle: scope.handle }))) return;
    joining = scope.id;
    joinError = '';
    try {
      await joinProject(scope.id, true);
      showMyScopes(await loadMyScopes().catch(() => []));
      window.dispatchEvent(new CustomEvent('sp:joined'));
    } catch (e) {
      joinError = explain(e);
    } finally {
      joining = null;
    }
  }

  function choose(): void {
    onNavigate();
    onClose();
  }
</script>

<OverlaySheet {open} title={t('Discover')} rootClass="scope-discover" {onClose}>
  {#snippet toolbar()}
    <div class="discover-top">
      <label class="discover-field">
        <svg aria-hidden="true" viewBox="0 0 24 24"
          ><circle cx="11" cy="11" r="6" /><path d="m20 20-4.5-4.5" /></svg
        >
        <span class="sr-only">{t('Search {things}', { things: emptyNoun })}</span>
        <input
          id="scope-discover-search"
          bind:value={query}
          placeholder={t('Find channels and communities')}
          type="search"
        />
      </label>
      <div class="discover-seg" role="radiogroup" aria-label={t('Filter channels and communities')}>
        {#each filters as filter (filter.value)}
          <button
            role="radio"
            aria-checked={activeFilter === filter.value}
            class:on={activeFilter === filter.value}
            type="button"
            onclick={() => (activeFilter = filter.value)}>{t(filter.label)}</button
          >
        {/each}
      </div>
    </div>
  {/snippet}

  <div class="scope-list">
    {#if loading}
      <SkeletonRows count={4} kind="row" />
    {:else if loadError}
      <p class="empty-row">{loadError}</p>
    {:else if filtered.length === 0}
      <p class="empty-row">
        {query.trim() ? t('No matches.') : t('No {things} yet.', { things: emptyNoun })}
      </p>
    {:else}
      {#if !needle}<p class="discover-label">{t('Most members')}</p>{/if}
      {#each filtered as scope (scope.id)}
        {@const isJoined = joined.has(scope.id)}
        <div class="scope-row">
          <a class="scope-row-link" href={scopeHref(scope)} onclick={choose}>
            <span class="scope-icon" data-kind={scope.kind}>
              {#if scope.pictureUrl}<img
                  class="discover-picture"
                  src={scope.pictureUrl}
                  alt=""
                />{:else if scope.kind === 'channel'}#{:else}<SurfaceIcon
                  icon="community"
                  size="sm"
                />{/if}
            </span>
            <span class="scope-copy">
              <strong>{scope.handle}</strong>
              <span class="scope-meta"
                >{scope.kind === 'channel' ? t('Channel') : t('Community')} · {t(
                  memberLabel(scope.members),
                )}{#if scope.isPrivate}
                  {t('· Private')}{/if}</span
              >
            </span>
          </a>
          <button
            class="scope-join"
            class:joined={isJoined}
            type="button"
            disabled={isJoined || joining === scope.id}
            aria-label={isJoined
              ? t('Joined {name}', { name: scope.handle })
              : t('Join {name}', { name: scope.handle })}
            onclick={() => void join(scope)}
            >{isJoined ? t('Joined') : joining === scope.id ? t('Joining…') : t('Join')}</button
          >
        </div>
      {/each}
    {/if}
    {#if needle}
      {@const name = query.trim()}
      {@const named = `?name=${encodeURIComponent(name)}`}
      {#if activeFilter !== 'community'}
        <a class="discover-start" href={`${resolve('/create/channel')}${named}`} onclick={choose}>
          <span class="scope-icon">+</span>
          <span class="scope-copy">
            <strong>{t('Create the channel “{name}”', { name })}</strong>
            <span class="scope-meta">{t('A topic people follow and post in')}</span>
          </span>
        </a>
      {/if}
      {#if activeFilter !== 'channel'}
        <a class="discover-start" href={`${resolve('/create/community')}${named}`} onclick={choose}>
          <span class="scope-icon">+</span>
          <span class="scope-copy">
            <strong>{t('Create the community “{name}”', { name })}</strong>
            <span class="scope-meta">{t('People who belong together')}</span>
          </span>
        </a>
      {/if}
    {/if}
    {#if joinError}<p class="empty-row" role="alert">{joinError}</p>{/if}
  </div>
</OverlaySheet>
