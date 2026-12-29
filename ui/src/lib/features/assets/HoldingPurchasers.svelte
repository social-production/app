<script lang="ts">
  import Loading from '#lib/components/loading/Loading.svelte';
  import { t } from '#lib/i18n/index.ts';
  import { untrack } from 'svelte';
  import { nameIn } from '#lib/domain/people.ts';
  import { resolve } from '$app/paths';
  import PeoplePicker from '#lib/components/create/PeoplePicker.svelte';
  import ConfirmDialog from '#lib/components/overlay/ConfirmDialog.svelte';
  import type { HoldingBody } from '#lib/domain/holding.ts';
  import type { Contact } from '#lib/domain/messages.ts';
  import { explain } from '#lib/services/errors.ts';
  import { changePurchasers } from '#lib/services/holding.ts';
  import { contacts } from '#lib/services/messages.ts';
  import { namesFor } from '#lib/services/names.ts';

  /**
   * A holding body's purchasers (approved mockup): they spend from its bank account. Any
   * purchaser adds others; only the founder removes them or hands the founder role over.
   */
  interface Props {
    body: HoldingBody;
    me: string;
    /** Purchases made, by purchaser: funds done with their receipt. */
    purchases?: Record<string, number>;
    onChanged: () => Promise<void>;
  }

  let { body, me, purchases = {}, onChanged }: Props = $props();

  let names = $state<Record<string, string>>({});
  let adding = $state(false);
  let error = $state<string>();
  let pending = $state<{ change: 'remove' | 'hand_over'; agent: string } | null>(null);

  $effect(() => {
    const { purchasers } = body;
    untrack(() => void namesFor(purchasers, (agent, name) => (names[agent] = name)));
  });

  const founder = $derived(body.founder === me);
  const purchaser = $derived(body.purchasers.includes(me));
  const nameOf = (a: string) => nameIn(names, a);

  async function search(query: string): Promise<Contact[]> {
    const needle = query.trim().toLowerCase();
    return (await contacts())
      .filter((c) => !body.purchasers.includes(c.agent) && c.name.toLowerCase().includes(needle))
      .slice(0, 6);
  }

  async function change(kind: 'add' | 'remove' | 'hand_over', agent: string): Promise<void> {
    error = undefined;
    try {
      await changePurchasers(body.id, kind, agent);
      adding = false;
      await onChanged();
    } catch (e) {
      error = explain(e);
    }
  }
</script>

<h2>{t('Purchasers · {n}', { n: body.purchasers.length })}</h2>
<p class="assets-soft">
  {t(
    'They can spend from its bank account. They’re told when a fund is full and buy the item. Any purchaser can add others.',
  )}
</p>
{#if !body.purchasers.every((a) => a in names)}<Loading />{:else}<ul class="hb-people">
    {#each body.purchasers as agent (agent)}
      <li>
        <a href={resolve('/profile/[agent]', { agent })}>{nameOf(agent)}</a>
        {#if agent === body.founder}<span class="assets-soft">{t('founder')}</span>{/if}
        <span class="assets-soft hb-buys">{t('{n} purchases', { n: purchases[agent] ?? 0 })}</span>
        {#if founder && agent !== me}
          <span class="hb-people-actions">
            <button type="button" onclick={() => (pending = { change: 'hand_over', agent })}
              >{t('Make founder')}</button
            >
            <button
              type="button"
              class="danger"
              onclick={() => (pending = { change: 'remove', agent })}>{t('Remove')}</button
            >
          </span>
        {/if}
      </li>
    {/each}
  </ul>{/if}
{#if error}<p class="assets-error" role="alert">{error}</p>{/if}
{#if purchaser}
  {#if adding}
    <PeoplePicker
      label={t('Add a purchaser')}
      placeholder={t('Type a username')}
      selected={[]}
      {search}
      onAdd={(c) => void change('add', c.agent)}
      onRemove={() => {}}
    />
  {:else}
    <button class="assets-link" type="button" onclick={() => (adding = true)}
      >{t('+ Add a purchaser')}</button
    >
  {/if}
{/if}

<ConfirmDialog
  open={!!pending}
  title={pending?.change === 'remove'
    ? t('Remove {name} as a purchaser?', { name: nameOf(pending.agent) })
    : t('Make {name} the founder?', { name: pending ? nameOf(pending.agent) : '' })}
  body={pending?.change === 'remove'
    ? t('They can no longer spend from the body’s account. The change shows in its history.')
    : t('Only the founder removes purchasers. You stay a purchaser.')}
  confirmLabel={pending?.change === 'remove' ? t('Remove') : t('Make founder')}
  danger={pending?.change === 'remove'}
  onSettle={(ok) => {
    const p = pending;
    pending = null;
    if (ok && p) void change(p.change, p.agent);
  }}
/>
