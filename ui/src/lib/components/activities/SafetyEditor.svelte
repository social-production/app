<script lang="ts">
  import { t } from '#lib/i18n/index.ts';
  import ToolbarIcon from '#lib/components/icons/ToolbarIcon.svelte';
  import SettingSwitch from '#lib/components/settings/SettingSwitch.svelte';
  import {
    NEED_LABELS,
    OTHER_MAX,
    SAFETY_NEEDS,
    TICKET_MAX,
    noSafety,
    type Safety,
    type SafetyNeed,
  } from '#lib/domain/safety.ts';

  import '#lib/components/styles/settings.css';
  import '#lib/components/styles/ux/safety.css';

  /** The organiser's one optional switch on "Who's needed?" (approved drawing, 23 Dec 2026;
   * ADR 0170): what people must have, ticked before they join. */
  let { safety, onChange }: { safety: Safety | null; onChange: (s: Safety | null) => void } =
    $props();

  // Turned off and on again, the choices come back.
  let kept = noSafety();

  function flip(): void {
    if (safety) kept = safety;
    onChange(safety ? null : kept);
  }

  function pick(need: SafetyNeed): void {
    if (!safety) return;
    const on = safety.needs.includes(need);
    const needs = on ? safety.needs.filter((n) => n !== need) : [...safety.needs, need];
    onChange({ ...safety, needs });
  }
</script>

<section class="safety-editor">
  <div class="safety-switch settings-scope">
    <ToolbarIcon name="safety" />
    <SettingSwitch
      label={t('This needs safety steps')}
      note={safety
        ? t('People tick these before they join')
        : t('Gear, training or a licence people must have')}
      checked={!!safety}
      onToggle={flip}
    />
  </div>
  {#if safety}
    {@const s = safety}
    <b id="safety-needs">{t('What must people have?')}</b>
    <div class="safety-chips" role="group" aria-labelledby="safety-needs">
      {#each SAFETY_NEEDS as need (need)}
        {@const on = s.needs.includes(need)}
        <button type="button" class:on aria-pressed={on} onclick={() => pick(need)}
          >{#if on}<ToolbarIcon name="check" />{/if}{NEED_LABELS[need]}</button
        >
      {/each}
    </div>
    {#if s.needs.includes('ticket')}
      <label class="safety-field">
        <b>{t('Which licence or ticket?')}</b>
        <input
          maxlength={TICKET_MAX}
          value={s.ticket}
          oninput={(e) => onChange({ ...s, ticket: e.currentTarget.value })}
        />
      </label>
    {/if}
    <label class="safety-field">
      <b>{t('Anything else?')} <span>{t('(optional)')}</span></b>
      <input
        maxlength={OTHER_MAX}
        value={s.other}
        oninput={(e) => onChange({ ...s, other: e.currentTarget.value })}
      />
    </label>
    <p>{t('You are responsible for following the safety laws where you are.')}</p>
  {/if}
</section>
