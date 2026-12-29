<script lang="ts">
  import Loading from '#lib/components/loading/Loading.svelte';
  import TabGate from '#lib/components/loading/TabGate.svelte';
  import { locale, msg, t } from '#lib/i18n/index.ts';
  import { nameIn } from '#lib/domain/people.ts';
  import FoldedText from '#lib/components/cards/FoldedText.svelte';
  import DetailFacts from '#lib/components/detail/DetailFacts.svelte';
  import FactRow from '#lib/components/detail/FactRow.svelte';
  import PlaceFact from '#lib/components/detail/PlaceFact.svelte';
  import AvatarBadge from '#lib/components/icons/AvatarBadge.svelte';
  import FeedCardTop from '#lib/components/cards/FeedCardTop.svelte';
  import PostPhotos from '#lib/components/cards/PostPhotos.svelte';
  import ReportControl from '#lib/components/moderation/ReportControl.svelte';
  import RestrictionNotice from '#lib/components/moderation/RestrictionNotice.svelte';
  import CoveredPage from '#lib/components/moderation/CoveredPage.svelte';
  import { isHidden, standsIn } from '#lib/domain/moderation.ts';
  import DetailTopTabs from '#lib/components/DetailTopTabs.svelte';
  import { localDateTime } from '#lib/domain/helpRequests.ts';
  import type { DetailTabId } from '#lib/domain/projects.ts';
  import ProjectChat from '../detail/ProjectChat.svelte';
  import LinksTab from '../detail/LinksTab.svelte';
  import { chatChrome } from '#lib/stores/chatChrome.svelte.ts';
  import { onPull } from '#lib/stores/returns.ts';

  import { resolve } from '$app/paths';
  import { calendarHref } from '#lib/domain/myCalendar.ts';
  import { page } from '$app/state';

  import HelpRolesDock from './HelpRolesDock.svelte';
  import { HelpState } from './helpState.svelte.ts';

  import '#lib/components/styles/detail.css';

  /**
   * web's HelpRequestDetailPage: Details (the request, its roles and votes) and Chat (ADR 0067).
   * The page is re-created per id, so reading `id` once is intended.
   */
  let { id }: { id: string } = $props();

  // svelte-ignore state_referenced_locally
  const help = new HelpState(id);
  const params = page.url.searchParams;
  let commentLink = $state(params.get('comment'));
  let tab = $state<DetailTabId>(
    params.get('comment') || params.get('tab') === 'chat' ? 'chat' : 'context',
  );
  let compact = $state(false);
  let chatOpened = $state(false);
  const chatFull = $derived(tab === 'chat' && compact);
  const dateHref = $derived(
    help.activity && help.project?.charter
      ? calendarHref({
          id: help.id,
          title: help.project.charter.title,
          at: help.activity.startsAt / 1000,
          href: page.url.pathname,
          kicker: msg('Request'),
          where: help.project.charter.location_label,
        })
      : '',
  );
  const author = $derived(nameIn(help.names, help.project?.creator ?? ''));
  const started = $derived(
    help.project
      ? new Date(help.project.createdAt / 1000).toLocaleDateString(locale(), {
          day: 'numeric',
          month: 'short',
        })
      : '',
  );

  $effect(() => {
    void help.open();
    return onPull(help.renew);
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
    chatChrome.immersive = chatFull;
    return () => {
      chatChrome.immersive = false;
    };
  });
</script>

<div class="help-request-page">
  <section class="page" class:page-chat={chatFull}>
    {#if standsIn(help.moderation.value)}
      <CoveredPage
        id={help.id}
        itemLabel={t('request')}
        state={help.moderation}
        by={help.project?.creator}
      />
    {:else if help.error && !help.project}
      <section class="hero-card"><p class="tab-loading">{help.error}</p></section>
    {:else if !help.project?.charter}
      <Loading />
    {:else}
      {@const project = help.project}
      {@const charter = help.project.charter}
      <section class="hero-card" class:chat-tab-active={chatFull}>
        <DetailTopTabs
          active={tab}
          available={['context', 'chat', 'links']}
          ariaLabel={t('Request detail tabs')}
          onSelect={(t) => (tab = t)}
        />
        <TabGate at={tab}>
          {#if tab === 'context'}
            <div class="context-tab help-overview">
              <div class="context-panel">
                <FeedCardTop
                  mode="help-request"
                  tags={charter.tags}
                  stage=""
                  createdAt={project.createdAt}
                >
                  <ReportControl
                    id={help.id}
                    itemLabel={t('request')}
                    moderation={help.moderation.value}
                    owner={project.creator}
                    copyUrl={`${location.origin}${location.pathname}`}
                    onChange={(next) => help.moderation.set(next)}
                  />
                </FeedCardTop>
                <div class="heading overview-heading">
                  <RestrictionNotice active={isHidden(help.moderation.value)}>
                    <h1>{charter.title}</h1>
                  </RestrictionNotice>
                  <p class="detail-by">
                    <AvatarBadge size="sm" name={author} agent={help.project?.creator} />
                    <span>
                      {t('Asked by')}
                      <a href={resolve('/profile/[agent]', { agent: project.creator })}>{author}</a>
                      · {started}
                    </span>
                  </p>
                  {#if help.activity || charter.location_label.trim()}
                    <DetailFacts>
                      {#if help.activity}
                        <FactRow
                          icon="when"
                          title={localDateTime(help.activity.startsAt)}
                          sub={t('Show in my calendar')}
                          href={dateHref}
                        />
                      {/if}
                      <PlaceFact place={charter.location_label} />
                    </DetailFacts>
                  {/if}
                  {#if charter.description.trim()}
                    <FoldedText text={charter.description} className="overview-copy" />
                  {/if}
                  {#if !isHidden(help.moderation.value)}<PostPhotos post={help.id} open />{/if}
                </div>
              </div>
              <HelpRolesDock {help} />
            </div>
          {:else if tab === 'links'}
            <div class="context-tab"><LinksTab detail={help} /></div>
          {/if}
          {#if chatOpened}
            <div class="request-chat" hidden={tab !== 'chat'} inert={tab !== 'chat'}>
              <ProjectChat
                projectId={id}
                seed={project.networkSeed}
                names={help.names}
                fullscreen={compact}
                active={tab === 'chat'}
                highlighted={commentLink}
                onWrote={() => (commentLink = null)}
                copy={{
                  title: t('Request chat'),
                  placeholder: t('Write a message...'),
                  empty: t('No messages yet.'),
                }}
              />
            </div>
          {/if}
        </TabGate>
      </section>
    {/if}
  </section>
</div>
