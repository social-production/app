<script lang="ts">
  import { t } from '#lib/i18n/index.ts';
  import type { Activity } from '#lib/domain/activities.ts';
  import { dayHeading, dayKey } from '#lib/domain/activityTime.ts';
  import type { Pickup } from '#lib/domain/stock.ts';

  import ActivityCard from './ActivityCard.svelte';

  import '#lib/components/styles/activities.css';

  /** web's ActivityAgendaList: upcoming activities as agenda rows grouped by day. */
  interface Props {
    activities: Activity[];
    names: Record<string, string>;
    me: string;
    planStageOf: (id: string | null) => string | null;
    highlighted: string | null;
    readOnly: boolean;
    canSuggest: boolean;
    onCommit: (activity: string, role: number | null, ticked?: boolean) => void;
    onSuggest: (activity: string, role: number, agent: string) => void;
    onDecline: (suggestion: string) => void;
    searchPeople: (q: string) => Promise<{ agent: string; name: string }[]>;
    /** web's `agendaChip` per row (a personal service's Open / Booked / Taken…). */
    chipOf?: (a: Activity) => { label: string; tone: 'locked' | 'need' | 'full' | 'open' } | null;
    /** web's `onSelect`: a row tap requests the slot instead of opening the card. */
    onSelect?: ((id: string) => void) | null;
    /** A hand-out session's pick-up line: what it gives out and your place on the list. */
    pickupOf?: (a: Activity) => Pickup | null;
    onPickup?: () => void;
  }

  let p: Props = $props();

  const days = $derived.by(() => {
    const out: { key: string; label: string; items: Activity[] }[] = [];
    for (const a of [...p.activities].sort((x, y) => x.startsAt - y.startsAt)) {
      const key = dayKey(a.startsAt);
      let day = out.find((d) => d.key === key);
      if (!day) {
        day = { key, label: dayHeading(a.startsAt), items: [] };
        out.push(day);
      }
      day.items.push(a);
    }
    return out;
  });
</script>

<div class="agenda">
  {#each days as day (day.key)}
    <section class="agenda-day" aria-label={day.label}>
      <h4 class="agenda-day-label">{t(day.label)}</h4>
      <div class="agenda-rows">
        {#each day.items as activity (activity.id)}
          {@const up = p.pickupOf?.(activity) ?? null}
          <div id={`activity-card-${activity.id}`} class="rail-card">
            <ActivityCard
              {activity}
              names={p.names}
              me={p.me}
              planStage={p.planStageOf(activity.planStage)}
              highlighted={p.highlighted === activity.id}
              readOnly={p.readOnly}
              canSuggest={p.canSuggest}
              onCommit={(role, ticked) => p.onCommit(activity.id, role, ticked)}
              onSuggest={(role, agent) => p.onSuggest(activity.id, role, agent)}
              onDecline={p.onDecline}
              searchPeople={p.searchPeople}
              chip={p.chipOf?.(activity) ?? null}
              onSelect={p.onSelect ? () => p.onSelect?.(activity.id) : null}
            />
            {#if up}
              <button type="button" class="pickup-line" onclick={() => p.onPickup?.()}>
                <b>{t('Pick-up')}</b>
                <span>{up.items.join(', ')}</span>
                <em
                  >{up.place > 0
                    ? t('You’re #{n} on the list', { n: up.place })
                    : t('Ask for one')}</em
                >
              </button>
            {/if}
          </div>
        {/each}
      </div>
    </section>
  {/each}
</div>

<style>
  .pickup-line {
    display: flex;
    flex-wrap: wrap;
    align-items: baseline;
    gap: 4px 8px;
    width: 100%;
    margin-top: 6px;
    padding: 8px 12px;
    border: 1px dashed color-mix(in srgb, var(--brand) 45%, var(--panel-border));
    border-radius: var(--radius-sm);
    background: var(--brand-soft);
    color: var(--text);
    font: inherit;
    font-size: 13px;
    text-align: left;
    cursor: pointer;
  }
  .pickup-line b {
    color: var(--brand-strong);
  }
  .pickup-line span {
    min-width: 0;
    flex: 1;
  }
  .pickup-line em {
    font-style: normal;
    color: var(--brand-strong);
    font-weight: 700;
  }
</style>
