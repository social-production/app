<script lang="ts">
  import { locale, plural, t } from '#lib/i18n/index.ts';
  import type { Snippet } from 'svelte';

  import IconPopoverMenu from '#lib/components/IconPopoverMenu.svelte';
  import NetworkVoteSheet from '#lib/components/board/NetworkVoteSheet.svelte';
  import ConfirmDialog from '#lib/components/overlay/ConfirmDialog.svelte';
  import AvatarBadge from '#lib/components/icons/AvatarBadge.svelte';
  import SurfaceIcon from '#lib/components/icons/SurfaceIcon.svelte';
  import ToolbarIcon from '#lib/components/icons/ToolbarIcon.svelte';
  import type { Board } from '#lib/domain/board.ts';
  import type { Person } from '#lib/domain/people.ts';
  import type { ScopeKind } from '#lib/domain/scopes.ts';

  import type { ScopeArt } from './scopeArt.svelte.ts';
  import type { ScopeState } from './scopeState.svelte.ts';

  /**
   * A channel's, community's or the Platform's header (Remaining Screens, 3; Channel Pictures
   * mockups §1), the same shape as a profile: a soft band, the mark (a rounded square), the
   * name large with a chip (Channel, Community or Private), "N members" and who decides in an
   * organizer-run community, the description, then pill buttons with words and the pencil.
   */
  interface Props {
    s: ScopeState;
    /** Its picture and cover (ADR 0109); the band and mark show until there are some. */
    art: ScopeArt;
    kind: ScopeKind;
    /** Decisions waiting for this viewer's vote. */
    waiting: number;
    invitePanel: Snippet;
    membersOpen: boolean;
    inviteOpen: boolean;
    settingsOpen: boolean;
    boardOpen: boolean;
    /** The Platform's moderator board: its faces and the weekly active count (ADR 0095). */
    board?: Board | null;
    people?: Record<string, Person>;
    onVotes: () => void;
    /** Under the description: #platform's Source code line (ADR 0126). */
    below?: Snippet | undefined;
  }

  let {
    s,
    art,
    kind,
    waiting,
    invitePanel,
    membersOpen = $bindable(),
    inviteOpen = $bindable(),
    settingsOpen = $bindable(),
    boardOpen = $bindable(),
    board = null,
    people = {},
    onVotes,
    below,
  }: Props = $props();

  const scope = $derived(s.scope);
  const joined = $derived(!!s.project?.amMember);
  const count = $derived(s.project?.members.length ?? scope?.members ?? 0);
  const pending = $derived(s.joining || (!s.project && !!scope?.id));
  const typeName = $derived(kind === 'channel' ? t('Channel') : t('Community'));
  const organized = $derived(s.project?.governance === 'organizer_controlled');
  // The Platform counts people active in the seven days before now (what its votes are sized
  // from; ADR 0121), not members (Platform and Moderators mockups §1).
  const sub = $derived.by(() => {
    if (!s.platform) {
      const members = `${plural(count, '{n} member', '{n} members')}`;
      return organized ? `${members} · ${t('organizers decide')}` : members;
    }
    const n = board?.weeklyActive;
    if (n === undefined) return t('The whole network');
    return n === 0
      ? t('Nobody active in the last 7 days')
      : t('{n} active in the last 7 days', { n: n.toLocaleString(locale()) });
  });
  let networkOpen = $state(false);
  let leaving = $state(false);
  const faces = $derived((board?.moderators ?? []).slice(0, 3));
  const more = $derived(Math.max(0, (board?.moderators.length ?? 0) - 3));
</script>

{#if scope}
  <section class="scope-header scope-hero">
    <div
      class="scope-cover"
      aria-hidden="true"
      data-cover={s.project?.charter?.cover ?? ''}
      style={art.coverUrl ? `background-image: url(${art.coverUrl})` : undefined}
    ></div>
    <div class="scope-hero-body">
      <span class="scope-avatar" aria-hidden="true">
        {#if art.pictureUrl}<img src={art.pictureUrl} alt="" />{:else if s.platform}<ToolbarIcon
            name="globe"
          />{:else if kind === 'channel'}#{:else}<SurfaceIcon icon={kind} size="md" />{/if}
      </span>
      <div class="scope-hero-title">
        <h1>
          {s.platform ? t('Platform') : scope.handle}
          {#if s.platform}<span class="scope-kind-chip">{t('Whole network')}</span>{/if}
          {#if !s.platform}<span class="scope-kind-chip"
              >{scope.isPrivate ? t('Private') : typeName}</span
            >{/if}
        </h1>
        <p class="scope-hero-sub">{sub}</p>
      </div>
      <div class="scope-intro-prose">
        <p>{s.project?.charter?.description ?? scope.description}</p>
        {@render below?.()}
      </div>
      <div class="action-row">
        {#if scope.isPrivate && !joined}
          <IconPopoverMenu
            open={inviteOpen}
            active={inviteOpen}
            chip
            ariaLabel={`${t('Join {name} with invite', { name: scope.handle })}, ${plural(count, '{n} member', '{n} members')}`}
            menuLabel={t('Join with invite')}
            minWidth={300}
            onOpenChange={(o) => (inviteOpen = o)}
          >
            {#snippet icon()}
              <ToolbarIcon name="person-plus" />
              <span>{t('Join with invite')}</span>
            {/snippet}
            {@render invitePanel()}
          </IconPopoverMenu>
        {:else}
          <button
            id="participation-join"
            aria-label={joined
              ? t('Leave {name}', { name: scope.handle })
              : t('Join {name}', { name: scope.handle })}
            aria-pressed={joined}
            class="scope-pill membership-join"
            class:joined
            class:primary={!joined}
            disabled={pending}
            type="button"
            onclick={() => (joined ? (leaving = true) : void s.toggleJoin())}
            >{joined ? t('Joined') : t('Join')}</button
          >
        {/if}
        {#if !s.platform}<button
            aria-expanded={membersOpen}
            aria-label={plural(count, '{n} member', '{n} members')}
            class="scope-pill membership-count"
            type="button"
            onclick={() => (membersOpen = true)}>{t('Members')}</button
          >{/if}
        {#if scope.isPrivate && joined}
          <IconPopoverMenu
            open={inviteOpen}
            active={inviteOpen}
            ariaLabel={t('Invite people to {name}', { name: scope.handle })}
            menuLabel={t('Invite people')}
            minWidth={300}
            onOpenChange={(o) => (inviteOpen = o)}
          >
            {#snippet icon()}<ToolbarIcon name="person-plus" />{/snippet}
            {@render invitePanel()}
          </IconPopoverMenu>
        {/if}
        {#if !s.platform}<span class="scope-action-gap"></span>{/if}
        {#if s.platform}
          <button
            aria-expanded={boardOpen}
            aria-label={t('Moderators')}
            class="scope-pill board-pill"
            data-opens="moderators"
            type="button"
            onclick={() => (boardOpen = !boardOpen)}
          >
            {#if faces.length > 0}
              <span class="board-faces" aria-hidden="true">
                {#each faces as m (m.agent)}
                  <AvatarBadge
                    size="sm"
                    name={people[m.agent]?.profile?.name ?? ''}
                    avatar={people[m.agent]?.profile?.avatar ?? null}
                  />
                {/each}
                {#if more > 0}<span class="board-more">+{more}</span>{/if}
              </span>
            {:else}
              <ToolbarIcon name="shield" />
            {/if}
            {t('Moderators')}
          </button>
        {/if}
        {#if s.gov}
          <button
            aria-label={t('Settings')}
            title={t('Settings')}
            class="icon-action"
            class:menu-active={settingsOpen}
            type="button"
            onclick={() => (settingsOpen = true)}
          >
            <ToolbarIcon name="pencil" />
          </button>
        {/if}
      </div>
      {#if s.platform}
        <button class="scope-rule" type="button" onclick={() => (networkOpen = true)}>
          <ToolbarIcon name="people" />
          <span>{t('Anyone can vote on #platform projects')}</span>
          <b>{t('How')}</b>
        </button>
      {/if}
    </div>
    {#if waiting > 0}
      <!-- Sits just left of the + button while a decision is waiting for this viewer. -->
      <button
        class="vote-fab"
        data-opens="scope-votes"
        type="button"
        aria-label={t('Vote: {n} waiting for your vote', { n: waiting })}
        onclick={onVotes}
      >
        <svg class="vote-fab-arrow" aria-hidden="true" viewBox="0 0 24 24"
          ><path d="M12 19V5M6 11l6-6 6 6" /></svg
        >
        {t('Vote')}
        <span class="vote-fab-count">{waiting}</span>
      </button>
    {/if}
  </section>
{/if}

{#if s.platform}
  <NetworkVoteSheet
    open={networkOpen}
    weeklyActive={board?.weeklyActive ?? null}
    onClose={() => (networkOpen = false)}
  />
{/if}

<ConfirmDialog
  open={leaving}
  title={t('Leave {title}?', { title: s.platform ? t('Platform') : (scope?.handle ?? '') })}
  body={scope?.isPrivate
    ? t("It's private, so you'll need a new invite to come back.")
    : t('You can join again any time.')}
  confirmLabel={t('Leave')}
  danger
  onSettle={(ok) => {
    leaving = false;
    if (ok) void s.toggleJoin();
  }}
/>
