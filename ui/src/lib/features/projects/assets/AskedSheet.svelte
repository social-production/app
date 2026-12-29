<script lang="ts">
  import { resolve } from '$app/paths';
  import { t } from '#lib/i18n/index.ts';
  import ThingAbout from '#lib/components/assets/ThingAbout.svelte';
  import VoteChoiceBar from '#lib/components/governance/VoteChoiceBar.svelte';
  import VoteKicker from '#lib/components/governance/VoteKicker.svelte';
  import VoteTally from '#lib/components/governance/VoteTally.svelte';
  import OverlaySheet from '#lib/components/overlay/OverlaySheet.svelte';
  import type { AssetRequestItem } from '#lib/domain/assets.ts';
  import { shortDate } from '#lib/domain/botReview.ts';
  import type { Proposal, VoteChoice } from '#lib/domain/governance.ts';
  import { relativeTime } from '#lib/domain/time.ts';
  import type { NetworkAsset } from '#lib/services/networkAssets.ts';
  import { scopeImageUrl } from '#lib/services/scopeImages.ts';

  import '#lib/components/styles/governance.css';

  /** Something asked for, from "Needs attention" (owner, 29 Dec 2026: it opened Take part): the
   * thing itself, who wants it and why, then No and Yes. */
  interface Props {
    request: AssetRequestItem;
    /** Unknown until the project that keeps it is read. */
    thing: NetworkAsset | undefined;
    /** The vote on it; unknown until the page has read its votes. */
    proposal: Proposal | undefined;
    /** Who asked, by name. */
    asker: string | undefined;
    canVote: boolean;
    onVote: (proposal: Proposal, choice: VoteChoice) => void;
    onClose: () => void;
  }
  let { request, thing, proposal, asker, canVote, onVote, onClose }: Props = $props();

  const meta = $derived(
    [asker, proposal && relativeTime(proposal.createdAt)].filter(Boolean).join(' · '),
  );

  function cast(choice: VoteChoice): void {
    if (proposal) onVote(proposal, choice);
    onClose();
  }
</script>

{#snippet vote()}
  <VoteChoiceBar docked mine={proposal?.myVote ?? null} onChoose={cast} />
{/snippet}

<OverlaySheet
  open
  title={thing?.name ?? (request.assetName || t('A commons item'))}
  labelledById="asked-sheet-title"
  rootClass="setting-sheet thing-sheet"
  footer={canVote && proposal ? vote : undefined}
  {onClose}
>
  {#snippet kicker()}<VoteKicker label={t('Borrow from the commons')} {meta} />{/snippet}
  <div class="thing-sheet-body">
    {#if thing}
      <ThingAbout
        {thing}
        managerHref={resolve('/projects/[id]', { id: thing.manager })}
        holderHref={resolve('/assets/bodies/[id]', { id: thing.holderId })}
        photoUrl={scopeImageUrl}
        onLeave={onClose}
      />
    {/if}
    <p>
      {request.forSpace ? t('For {space}', { space: t(request.forSpace) }) : t('For a person')} ·
      {request.useUp ? t('used up') : t('lend')}{request.count > 1 ? ` ×${request.count}` : ''} ·
      {shortDate(request.from)}{request.until
        ? ` – ${t('back by {date}', { date: shortDate(request.until) })}`
        : ''}
    </p>
    {#if request.note}
      <blockquote class="vote-why"><small>{t('Why')}</small>{request.note}</blockquote>
    {/if}
    {#if request.flags > 0}
      <small class="as-flag"
        >{t('{n} overdue item(s) elsewhere: a flag, not a block', { n: request.flags })}</small
      >
    {/if}
    {#if proposal}
      <VoteTally yes={proposal.yes} no={proposal.no} population={proposal.population} />
    {/if}
    {#if !canVote}<small>{t('Members vote on these. Join to take part.')}</small>{/if}
  </div>
</OverlaySheet>
