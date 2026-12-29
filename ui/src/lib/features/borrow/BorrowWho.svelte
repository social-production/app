<script lang="ts">
  import Loading from '#lib/components/loading/Loading.svelte';
  import { t } from '#lib/i18n/index.ts';
  import SegmentedChoice from '#lib/components/SegmentedChoice.svelte';
  import { myBorrowers, type Borrower } from '#lib/services/borrow.ts';

  /** Who an item is borrowed for: you, or a project or event you're in. */
  interface Props {
    who: 'me' | 'project';
    /** The project or event chosen, or null for you. */
    onSpace: (space: Borrower | null) => void;
    onError: (e: unknown) => void;
  }
  let { who = $bindable(), onSpace, onError }: Props = $props();

  let borrowers = $state.raw<Borrower[] | null>(null);
  let project = $state<string | null>(null);

  $effect(() => {
    if (who !== 'project' || borrowers) return;
    myBorrowers().then((b) => {
      borrowers = b;
      if (b.length === 1) project = b[0]?.id ?? null;
    }, onError);
  });
  $effect(() => {
    onSpace(who === 'project' ? (borrowers?.find((b) => b.id === project) ?? null) : null);
  });
</script>

<div class="as-field">
  <span>{t('Who is it for?')}</span>
  <SegmentedChoice
    value={who}
    ariaLabel={t('Who is it for?')}
    options={[
      { value: 'me', label: t('Just me') },
      { value: 'project', label: t('My project') },
    ]}
    onChange={(v) => (who = v)}
  />
</div>
{#if who === 'project'}
  {#if borrowers?.length === 0}
    <p class="as-sheet-note">{t('You’re not in a project or event that can borrow yet.')}</p>
  {:else if !borrowers}
    <Loading />
  {:else}
    <label class="as-field">
      <span>{t('Which project or event?')}</span>
      <select bind:value={project}>
        <option value={null}>{t('Choose one')}</option>
        {#each borrowers as b (b.id)}<option value={b.id}>{b.title}</option>{/each}
      </select>
    </label>
  {/if}
{/if}
