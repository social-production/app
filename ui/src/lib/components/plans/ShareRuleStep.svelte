<script lang="ts">
  import { t } from '#lib/i18n/index.ts';
  import { SHARE_ITEM_MAX, SHARE_RULES, type ShareForm } from '#lib/domain/distribution.ts';
  import ChoiceRows from '#lib/components/create/ChoiceRows.svelte';
  import RequiredLabel from '#lib/components/create/RequiredLabel.svelte';
  import SettingSwitch from '#lib/components/settings/SettingSwitch.svelte';

  import '#lib/components/styles/ux/share.css';

  /** A distribution plan's rule (mockup §1, approved 2 Dec; ADR 0141, owner 9 Dec): pick a
   * rule, then the fields it needs. People join a standing list; each hand-out activity serves
   * it by the rule. Rotation breaks a lottery's ties. */
  let { share = $bindable() }: { share: ShareForm } = $props();

  // A queue, dice, an equal split and a shelter.
  const ICONS = {
    first_come: 'M4 7h10M4 12h7M4 17h4M17 5v14M14 16l3 3 3-3',
    lottery: 'M4 4h16v16H4zM9 9h.01M15 15h.01M15 9h.01M9 15h.01',
    equal_shares: 'M12 4a8 8 0 1 0 0 16a8 8 0 1 0 0-16M12 4v16M4 12h16',
    commons: 'M4 19V7l8-4 8 4v12M9 19v-6h6v6',
  } as const;
  const NONE = 'M5 12h14';
</script>

<ChoiceRows
  value={share.rule}
  ariaLabel={t('Distribution rule')}
  options={[
    ...SHARE_RULES.map((r) => ({
      value: r.value,
      label: t(r.label),
      hint: t(r.hint),
      icon: ICONS[r.value],
    })),
    {
      value: '' as const,
      label: t('No rule'),
      hint: t('Simply published, or said in the description.'),
      icon: NONE,
    },
  ]}
  onChange={(value) => (share.rule = value)}
/>

{#if share.rule !== ''}
  <div class="share-fields">
    <div class="field-grid">
      <label>
        <span><RequiredLabel>{t('What’s shared')}</RequiredLabel></span>
        <input
          bind:value={share.item}
          maxlength={SHARE_ITEM_MAX}
          placeholder={t('Veggie boxes')}
          aria-required="true"
        />
      </label>
      {#if share.rule !== 'commons'}
        <label>
          <span>
            {#if share.rule === 'equal_shares'}{t(
                'How many each hand-out (optional)',
              )}{:else}<RequiredLabel>{t('How many each hand-out')}</RequiredLabel>{/if}
          </span>
          <input bind:value={share.quantity} inputmode="numeric" placeholder="20" />
        </label>
      {/if}
    </div>
    {#if share.rule !== 'commons'}
      <p class="helper-copy">
        {t(
          'People join a list on Take part whenever they like. Each hand-out activity, planned on a stage of this plan, serves the list by this rule. Whoever takes a role at the hand-out, or the receiver, ticks people off, which takes them off the list.',
        )}
      </p>
    {/if}
    {#if share.rule === 'lottery'}
      <SettingSwitch
        label="Rotation breaks ties"
        note={t('Whoever missed out at the last hand-out is drawn first.')}
        checked={share.rotation}
        onToggle={() => (share.rotation = !share.rotation)}
      />
    {/if}
  </div>
{/if}
<p class="helper-copy">
  {t(
    'Still to talk about: by need, and standing orders. Nothing is priced or weighted by hours worked.',
  )}
</p>
