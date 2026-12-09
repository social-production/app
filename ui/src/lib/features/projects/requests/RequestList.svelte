<script lang="ts">
  import { t } from '#lib/i18n/index.ts';
  import SkeletonRows from '#lib/components/loading/SkeletonRows.svelte';
  import EmptyState from '#lib/components/empty/EmptyState.svelte';
  import ServiceRequestCard from '#lib/components/requests/ServiceRequestCard.svelte';
  import { isPending, notMet, type ServiceRequest } from '#lib/domain/serviceRequests.ts';

  import { resolve } from '$app/paths';

  import type { ServiceRequestsState } from './serviceRequestsState.svelte.ts';

  import '#lib/components/styles/ux/requestdecline.css';

  /** A collective service's Requests tab (approved mockup, 2026-12-09): every request for
   * members, your own for anyone else. Members plan a request into an activity or decline it
   * (ADR 0089); a request whose time has passed fades and offers nothing to tap. */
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
  }

  let { state: sheet, reviewer, requestsOff, highlighted, onPlan, onNew, chatOf }: Props = $props();

  const requests = $derived(sheet.shown);
  const chatHref = (seed: string): string =>
    `${resolve('/messages')}?conversation=${encodeURIComponent(seed)}`;

  /** The request a member is declining (its reason box open), and the reason so far. */
  let declining = $state<string | null>(null);
  let reason = $state('');

  async function decline(request: ServiceRequest): Promise<void> {
    if (await sheet.decide(request, 'declined', reason)) {
      declining = null;
      reason = '';
    }
  }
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
            requester={sheet.names[request.requester] ?? t('Someone')}
            highlighted={highlighted === request.id}
          >
            {#if reviewer}
              {#if isPending(request.status) && declining === request.id}
                <div class="decline-box">
                  <label for={`decline-${request.id}`}>{t('Why not? (optional)')}</label>
                  <textarea
                    id={`decline-${request.id}`}
                    rows="2"
                    maxlength="500"
                    bind:value={reason}
                    placeholder={t('They’ll see this in the request.')}></textarea>
                  <div class="binary-row review-actions">
                    <button class="vote-chip" type="button" onclick={() => (declining = null)}>
                      {t('Keep it')}
                    </button>
                    <button
                      class="vote-chip negative"
                      type="button"
                      disabled={sheet.busy}
                      onclick={() => void decline(request)}
                    >
                      {t('Decline request')}
                    </button>
                  </div>
                </div>
              {:else if isPending(request.status)}
                <div class="binary-row review-actions">
                  {#if !notMet(request) && onPlan}
                    <button class="vote-chip" type="button" onclick={() => onPlan(request)}>
                      {t('Plan request')}
                    </button>
                  {/if}
                  <button
                    class="vote-chip negative"
                    type="button"
                    onclick={() => {
                      declining = request.id;
                      reason = '';
                    }}
                  >
                    {t('Decline')}
                  </button>
                </div>
              {/if}
            {:else if isPending(request.status)}
              <div class="binary-row review-actions">
                <button
                  class="vote-chip negative"
                  type="button"
                  disabled={sheet.busy}
                  onclick={() => void sheet.decide(request, 'cancelled')}
                >
                  {t('Cancel request')}
                </button>
              </div>
            {/if}
            {@const seed = chatOf(request)}
            {#if seed}
              <!-- eslint-disable-next-line svelte/no-navigation-without-resolve -- resolved here -->
              <a class="conversation-link" href={chatHref(seed)}>{t('Open conversation')}</a>
            {/if}
          </ServiceRequestCard>
        </div>
      {/each}
    </div>
  {/if}
</section>
