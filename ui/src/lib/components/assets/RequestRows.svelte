<script lang="ts">
  import { t } from '#lib/i18n/index.ts';
  import {
    dateSpan,
    GETTING_LABELS,
    type AssetItem,
    type AssetRequestItem,
  } from '#lib/domain/assets.ts';
  import type { Proposal } from '#lib/domain/governance.ts';
  import { LOAN_STATES } from '#lib/domain/loans.ts';

  import ThingPic from './ThingPic.svelte';
  import '#lib/components/styles/ux/things.css';

  /** Requests to use assets: what, when, and Vote while one is open. The whole row opens the thing
   * with its vote (owner, 29 Dec 2026), or the hand-over once it passed (owner, 24 Dec 2026). */
  interface Props {
    requests: AssetRequestItem[];
    /** The commons items this project holds, by id: their names, kinds and photos. */
    things: Map<string, AssetItem>;
    /** Finds a photo's address (`scopeImageUrl`). */
    photoUrl?: (hash: string) => Promise<string | null>;
    /** The page's open votes: a request you voted on says what you said instead of Vote. */
    votes: Proposal[];
    /** Opens what is asked for, to read about it and vote. */
    onAsked: (r: AssetRequestItem) => void;
    /** Opens a passed request's hand-over: sent and back for the manager, received for the
     * borrower (ADR 0136, 0138). */
    onLoan?: ((r: AssetRequestItem) => void) | undefined;
    /** Whose hand-over this viewer may sign; all of them when absent. */
    canLoan?: (r: AssetRequestItem) => boolean;
  }

  let { requests, things, photoUrl, votes, onAsked, onLoan, canLoan }: Props = $props();

  const TONE: Record<string, string> = {
    booked: 'use',
    out: 'use',
    overdue: 'bad',
    written_off: 'off',
  };

  const when = (r: AssetRequestItem) => dateSpan(r.from, r.until);
  const mine = (r: AssetRequestItem) => votes.find((p) => p.id === r.id)?.myVote;
  const late = (r: AssetRequestItem) => r.status === 'passed' && r.state === 'overdue';
</script>

{#snippet what(r: AssetRequestItem)}
  <b
    >{things.get(r.asset)?.name ?? (r.assetName || t('A commons item'))}{r.count > 1
      ? ` ×${r.count}`
      : ''}</b
  >
{/snippet}

<ul class="thing-list">
  {#each requests as r (r.id)}
    <li class="thing-row">
      <ThingPic
        category={things.get(r.asset)?.category}
        photo={things.get(r.asset)?.photo}
        load={photoUrl}
      />
      <span class="thing-copy">
        {#if r.status === 'open'}
          <button
            class="thing-whole"
            type="button"
            data-opens={`asked-${r.id}`}
            onclick={() => onAsked(r)}>{@render what(r)}</button
          >
        {:else if onLoan}
          <button class="thing-whole" type="button" onclick={() => onLoan(r)}
            >{@render what(r)}</button
          >
        {:else}
          {@render what(r)}
        {/if}
        <small
          >{late(r)
            ? `${t('{n} days late', { n: r.daysOverdue })}${r.forSpace ? ` · ${t('for {space}', { space: t(r.forSpace) })}` : ''} · `
            : ''}{when(r)} · {r.useUp ? t('used up') : t('lend')}{r.forUser
            ? ` · ${t('for a person')}`
            : ''}{r.getting !== 'Collect' ? ` · ${t(GETTING_LABELS[r.getting])}` : ''}</small
        >
        {#if r.note}<small>{r.note}</small>{/if}
        {#if r.status === 'open' && r.flags > 0}
          <small class="as-flag"
            >{t('{n} overdue item(s) elsewhere: a flag, not a block', { n: r.flags })}</small
          >
        {/if}
      </span>
      <span class="thing-end">
        {#if r.status === 'open' && mine(r)}
          <span class="thing-tag"
            >✓ {mine(r) === 'Yes' ? t('You voted Yes') : t('You voted No')}</span
          >
        {:else if r.status === 'open'}
          <button class="thing-act primary" type="button" onclick={() => onAsked(r)}
            >{t('Vote')}</button
          >
        {:else if r.state && LOAN_STATES[r.state]}
          <span class={`thing-tag ${TONE[r.state] ?? ''}`}>{t(LOAN_STATES[r.state] ?? '')}</span>
        {:else if r.handedOver}
          <span class="thing-tag">{t('Handed over')}</span>
        {:else}
          <span class="thing-tag">{t('Agreed')}</span>
        {/if}
        {#if onLoan && r.status === 'passed' && r.won && (canLoan?.(r) ?? true)}
          <button class="thing-act" type="button" onclick={() => onLoan(r)}>{t('Hand-over')}</button
          >
        {/if}
      </span>
    </li>
  {/each}
</ul>
