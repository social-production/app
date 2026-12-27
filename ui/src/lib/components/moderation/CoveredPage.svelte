<script lang="ts">
  import { isCovered, type Moderation } from '#lib/domain/moderation.ts';

  import CoveredNote from './CoveredNote.svelte';
  import RemovedNote from './RemovedNote.svelte';
  import ReportControl from './ReportControl.svelte';

  /** All that a removed or covered item's own page shows: the note, and while it is only covered
   *  the ⋮ menu to vote on the report (ADR 0184). */
  interface Props {
    id: string;
    itemLabel: string;
    state: { value: Moderation; set: (next: Moderation) => void };
    /** Who wrote it: they can't vote on it. */
    by?: string | undefined;
  }

  let { id, itemLabel, state, by = '' }: Props = $props();

  const covered = $derived(isCovered(state.value));
</script>

<section class="hero-card" class:covered-page={covered}>
  {#if covered}
    <div class="covered-menu">
      <ReportControl
        {id}
        {itemLabel}
        moderation={state.value}
        owner={by}
        onChange={(next) => state.set(next)}
      />
    </div>
    <CoveredNote />
  {:else}<RemovedNote moderation={state.value} />{/if}
</section>
