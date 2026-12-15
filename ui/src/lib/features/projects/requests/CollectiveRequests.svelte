<script lang="ts">
  import { serviceMenu } from './serviceMenu.svelte.ts';
  import { t } from '#lib/i18n/index.ts';
  import AddMenu from '#lib/components/governance/AddMenu.svelte';
  import type { PhaseMenuItem } from '#lib/components/governance/PhaseMenu.svelte';
  import PhaseWorkToolbar from '#lib/components/governance/PhaseWorkToolbar.svelte';
  import type { RequestSettings } from '#lib/domain/projects.ts';
  import type { Activity } from '#lib/domain/activities.ts';
  import { plannersSeed, type ServiceRequest } from '#lib/domain/serviceRequests.ts';
  import {
    inPlannersChat,
    openPlannersChat,
    syncPlannersChat,
  } from '#lib/services/requestChats.ts';

  import { goto } from '$app/navigation';
  import { resolve } from '$app/paths';
  import { page } from '$app/state';

  import type { ActivitiesState } from '../phases/activitiesState.svelte.ts';
  import type { DetailState } from '../detail/detailState.svelte.ts';
  import RequestComposer from './RequestComposer.svelte';
  import RequestSettingsSheet from './RequestSettingsSheet.svelte';
  import RequestList from './RequestList.svelte';
  import { requestsDock } from './requestsDock.svelte.ts';
  import { ServiceRequestsState } from './serviceRequestsState.svelte.ts';

  import '#lib/components/styles/collective-service.css';
  import '#lib/components/styles/service-requests.css';

  /**
   * A collective service's requests (web's CollectiveServicePhaseFive, ADR 0089): Request
   * service for anyone signed in, the Requests tab (approved mockup, 2026-12-09) where any member
   * plans a request into an activity (the page's activity wizard), and Request settings, a change
   * the members vote on, all from the dock's centred +. A request stays open until planned, or reads Not met once its time passes
   * (ADR 0113). Its record lives in a holder chat with the members, hidden from Messages; the
   * talk happens in the planners' chat, which grows with the activity's roles.
   */
  interface Props {
    detail: DetailState;
    activities: ActivitiesState;
    me: string;
    /** Members may plan requests now (the Activity phase). */
    canPlan: boolean;
    /** Hands the page `accept`, called once its wizard wrote a planned activity. */
    register: (accept: (requestId: string) => void) => void;
    /** The Requests tab is showing; it opens itself for a linked request. */
    shown: boolean;
    onShow: () => void;
    /** Opens the page's activity wizard (the Requests tab's + → Activity). */
    onActivity: () => void;
  }

  let { detail, activities, me, canPlan, register, shown, onShow, onActivity }: Props = $props();

  const project = $derived(detail.project);
  const member = $derived(!!me && !!project?.amMember);
  // svelte-ignore state_referenced_locally
  const requests = new ServiceRequestsState(
    detail.id,
    () => me,
    () => member,
  );
  // web's collective default: requests off until the members vote them on.
  const fallback: RequestSettings = { enabled: false, mode: 'both', offSchedule: false };
  const settings = $derived(project?.requests ?? fallback);
  const highlighted = $derived(page.url.searchParams.get('request'));
  const others = $derived((project?.members ?? []).filter((m) => m !== me));
  const canRequest = $derived(settings.enabled && others.length > 0);
  const settingsItem = (): PhaseMenuItem => ({
    id: 'request-settings',
    glyph: '⚙',
    label: t('Request settings'),
    detail: t('Turn requests on or off, and change how people ask for this service.'),
    onSelect: () => requests.openSettings(settings),
  });
  /** The calendar's + gains these (Activity comes from the calendar itself). */
  const newItems = $derived<PhaseMenuItem[]>(
    canRequest || !me
      ? [
          {
            id: 'new-request',
            glyph: '✉',
            label: t('New request'),
            detail: t('Ask the members for something; whoever plans it starts a chat with you.'),
            onSelect: openRequest,
          },
        ]
      : [],
  );
  const settingsItems = $derived(member ? [settingsItem()] : []);
  const requestAdds = $derived([...newItems, ...settingsItems]);
  const activityItem = $derived<PhaseMenuItem[]>(
    canPlan
      ? [
          {
            id: 'activity',
            glyph: '+',
            label: t('Activity'),
            detail: t('A session, shift or task people can sign up for.'),
            onSelect: onActivity,
          },
        ]
      : [],
  );
  const waiting = $derived(
    member ? requests.shown.filter((r) => r.status === 'open').length : requests.shown.length,
  );
  $effect(() => {
    requestsDock.adds = requestAdds;
    requestsDock.count = waiting;
  });
  $effect(() => () => {
    requestsDock.adds = [];
    requestsDock.count = 0;
  });

  $effect(() => {
    if (me) void requests.load();
  });
  $effect(() => {
    if (member && requests.loaded && activities.loaded) {
      void requests.healPlanned(activities.activities.flatMap((a) => a.booking?.request ?? []));
    }
  });
  $effect(() => {
    if (highlighted && me) onShow();
  });
  // ProjectDock's ⋯ → Settings still opens Request settings straight away.
  $effect(() => {
    if (serviceMenu.open) {
      serviceMenu.open = false;
      requests.openSettings(settings);
    }
  });

  /** The page's wizard wrote the planned activity: the request is accepted in its holder
   * chat, and the planner opens the planners' chat with the person asking (ADR 0113). */
  function accept(requestId: string): void {
    const request = requests.requests.find((r) => r.id === requestId);
    if (!request) return;
    void requests
      .decide(request, 'accepted')
      .then(() => openPlannersChat(request))
      .catch(() => {});
  }

  /** The activity that planned each request. */
  const plannedBy = $derived(
    Object.fromEntries(
      activities.activities.flatMap((a) => (a.booking ? [[a.booking.request, a]] : [])),
    ) as Record<string, Activity>,
  );

  // The planner's device keeps each planners' chat in step with its activity's roles.
  let synced = '';
  $effect(() => {
    if (!member || !requests.loaded || !activities.loaded) return;
    const mine = requests.requests.filter((r) => plannedBy[r.id]?.author === me);
    const key = mine
      .map((r) => `${r.id}:${JSON.stringify(plannedBy[r.id]?.roles.map((x) => x.people))}`)
      .join('|');
    if (key === synced) return;
    synced = key;
    for (const r of mine) {
      const a = plannedBy[r.id];
      if (a) void syncPlannersChat(r, a).catch(() => {});
    }
  });

  /** A request's conversation: the planners' chat, once planned and if you are in it. */
  function chatOf(r: ServiceRequest): string | null {
    const a = plannedBy[r.id];
    return a && inPlannersChat(me, r, a) ? plannersSeed(a.author, r.id) : null;
  }
  $effect(() => register(accept));

  function plan(request: ServiceRequest): void {
    // The new session lands on the calendar, so show it there.
    activities.pane = 'activities';
    activities.openForRequest(request, project?.charter?.location_label ?? '');
  }

  function openRequest(): void {
    if (!me) {
      void goto(resolve('/onboarding'));
      return;
    }
    requests.openComposer(settings.mode);
  }

  async function send(): Promise<void> {
    if (!project) return;
    const sent = await requests.send({
      title: project.charter?.title ?? t('Service'),
      creator: project.creator,
      settings,
      members: project.members,
    });
    if (sent) onShow();
  }

  async function voteSettings(): Promise<void> {
    if (await requests.saveSettings()) await detail.load();
  }
</script>

{#if shown}
  <RequestList
    state={requests}
    reviewer={member}
    requestsOff={!settings.enabled}
    {highlighted}
    onPlan={member && canPlan ? plan : undefined}
    onNew={canRequest ? openRequest : undefined}
    {chatOf}
    plannedOf={(r) => plannedBy[r.id] ?? null}
  />
  <PhaseWorkToolbar>
    <AddMenu items={[...newItems, ...activityItem, ...settingsItems]} single={t('New request')} />
  </PhaseWorkToolbar>
{/if}
<RequestComposer
  state={requests}
  scheduleRequired={settings.mode === 'calendar'}
  onSend={() => void send()}
/>
{#if member}
  <RequestSettingsSheet
    state={requests}
    current={settings}
    vote
    onSave={() => void voteSettings()}
  />
{/if}
