<script lang="ts">
  import { t } from '#lib/i18n/index.ts';
  import { resolve } from '$app/paths';
  import OverlaySheet from '#lib/components/overlay/OverlaySheet.svelte';
  import VoteChoiceBar from '#lib/components/governance/VoteChoiceBar.svelte';
  import VoteTally from '#lib/components/governance/VoteTally.svelte';
  import { ruleLabel } from '#lib/domain/distribution.ts';
  import type { VoteChoice } from '#lib/domain/governance.ts';
  import { amountLabel, itemLabel, type StockItem } from '#lib/domain/stock.ts';
  import { shareWhen } from '#lib/domain/distribution.ts';

  import BatchPic from './BatchPic.svelte';

  import '#lib/components/styles/ux/stock.css';

  /**
   * A batch that isn't on a list (mockup screens 5 and 10): members confirm a new one with the
   * usual vote; one going to another project says how it gets there (a drop-off activity, or a
   * delivery service) and stays "On the way" in both projects until a member there says it
   * arrived; nothing expires (owner, 9 Dec). A delivery here is voted in the same way.
   */
  interface Props {
    item: StockItem | null;
    busy: boolean;
    names: Record<string, string>;
    onVote: (choice: VoteChoice) => void;
    onDropOff: () => void;
    onClose: () => void;
  }

  let { item, busy, names, onVote, onDropOff, onClose }: Props = $props();

  const title = $derived(
    !item
      ? ''
      : item.status === 'voting'
        ? t('Confirm: {what}', { what: itemLabel(item) })
        : item.status === 'arriving'
          ? t('Did it arrive? {what}', { what: itemLabel(item) })
          : itemLabel(item),
  );
  const voting = $derived(item?.status === 'voting' || item?.status === 'arriving');
  const to = $derived(item?.batch.to ?? null);
  /** Search for a delivery service: a request goes from its page. */
  function findService(): string {
    return `${resolve('/search')}?q=delivery&type=project`;
  }
</script>

{#snippet vote()}
  {#if item?.vote}
    <VoteChoiceBar docked mine={item.vote.myVote} disabled={busy} onChoose={onVote} />
  {/if}
{/snippet}

<OverlaySheet
  open={item !== null}
  {title}
  rootClass="item-sheet"
  footer={voting ? vote : undefined}
  {onClose}
>
  {#if item}
    <div class="batch-head">
      <BatchPic photo={item.batch.photo} big />
      <p>
        <b>{amountLabel(item.batch.amount, item.batch.unit)} {item.batch.item}</b>
        <small>
          {t('Added by {name}', { name: names[item.author] ?? t('a member') })}
          {#if item.batch.useBy}
            · {t('use by {when}', { when: shareWhen(item.batch.useBy) })}{/if}
          {#if item.batch.method}· {ruleLabel(item.batch.method)}{/if}
        </small>
      </p>
    </div>
    {#if voting && item.vote}
      <VoteTally yes={item.vote.yes} no={item.vote.no} population={item.vote.population} />
      <p class="share-note">
        {item.arrival
          ? t(
              'Members confirm it arrived from {name}. Then it’s in stock here, shared by {method}.',
              {
                name: item.batch.from?.name ?? '',
                method: ruleLabel(item.arrival.method),
              },
            )
          : t(
              'Members confirm it was made. Then it’s in stock as its own item, with its own list.',
            )}
      </p>
    {:else if to && item.status === 'on-the-way'}
      <h3 class="batch-h">{t('How will it get there?')}</h3>
      <button class="batch-opt" class:on={!to.service} type="button" onclick={onDropOff}>
        <b>{t('We deliver it')}</b>
        <small>{t('Plan a drop-off activity. Whoever takes its role takes it over.')}</small>
      </button>
      <!-- eslint-disable-next-line svelte/no-navigation-without-resolve -- built from resolve('/search') -->
      <a class="batch-opt" class:on={to.service} href={findService()}>
        <b>{t('Ask a delivery service')}</b>
        <small>{t('Find a delivery service and request a pick-up from its page.')}</small>
      </a>
      <p class="share-note">
        {t(
          'Until {name} says it arrived, it stays here as “On the way”, in both projects. Nothing expires: members of either project can chase it up in chat.',
          { name: to.name },
        )}
      </p>
    {:else if to && item.status === 'delivered'}
      <p class="share-note">{t('{name} confirmed it arrived.', { name: to.name })}</p>
    {:else if item.status === 'gone-off'}
      <p class="share-note">{t('A member marked it gone off after its use-by date.')}</p>
    {:else if item.status === 'rejected'}
      <p class="share-note">{t('Members didn’t confirm it.')}</p>
    {/if}
  {/if}
</OverlaySheet>
