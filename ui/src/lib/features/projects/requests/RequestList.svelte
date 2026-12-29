<script lang="ts">
  import { t } from '#lib/i18n/index.ts';
  import ConfirmDialog from '#lib/components/overlay/ConfirmDialog.svelte';
  import SkeletonRows from '#lib/components/loading/SkeletonRows.svelte';
  import EmptyState from '#lib/components/empty/EmptyState.svelte';
  import ServiceRequestCard from '#lib/components/requests/ServiceRequestCard.svelte';
  import { NAME_COMING } from '#lib/domain/people.ts';
  import { isPending, notMet, type ServiceRequest } from '#lib/domain/serviceRequests.ts';

  import { resolve } from '$app/paths';

  import type { ServiceRequestsState } from './serviceRequestsState.svelte.ts';

  import '#lib/components/styles/ux/requestdecline.css';

  /** A collective service's Requests tab (approved mockup, 2026-12-09): every request for
   * members, your own for anyone else. Members plan a request into an activity; nobody
   * declines one (ADR 0113, owner 2026-12-10); a request whose time has passed fades and offers nothing to tap. */
  interface Props {
    state: ServiceRequestsState;
    reviewer: boolean;
    requestsOff: boolean;
    highlighted: string | null;
    onPlan?: ((request: ServiceRequest) => void) | undefined;
    /** New request from the empty state, when requests are on. */
    onNew?: (() => void) | undefined;
    /** ADR 0113: a request stays open until planned, and its conversation is the planners'
     * chat (null until you are in one). */
    chatOf: (request: ServiceRequest) => string | null;
    /** The activity a member planned the request into, when this device can see it. */
    plannedOf?: (request: ServiceRequest) => { startsAt: number; endsAt: number } | null;
  }

  let {
    state: sheet,
    reviewer,
    requestsOff,
    highlighted,
    onPlan,
    onNew,
    chatOf,
    plannedOf = () => null,
  }: Props = $props();

  let cancelling = $state<ServiceRequest | null>(null);
  const requests = $derived(sheet.shown);
  const chatHref = (seed: string): string =>
    `${resolve('/messages')}?conversation=${encodeURIComponent(seed)}`;
</script>

<section class="service-ui card-rail-section">
  {#if sheet.error}<p class="validation-copy" role="alert">{sheet.error}</p>{/if}
  {#if !sheet.loaded}
    <SkeletonRows count={3} kind="row" />
  {:else if requests.length === 0}
    {#if requestsOff}
      <EmptyState
        icon="inbox"
        title={t('Not taking requests right now')}
        text={t('Members can turn requests on in Request settings.')}
      />
    {:else}
      <EmptyState
        icon="inbox"
        title={reviewer ? t('No requests yet') : t('You haven’t asked yet')}
        text={reviewer
          ? t('When someone asks this service for help, it shows here.')
          : t('Ask the members for something; whoever plans it starts a chat with you.')}
      >
        {#if onNew}
          <button class="empty-action primary" type="button" onclick={onNew}>
            {t('New request')}
          </button>
        {/if}
      </EmptyState>
    {/if}
  {:else}
    <div class="card-rail">
      {#each requests as request (request.id)}
        <div
          id={`request-card-${request.id}`}
          class="rail-card"
          class:request-past={notMet(request)}
        >
          <ServiceRequestCard
            {request}
            requester={sheet.names[request.requester] ?? NAME_COMING}
            highlighted={highlighted === request.id}
            planned={plannedOf(request)}
          >
            {#if reviewer}
              {#if isPending(request.status) && !notMet(request) && onPlan}
                <div class="binary-row review-actions">
                  <button class="vote-chip" type="button" onclick={() => onPlan(request)}>
                    {t('Plan request')}
                  </button>
                </div>
              {/if}
            {:else if isPending(request.status)}
              <div class="binary-row review-actions">
                <button
                  class="vote-chip negative"
                  type="button"
                  disabled={sheet.busy}
                  onclick={() => (cancelling = request)}
                >
                  {t('Cancel request')}
                </button>
              </div>
            {/if}
            {@const seed = chatOf(request)}
            {#if seed}
              <a class="conversation-link" href={chatHref(seed)}>{t('Open conversation')}</a>
            {/if}
          </ServiceRequestCard>
        </div>
      {/each}
    </div>
  {/if}
</section>

<ConfirmDialog
  open={cancelling !== null}
  title={t('Cancel this request?')}
  body={t('The members see that you no longer need it. To ask again, send a new request.')}
  confirmLabel={t('Cancel request')}
  danger
  onSettle={(ok) => {
    const request = cancelling;
    cancelling = null;
    if (ok && request) void sheet.decide(request, 'cancelled');
  }}
/>
