<script lang="ts">
  import { t } from '#lib/i18n/index.ts';
  import {
    SHARE_DAYS_MAX,
    SHARE_ITEM_MAX,
    SHARE_RULES,
    type ShareForm,
  } from '#lib/domain/distribution.ts';
  import ChoiceRows from '#lib/components/create/ChoiceRows.svelte';
  import RequiredLabel from '#lib/components/create/RequiredLabel.svelte';
  import SettingSwitch from '#lib/components/settings/SettingSwitch.svelte';

  import '#lib/components/styles/ux/share.css';

  /** A distribution plan's rule (mockup §1, approved 2 Dec; ADR 0141): pick a rule, then the
   * fields it needs. Sharing starts with the activity, so a cut-off or draw is days after it
   * starts. Rotation breaks ties for every rule but open commons. */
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
                'How many in all (optional)',
              )}{:else}<RequiredLabel>{t('How many')}</RequiredLabel>{/if}
          </span>
          <input bind:value={share.quantity} inputmode="numeric" placeholder="20" />
        </label>
      {/if}
    </div>
    {#if share.rule === 'lottery' || share.rule === 'equal_shares'}
      <div class="field-grid">
        <label>
          <span>
            <RequiredLabel>
              {share.rule === 'lottery' ? t('Entries close after') : t('Cut-off after')}
            </RequiredLabel>
          </span>
          <span class="share-days">
            <input
              bind:value={share.closes}
              inputmode="numeric"
              placeholder="7"
              aria-describedby="share-days-note"
            />
            <small>{t('days')}</small>
          </span>
        </label>
        {#if share.rule === 'lottery'}
          <label>
            <span><RequiredLabel>{t('Draw after')}</RequiredLabel></span>
            <span class="share-days">
              <input
                bind:value={share.draw}
                inputmode="numeric"
                placeholder="8"
                aria-describedby="share-days-note"
              />
              <small>{t('days')}</small>
            </span>
          </label>
        {/if}
      </div>
      <p class="helper-copy" id="share-days-note">
        {t(
          'Counted from when the project moves into its activity: that is when it is made and shared. Up to {n} days.',
          { n: SHARE_DAYS_MAX },
        )}
      </p>
    {/if}
    {#if share.rule === 'first_come'}
      <p class="helper-copy">{t('Requests open when the project moves into its activity.')}</p>
    {/if}
    {#if share.rule !== 'commons'}
      <SettingSwitch
        label="Rotation breaks ties"
        note={t('Whoever missed out last time goes first next time.')}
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
