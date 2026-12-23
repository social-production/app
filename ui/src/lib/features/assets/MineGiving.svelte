<script lang="ts">
  import { plural, t } from '#lib/i18n/index.ts';
  import { resolve } from '$app/paths';
  import { shortDate } from '#lib/domain/botReview.ts';
  import { STAGE_LABELS, money } from '#lib/domain/assets.ts';
  import type { BuyingFor, MyDonation } from '#lib/services/myAssets.ts';

  /** Mine's second column: the holding bodies you buy for and your named donations. */
  let { buying, donations }: { buying: BuyingFor[]; donations: MyDonation[] } = $props();

  const stage = (d: MyDonation) =>
    d.refunded ? t('Refunded') : t(STAGE_LABELS[d.fund.stage] ?? d.fund.stage);
  const tone = (d: MyDonation) =>
    d.refunded || ['refunded', 'rejected'].includes(d.fund.stage)
      ? 'off'
      : d.fund.stage === 'buying'
        ? 'use'
        : '';
</script>

{#if buying.length || donations.length}
  <section>
    {#if buying.length}
      <h2 class="thing-head">{t('You buy for')}<small>{buying.length}</small></h2>
      <ul class="fund-cards">
        {#each buying as b (b.id)}
          {@const page = resolve('/assets/bodies/[id]', { id: b.id })}
          <li>
            <span class="fund-card-line">
              <a href={page}><b>{b.name}</b></a>
              {#if b.waiting}<span class="thing-tag use">{t('{n} to buy', { n: b.waiting })}</span
                >{/if}
            </span>
            <span class="fund-card-line">
              <small
                >{b.waiting
                  ? plural(
                      b.waiting,
                      '{n} fund is full and waiting for you',
                      '{n} funds are full and waiting for you',
                    )
                  : t('Nothing to buy right now')}</small
              >
            </span>
            <span class="fund-card-acts">
              <a class="thing-act" href={page + '#pay'}>{t('Payment options')}</a>
              {#if b.waiting}<a class="thing-act primary" href={page}>{t('Record a payment')}</a
                >{/if}
            </span>
          </li>
        {/each}
      </ul>
    {/if}

    {#if donations.length}
      <h2 class="thing-head">{t('Your donations')}<small>{donations.length}</small></h2>
      <ul class="fund-cards">
        {#each donations as d, i (i)}
          {@const f = d.fund}
          <li>
            <span class="fund-card-line">
              <b>{f.title}</b><span class={`thing-tag ${tone(d)}`}>{stage(d)}</span>
            </span>
            {#if !d.refunded && f.stage === 'raising'}
              <span class="as-bar" aria-hidden="true"
                ><i style:width="{Math.min(100, (f.raised / Math.max(1, f.total)) * 100)}%"
                ></i></span
              >
            {/if}
            <span class="fund-card-line">
              <small
                >{t('{group} · you gave {amount} on {date}', {
                  group: f.managerTitle,
                  amount: money(d.amount, f.currency),
                  date: shortDate(d.at),
                })}<br />{d.refunded
                  ? t('{amount} back', { amount: money(d.amount, f.currency) })
                  : t('{raised} of {total}', {
                      raised: money(f.raised, f.currency),
                      total: money(f.total, f.currency),
                    })}</small
              >
            </span>
          </li>
        {/each}
      </ul>
      <p class="assets-soft small">
        {t(
          'Only donations you made with your name show here. A private donation’s donor is sealed so only the holding body can read it, for refunds.',
        )}
      </p>
    {/if}
  </section>
{/if}
