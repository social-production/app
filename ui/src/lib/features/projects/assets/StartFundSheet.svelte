<script lang="ts">
  import Loading from '#lib/components/loading/Loading.svelte';
  import { t } from '#lib/i18n/index.ts';
  import SegmentedChoice from '#lib/components/SegmentedChoice.svelte';
  import OverlaySheet from '#lib/components/overlay/OverlaySheet.svelte';
  import { money } from '#lib/domain/assets.ts';
  import { dayStart, fromDay } from '#lib/domain/assetRequestForm.ts';
  import { FUND_DAYS_MAX, currencyFor, parseCents } from '#lib/domain/fundForm.ts';
  import { assetManagers, type Manager } from '#lib/services/assetRequests.ts';
  import { startFund } from '#lib/services/assetWrites.ts';
  import { explain } from '#lib/services/errors.ts';

  import '#lib/components/styles/ux/assetsheet.css';

  /**
   * Start a fund (approved mockup "Fund", 3 Dec; ADR 0136): the exact price of one item, kept
   * by an asset management project and held by its body. From the manager itself it raises a
   * running cost or its own purchase.
   */
  interface Props {
    open: boolean;
    space: string;
    spaceTitle: string;
    /** This space is an asset management project. */
    isManager: boolean;
    /** What to raise money for and who keeps it, when another sheet sent you here (a
     * request's delivery goes to the group it borrows from). */
    prefill?: { title: string; keeper?: string; useUp?: boolean };
    onClose: () => void;
    onDone: () => void;
  }

  let {
    open,
    space,
    spaceTitle,
    isManager,
    prefill = { title: '' },
    onClose,
    onDone,
  }: Props = $props();

  let managers = $state<Manager[] | null>(null);
  let asked = false;
  let manager = $state<string | null>(null);
  let title = $state('');
  let link = $state('');
  let price = $state('');
  let kind = $state<'lend' | 'use'>('lend');
  let deadline = $state(dayStart(21));
  let description = $state('');
  let busy = $state(false);
  let error = $state<string>();

  $effect(() => {
    if (open && prefill.title && !title) {
      title = prefill.title;
      if (prefill.useUp) kind = 'use';
    }
  });

  $effect(() => {
    if (!open || asked) return;
    asked = true;
    assetManagers((soFar) => take(soFar, false)).then(
      (all) => take(all, true),
      (e: unknown) => {
        // What the quick copy listed is enough to go on with.
        if (!managers) error = explain(e);
      },
    );
  });

  /** `all`: nothing more is coming, so none means none, and the only one is picked for you. */
  function take(found: Manager[], all: boolean): void {
    const mine = isManager ? found.filter((x) => x.id === space) : found;
    if (!mine.length && !all) return;
    managers = mine;
    if ((all || isManager) && mine.length === 1 && mine[0]) manager = mine[0].id;
  }

  $effect(() => {
    const keeper = prefill.keeper;
    if (open && keeper && managers?.some((x) => x.id === keeper)) manager = keeper;
  });

  const chosen = $derived(managers?.find((m) => m.id === manager) ?? null);
  const currency = $derived(chosen ? currencyFor(chosen.body.jurisdictions) : 'AUD');
  const cents = $derived(parseCents(price));
  const ready = $derived(!!chosen && title.trim() !== '' && link.trim() !== '' && cents > 0);
  const keeper = $derived(chosen?.title ?? t('the commons management project'));
  const holder = $derived(chosen?.body.legalName ?? t('its holding body'));

  async function submit(): Promise<void> {
    if (!ready || !chosen || busy) return;
    busy = true;
    error = undefined;
    try {
      await startFund({
        space,
        manager: chosen.id,
        holder: chosen.body.id,
        title,
        description,
        priceLink: link,
        total: cents,
        currency,
        useUp: kind === 'use',
        // The end of the chosen day.
        deadline: fromDay(deadline) + 86_400_000 - 1,
      });
      onDone();
    } catch (e) {
      error = explain(e);
    } finally {
      busy = false;
    }
  }
</script>

{#snippet actions()}
  {#if !managers && !error}
    <Loading />
  {/if}
  <div class="sheet-actions">
    <button class="sheet-submit" type="button" disabled={!ready || busy} onclick={submit}
      >{t('Send for votes')}</button
    >
  </div>
{/snippet}

<OverlaySheet
  {open}
  title={t('Start a fund')}
  rootClass="assets-sheet"
  footer={managers?.length === 0 ? undefined : actions}
  {onClose}
>
  <p class="as-sheet-lead">
    {t('Nothing like it in the network? Raise the exact price of one item for {title}.', {
      title: spaceTitle,
    })}
  </p>
  {#if managers && managers.length === 0}
    <p class="as-sheet-note">
      {t('No commons management project is open yet: an approved holding body opens one.')}
    </p>
  {:else}
    <label class="as-field"
      ><span>{t('What to buy')}</span><input bind:value={title} maxlength="120" /></label
    >
    <div class="as-dates as-price">
      <label class="as-field"
        ><span>{t('Link to the price')}</span><input
          type="url"
          bind:value={link}
          placeholder="https://"
        /></label
      >
      <label class="as-field"
        ><span>{t('Price ({currency})', { currency })}</span><input
          inputmode="decimal"
          bind:value={price}
        /></label
      >
    </div>
    <div class="as-field">
      <span>{t('After you use it')}</span>
      <SegmentedChoice
        value={kind}
        ariaLabel={t('After you use it')}
        options={[
          { value: 'lend', label: t('Lend · it returns') },
          { value: 'use', label: t('Used up') },
        ]}
        onChange={(v) => (kind = v)}
      />
    </div>
    {#if !isManager}
      <label class="as-field">
        <span>{t('Managed by')}</span>
        <select bind:value={manager}>
          <option value={null}>{t('Choose one')}</option>
          {#each managers ?? [] as m (m.id)}
            <option value={m.id}>{m.title}</option>
          {/each}
        </select>
      </label>
    {/if}
    {#if chosen}
      <p class="as-field-line">{t('Legally held by {body}', { body: holder })}</p>
    {/if}
    <label class="as-field"
      ><span>{t('Deadline')}</span><input
        type="date"
        bind:value={deadline}
        min={dayStart(1)}
        max={dayStart(FUND_DAYS_MAX - 1)}
      /></label
    >
    <label class="as-field"
      ><span>{t('Why (optional)')}</span><input bind:value={description} maxlength="500" /></label
    >
    <ol class="as-flow">
      <li>
        {isManager
          ? t('Members vote on the fund and its deadline.')
          : t('Your members and {keeper}’s members vote on the fund and its deadline.', { keeper })}
      </li>
      <li>
        {t('People donate straight into {holder}’s account. The bar only counts confirmed money.', {
          holder,
        })}
      </li>
      <li>
        {t('At {total} it waits for purchase: {holder} buys it and posts the receipt.', {
          total: cents ? money(cents, currency) : t('the price'),
          holder,
        })}
      </li>
      <li>{t('Members approve the receipt and it joins {keeper}’s commons.', { keeper })}</li>
    </ol>
    <p class="as-sheet-small">
      {t(
        'Misses the deadline: everyone is refunded. Price goes up: members vote to enlarge it. Price goes down: members vote to refund the last donors or move the difference to another fund.',
      )}
    </p>
  {/if}
  {#if error}<p class="as-sheet-error" role="alert">{error}</p>{/if}
</OverlaySheet>
