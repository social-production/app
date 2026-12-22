<script lang="ts">
  import { t } from '#lib/i18n/index.ts';
  import type { Snippet } from 'svelte';

  import { dateLine } from '#lib/domain/activityTime.ts';
  import { notMet, type ServiceRequest } from '#lib/domain/serviceRequests.ts';
  import { relativeTime } from '#lib/domain/time.ts';

  import '#lib/components/styles/service-requests.css';

  /** web's CollapsibleServiceRequestCard: title, time, status badge, then the details. */
  interface Props {
    request: ServiceRequest;
    requester: string;
    highlighted?: boolean;
    /** The session it was planned into (walkthrough, 2026-12-15: the requester saw "Accepted"
     * and "No time requested", never when it would happen). */
    planned?: { startsAt: number; endsAt: number } | null;
    children?: Snippet;
  }

  let { request, requester, highlighted = false, planned = null, children }: Props = $props();

  // svelte-ignore state_referenced_locally
  let open = $state(highlighted);
  $effect(() => {
    if (highlighted) open = true;
  });

  const over = $derived(!!request.endsAt && request.endsAt / 1000 < Date.now());
  const label = $derived(
    notMet(request)
      ? t('Not met')
      : request.status === 'accepted'
        ? over
          ? t('Done')
          : t('Accepted')
        : request.status === 'declined'
          ? t('Declined')
          : request.status === 'cancelled'
            ? t('Cancelled')
            : t('Pending'),
  );
  const tone = $derived(
    request.status === 'accepted'
      ? 'complete'
      : request.status === 'open' && !notMet(request)
        ? 'upcoming'
        : 'locked',
  );
  const when = $derived(
    planned
      ? t('Planned for {when}', { when: dateLine(planned.startsAt, planned.endsAt) })
      : request.status === 'accepted'
        ? t('Planned')
        : request.startsAt && request.endsAt
          ? dateLine(request.startsAt, request.endsAt)
          : t('No time requested'),
  );
</script>

<details
  id={`request-${request.id}`}
  bind:open
  class:expanded={open}
  class:highlighted
  class="request-card-shell"
>
  <summary class="collapse-toggle">
    <div class="request-header">
      <div class="request-copy">
        <strong>{request.title}</strong>
        <span>{when}</span>
      </div>
      <span class={`phase-badge ${tone}`}>{t(label)}</span>
    </div>
    <div class="request-footer">
      <span class="request-meta"
        >{t('Requested by {name}', { name: requester })} · {relativeTime(request.createdAt)}</span
      >
    </div>
  </summary>

  {#if open}
    <div class="request-body">
      <p>{request.body}</p>
      <!-- web's "It's over. Mark it done and rate it…" hint comes with bookings (ADR 0076 b). -->
      {#if request.status === 'declined' && request.declineReason}
        <p class="decline-reason">{t('Reason: {reason}', { reason: request.declineReason })}</p>
      {/if}
      {@render children?.()}
    </div>
  {/if}
</details>
