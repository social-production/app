<script lang="ts">
  import { t } from '#lib/i18n/index.ts';
  import { ruleLabel, shareWhen, type ShareRule } from '#lib/domain/distribution.ts';
  import {
    amountLabel,
    followable,
    itemLabel,
    pastUseBy,
    pickups,
    type Pickup,
  } from '#lib/domain/stock.ts';
  import { cachedPerson } from '#lib/services/people.ts';
  import type { Here } from '#lib/services/stock.ts';

  import BatchInfoSheet from './BatchInfoSheet.svelte';
  import BatchPic from './BatchPic.svelte';
  import BatchSheet from './BatchSheet.svelte';
  import ItemSheet from './ItemSheet.svelte';
  import StockRow from './StockRow.svelte';
  import { StockState } from './stockState.svelte.ts';

  import '#lib/components/styles/ux/share.css';
  import '#lib/components/styles/ux/stock.css';

  /**
   * What the project has produced, under the Activity calendar (ADR 0141, owner 9 Dec; mockup
   * screens 2, 8 and 11): each batch with its own button and its own list, deliveries on their
   * way here or from here, and a flag on anything past its use-by date until a member checks it.
   * The + menu's "Produced for distribution" opens the batch form through `register`.
   */
  interface Props {
    here: Here;
    /** Hands the parent a way to open the batch form, and whether the plan allows any. */
    register: (open: (() => void) | null) => void;
    /** Plan a drop-off activity for a delivery. */
    onDropOff: () => void;
    /** Changes whenever the project's sessions do, to reload the stock. */
    changes?: number;
    /** Tells the Produced tab how many batches and deliveries there are. */
    onCount?: (n: number, pickups: Record<string, Pickup>) => void;
  }

  let { here, register, onDropOff, changes = 0, onCount }: Props = $props();

  const stock = new StockState(() => here.id);
  let names = $state<Record<string, string>>({});
  let picks = $state<Record<string, ShareRule>>({});
  const now = Date.now();

  // Reload when the project's sessions change (a new hand-out) and every half minute, so lists
  // and the next hand-out stay current while the tab is open (walkthrough, 9 Dec).
  $effect(() => {
    void here.id;
    void changes;
    void stock.load();
  });
  $effect(() => {
    const timer = setInterval(() => void stock.load(), 30_000);
    return () => clearInterval(timer);
  });
  $effect(() => {
    register(stock.methods.length > 0 ? () => (stock.registering = true) : null);
  });
  $effect(() => {
    const authors = [...new Set(stock.items.map((s) => s.author))];
    void Promise.all(authors.map(cachedPerson)).then(
      (people) =>
        (names = Object.fromEntries(
          people.filter((p) => p.profile?.name).map((p) => [p.agent, p.profile?.name ?? '']),
        )),
      () => undefined,
    );
  });

  const shown = $derived(
    stock.shown.filter((s) => s.status !== 'incoming' && s.status !== 'arriving'),
  );
  $effect(() => onCount?.(shown.length + stock.incoming.length, pickups(shown, stock.me)));
  const flagged = $derived(shown.filter((s) => pastUseBy(s, now)));
  const next = $derived(
    shown
      .map((s) => s.view?.handOut)
      .filter((h) => !!h && h.endsAt / 1000 >= now)
      .sort((a, b) => (a?.startsAt ?? 0) - (b?.startsAt ?? 0))[0],
  );
  const open = $derived(stock.open);
</script>

{#if stock.incoming.length > 0}
  <section class="stock-card incoming" aria-label={t('Incoming')}>
    <header>
      <b>{t('Incoming')}</b>
      <small>{t('{n} on the way', { n: stock.incoming.length })}</small>
    </header>
    {#each stock.incoming as s (s.id)}
      <div class="stock-row arrive">
        <span class="stock-open">
          <BatchPic photo={s.batch.photo} />
          <span class="stock-copy">
            <b>{amountLabel(s.batch.amount, s.batch.unit)} {s.batch.item}</b>
            <small>
              {t('from {name}', { name: s.batch.from?.name ?? '' })}
              {#if s.arrival}· {ruleLabel(s.arrival.method)}{/if}
            </small>
          </span>
        </span>
        {#if s.arrival}
          <button class="stock-chip warn" type="button" onclick={() => (stock.openId = s.id)}
            >{s.vote?.myVote ? t('Voting') : t('Vote')}</button
          >
        {:else}
          <div class="stock-arrive">
            {#if stock.arrivalMethods.length > 1}
              <select
                class="stock-pick"
                aria-label={t('How it’s shared here')}
                bind:value={picks[s.id]}
              >
                {#each stock.arrivalMethods as m (m)}<option value={m}>{ruleLabel(m)}</option
                  >{/each}
              </select>
            {/if}
            <button
              class="stock-chip join"
              type="button"
              disabled={stock.busy || stock.arrivalMethods.length === 0}
              onclick={() => {
                const m = picks[s.id] ?? stock.arrivalMethods[0];
                if (m) void stock.arrived(s.id, m);
              }}>{t('It arrived')}</button
            >
          </div>
        {/if}
      </div>
    {/each}
    <p class="share-note">
      {stock.arrivalMethods.length === 0
        ? t('This project’s distribution plan needs a method other than delivery to take it in.')
        : t(
            'Deliveries stay here until members vote that it arrived, so both projects can see what’s missing. Then it joins this project’s stock, shared the way you picked.',
          )}
    </p>
  </section>
{/if}

{#if shown.length > 0 || stock.methods.length > 0}
  <section class="stock-card" aria-label={t('Produced')}>
    <header>
      <b>{t('Produced')}</b>
      <small>
        {next
          ? t('Next hand-out {when}', { when: shareWhen(next.startsAt) })
          : t('Next hand-out not planned')}
      </small>
    </header>
    {#each shown as s (s.id)}
      <StockRow
        item={s}
        {now}
        busy={stock.busy}
        onOpen={() => (stock.openId = s.id)}
        onClaim={() => void stock.claim(s.id)}
      />
    {:else}
      <p class="share-note">
        {t('Nothing produced yet. Add what was made from the + menu; members confirm it.')}
      </p>
    {/each}
    {#each flagged as s (s.id)}
      <div class="stock-flag" role="alert">
        <p>
          <b>{t('{item} is past its use-by date.', { item: itemLabel(s) })}</b>
          {t('Is it still good? A member checks it.')}
        </p>
        <div class="stock-flag-actions">
          <button type="button" disabled={stock.busy} onclick={() => stock.checkUseBy(s.id, false)}
            >{t('Still good')}</button
          >
          <button
            class="danger"
            type="button"
            disabled={stock.busy}
            onclick={() => stock.checkUseBy(s.id, true)}>{t('Mark as gone off')}</button
          >
        </div>
      </div>
    {/each}
    {#if shown.length > 0}
      <p class="share-note">{t('Each batch is its own item. Tap one to see its list.')}</p>
    {/if}
    {#if stock.error}<p class="share-error" role="alert">{stock.error}</p>{/if}
  </section>
{/if}

<ItemSheet
  project={here.id}
  view={open?.view && open.status === 'in-stock' ? open.view : null}
  title={open ? itemLabel(open) : ''}
  me={stock.me}
  onChanged={stock.refresh}
  onClose={() => (stock.openId = null)}
/>
<BatchInfoSheet
  item={open && !(open.view && open.status === 'in-stock') ? open : null}
  busy={stock.busy}
  {names}
  onVote={(c) => open && void stock.vote(open.arrival?.id ?? open.id, c)}
  onDropOff={() => ((stock.openId = null), onDropOff())}
  onClose={() => (stock.openId = null)}
/>
<BatchSheet
  open={stock.registering}
  {here}
  methods={stock.methods}
  earlier={followable(stock.items)}
  onClose={() => (stock.registering = false)}
  onDone={() => ((stock.registering = false), void stock.load())}
/>
