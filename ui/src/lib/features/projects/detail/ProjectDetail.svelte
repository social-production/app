<script lang="ts">
  import { t } from '#lib/i18n/index.ts';
  import LoadingLine from '#lib/components/loading/LoadingLine.svelte';
  import SkeletonDetail from '#lib/components/loading/SkeletonDetail.svelte';
  import DetailTopTabs from '#lib/components/DetailTopTabs.svelte';
  import ConfirmDialog from '#lib/components/overlay/ConfirmDialog.svelte';
  import UpdateSheet from '#lib/components/overlay/UpdateSheet.svelte';
  import { removedLabel } from '#lib/domain/moderation.ts';
  import { tellRemoved } from './outcomeNotices.ts';
  import { isEvent, isPrivateSeed, type DetailTabId, type Project } from '#lib/domain/projects.ts';
  import { linkVotesWaiting } from '#lib/services/links.ts';
  import { eventInvites, type EventInvite } from '#lib/services/eventInvites.ts';
  import { placeSearch } from '#lib/services/locations.ts';
  import { chatChrome } from '#lib/stores/chatChrome.svelte.ts';

  import { goto } from '$app/navigation';
  import { resolve } from '$app/paths';
  import { page } from '$app/state';

  import AssetsTab from '../assets/AssetsTab.svelte';
  import ContextPanel from './ContextPanel.svelte';
  import { DetailState } from './detailState.svelte.ts';
  import LinksTab from './LinksTab.svelte';
  import MembersPage from '../members/MembersPage.svelte';
  import { ModerationLoader } from './moderationState.svelte.ts';
  import ParticipationDock from './ParticipationDock.svelte';
  import ParticipationPanel from './ParticipationPanel.svelte';
  import ProjectChat from './ProjectChat.svelte';
  import ProjectDock from './ProjectDock.svelte';
  import ProjectHistory from './ProjectHistory.svelte';
  import ProposeEditSheet from './ProposeEditSheet.svelte';
  import TabPanel from './TabPanel.svelte';

  import '#lib/components/styles/detail.css';

  /**
   * web's ProjectDetailPage: Details, Participation, Chat, Links and History tabs. Events
   * are project clones (ADR 0057), so web's EventDetailPage is this page with its event copy.
   */
  let { id }: { id: string } = $props();

  // web's EventChatTab wording.
  const EVENT_CHAT = {
    title: t('Event chat'),
    placeholder: t('Message members...'),
    empty: t('No event chat yet.'),
  };

  // The route re-creates this page per id ({#key}), so reading `id` once is intended.
  // svelte-ignore state_referenced_locally
  const detail = new DetailState(id);
  // svelte-ignore state_referenced_locally
  const moderation = new ModerationLoader(id);
  $effect(() => {
    void moderation.load();
  });
  // web's links into a project: `?tab=…`, `?comment=…` (the chat), `?open=vote&voteTarget=…`,
  // `?activity=…` (the Take part tab, ADR 0056) and `?linkRequest=…` (the Links tab).
  const params = page.url.searchParams;
  const voteLink = params.get('open') === 'vote' ? params.get('voteTarget') : null;
  // web votes on edits and updates in the Details tab's dock, on the rest in Take part's;
  // a plan's vote opens that plan's sheet.
  const detailsVote = ['edit', 'update'].includes(params.get('voteKind') ?? '');
  const planVote = params.get('voteKind') === 'plan' ? voteLink : null;
  const linkRequest = params.get('linkRequest');
  let commentLink = $state(params.get('comment'));
  let tab = $state<DetailTabId>(
    params.get('comment')
      ? 'chat'
      : voteLink && detailsVote
        ? 'context'
        : voteLink || params.get('activity')
          ? 'participation'
          : linkRequest
            ? 'links'
            : tabFromParam(params.get('tab')),
  );
  let sheet = $state<'members' | 'edit' | 'update' | null>(null);
  let compact = $state(false);
  // As on web, the chat mounts (and starts polling) the first time its tab opens.
  let chatOpened = $state(false);
  let linksOpened = $state(false);
  // A plan opened from History reveals its sheet in Take part, as a plan vote link does.
  let revealPlan = $state(planVote);
  const chatFull = $derived(tab === 'chat' && compact);

  $effect(() => {
    void detail.open();
  });

  // Link votes waiting for the viewer show on the Links tab (owner, 2026-12-09).
  let linkVotes = $state(0);
  $effect(() => {
    if (!detail.project?.amMember) return;
    void tab;
    void linkVotesWaiting(id).then(
      (n) => (linkVotes = n),
      () => undefined,
    );
  });

  // An event's Invited side (ADR 0111), read when the member list opens.
  let invites = $state<EventInvite[]>([]);
  $effect(() => {
    if (sheet !== 'members' || !isEvent(detail.project?.charter?.mode)) return;
    void eventInvites(id).then(
      (found) => (invites = found),
      () => undefined,
    );
  });

  $effect(() => {
    const media = window.matchMedia('(max-width: 1080px)');
    const apply = (): void => {
      compact = media.matches;
    };
    apply();
    media.addEventListener('change', apply);
    return () => media.removeEventListener('change', apply);
  });

  $effect(() => {
    if (tab === 'chat') chatOpened = true;
    if (tab === 'links') linksOpened = true;
    chatChrome.immersive = chatFull;
    return () => {
      chatChrome.immersive = false;
    };
  });

  function tabFromParam(value: string | null): DetailTabId {
    const tabs: DetailTabId[] = ['participation', 'assets', 'chat', 'links', 'history'];
    return tabs.find((t) => t === value) ?? 'context';
  }

  /** web's clearVoteLink: a vote opened from a link drops the link once its sheet closes. */
  function clearVoteLink(): void {
    dropParams(['open', 'voteKind', 'voteTarget', 'assess']);
  }

  /** web's clearHighlightedCommentTarget: writing in the chat drops the linked message. */
  function clearCommentLink(): void {
    if (!commentLink) return;
    commentLink = null;
    dropParams(['comment']);
  }

  function dropParams(keys: string[]): void {
    const url = new URL(window.location.href);
    for (const key of keys) url.searchParams.delete(key);
    // eslint-disable-next-line svelte/no-navigation-without-resolve -- the current page's own path
    void goto(`${url.pathname}${url.search}${url.hash}`, { replace: true, reset: false });
  }

  async function filed(ok: Promise<boolean>): Promise<void> {
    if (await ok) sheet = null;
  }

  /** web's sheet title and button: organizer-run events save; others propose. */
  function editLabel(p: Project, submit: boolean): string {
    if (p.governance === 'organizer_controlled') return submit ? t('Save') : t('Edit event');
    return t('Propose Edit');
  }

  /** web: after leaving a private event it can't be opened again, so go home. */
  async function leave(ok: boolean): Promise<void> {
    detail.confirmingLeave = false;
    if (!ok) return;
    await detail.toggleJoin();
    if (isPrivateSeed(id) && !detail.project?.amMember) await goto(resolve('/'));
  }
</script>

<div class="project-detail">
  <section class="page" class:page-chat={chatFull}>
    {#if detail.error && !detail.project}
      <section class="hero-card"><p class="tab-loading">{detail.error}</p></section>
    {:else if moderation.value.state === 'removed'}
      <!-- web answers "not found" once a report removes it; the app says why. -->
      <section class="hero-card">
        <p class="tab-loading">{t(removedLabel(moderation.value.report?.reason))}</p>
      </section>
    {:else if !detail.project?.charter}
      <LoadingLine /><SkeletonDetail />
    {:else}
      {@const project = detail.project}
      {@const charter = detail.project.charter}
      {@const event = isEvent(charter.mode)}
      <section class="hero-card" class:chat-tab-active={chatFull}>
        <DetailTopTabs
          active={tab}
          available={['context', 'participation', 'assets', 'chat', 'links', 'history']}
          ariaLabel={event ? t('Event detail tabs') : t('Project detail tabs')}
          onSelect={(t) => (tab = t)}
          badges={{ links: linkVotes }}
        />
        <TabPanel shown={tab === 'context'} className="context-tab">
          <ContextPanel
            {project}
            {charter}
            plans={detail.plans}
            names={detail.names}
            moderation={moderation.value}
            onModeration={(next) => moderation.set(next, (m) => tellRemoved(detail, m))}
            onMembers={() => (sheet = 'members')}
            onPhase={() => (tab = 'participation')}
          />
        </TabPanel>
        <TabPanel shown={tab === 'participation'} className="participation-tab">
          <ParticipationDock
            {detail}
            active={tab === 'participation'}
            revealVote={detailsVote || planVote ? null : voteLink}
            onRevealDone={clearVoteLink}
          />
          <ParticipationPanel {detail} {revealPlan} onRevealDone={clearVoteLink} />
        </TabPanel>
        {#if tab === 'assets'}
          <div class="tab-panel"><AssetsTab {project} {charter} /></div>
        {/if}
        {#if chatOpened}
          <TabPanel shown={tab === 'chat'} className="chat-tab">
            <ProjectChat
              projectId={id}
              seed={project.networkSeed}
              names={detail.names}
              fullscreen={compact}
              active={tab === 'chat'}
              highlighted={commentLink}
              onWrote={clearCommentLink}
              copy={event ? EVENT_CHAT : undefined}
            />
          </TabPanel>
        {/if}
        {#if linksOpened}
          <TabPanel shown={tab === 'links'}>
            <LinksTab {detail} highlight={linkRequest} />
          </TabPanel>
        {/if}
        {#if tab === 'history'}
          <div class="tab-panel">
            <ProjectHistory
              {detail}
              {project}
              {charter}
              onOpenPlan={(plan) => ((revealPlan = plan.id), (tab = 'participation'))}
            />
          </div>
        {/if}
        <!-- Details, Assets, Links and History share the dock (owner, 2026-11-24); Assets
             showed the app's own nav instead (walkthrough, 2026-12-15). -->
        {#if tab === 'context' || tab === 'assets' || tab === 'links' || tab === 'history'}
          <ProjectDock
            {detail}
            onOpenMembers={() => (sheet = 'members')}
            onEdit={() => (sheet = 'edit')}
            onUpdate={() => (sheet = 'update')}
            revealVote={detailsVote ? voteLink : null}
            onRevealDone={clearVoteLink}
          />
        {/if}
      </section>

      {#if sheet === 'members'}
        <MembersPage {detail} invites={event ? invites : null} onClose={() => (sheet = null)} />
      {/if}
      <ProposeEditSheet
        open={sheet === 'edit'}
        sheetTitle={editLabel(project, false)}
        submitLabel={editLabel(project, true)}
        appliesDirectly={project.governance === 'organizer_controlled'}
        {charter}
        pending={detail.saving}
        message={detail.sheetMessage}
        places={placeSearch}
        onSubmit={(draft) => void filed(detail.proposeEdit(draft))}
        onClose={() => (sheet = null)}
      />
      <UpdateSheet
        open={sheet === 'update'}
        pending={detail.saving}
        message={detail.sheetMessage}
        projectTitle={charter.title}
        onSubmit={(body) => void filed(detail.proposeUpdate(body))}
        onClose={() => (sheet = null)}
      />
      <ConfirmDialog
        open={detail.confirmingLeave}
        title={t('Leave {title}?', { title: charter.title })}
        body={isPrivateSeed(id)
          ? t("It's private, so you'll need a new invite to come back.")
          : t('You can join again any time.')}
        confirmLabel={t('Leave')}
        danger
        onSettle={(ok) => void leave(ok)}
      />
    {/if}
  </section>
</div>
