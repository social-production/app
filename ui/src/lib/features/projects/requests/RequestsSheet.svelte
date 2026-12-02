<script lang="ts">
  import { t } from '#lib/i18n/index.ts';
  import SkeletonRows from '#lib/components/loading/SkeletonRows.svelte';
  import OverlaySheet from '#lib/components/overlay/OverlaySheet.svelte';
  import ServiceRequestCard from '#lib/components/requests/ServiceRequestCard.svelte';
  import { isPending, notMet, type ServiceRequest } from '#lib/domain/serviceRequests.ts';

  import { resolve } from '$app/paths';

  import type { ServiceRequestsState } from './serviceRequestsState.svelte.ts';

  import '#lib/components/styles/ux/requestdecline.css';

  /** web's personal-requests-sheet: Requests (the creator) or Your requests (anyone else).
   * A collective service's members plan a request into an activity instead of accepting it
   * (web's CollectiveServicePhaseFive "Plan request", ADR 0089). */
  interface Props {
    state: ServiceRequestsState;
    reviewer: boolean;
    requestsOff: boolean;
    highlighted: string | null;
    onPlan?: ((request: ServiceRequest) => void) | undefined;
    /** ADR 0113: a request stays open until planned, and its conversation is the planners'
     * chat (null until you are in one). */
    chatOf: (request: ServiceRequest) => string | null;
  }

  let { state: sheet, reviewer, requestsOff, highlighted, onPlan, chatOf }: Props = $props();

  const requests = $derived(sheet.shown);
  const chatHref = (seed: string): string =>
    `${resolve('/messages')}?conversation=${encodeURIComponent(seed)}`;
  const title = $derived(reviewer ? t('Requests') : t('Your requests'));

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

<OverlaySheet
  open={sheet.listOpen}
  {title}
  labelledById="personal-requests-sheet"
  onClose={() => (sheet.listOpen = false)}
>
  <section class="service-ui card-rail-section">
    {#if sheet.error}<p class="validation-copy" role="alert">{sheet.error}</p>{/if}
    {#if !sheet.loaded}
      <SkeletonRows count={3} kind="row" />
    {:else if requests.length === 0}
      <div class="empty-card">
        {#if requestsOff}
          {t('Not taking requests.')}
        {:else if reviewer}
          {t('No requests yet.')}
        {:else}
          {t('You have not requested this service yet.')}
        {/if}
      </div>
    {:else}
      <div class="card-rail">
        {#each requests as request (request.id)}
          <div id={`request-card-${request.id}`} class="rail-card">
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
</OverlaySheet>
