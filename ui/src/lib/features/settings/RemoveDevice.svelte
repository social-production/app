<script lang="ts">
  import OverlaySheet from '#lib/components/overlay/OverlaySheet.svelte';
  import SettingSwitch from '#lib/components/settings/SettingSwitch.svelte';
  import type { DeviceRow } from '#lib/domain/devices.ts';
  import { t } from '#lib/i18n/index.ts';
  import { phraseIsValid, splitWords } from '#lib/services/account.ts';
  import { removeRow, WrongWordsError } from '#lib/services/devices.ts';
  import { explain } from '#lib/services/errors.ts';

  /** Taking a lost or sold device away (approved screen, 23 Dec 2026; ADR 0175). It takes the 24
   * words, so a thief can't remove you instead. */
  interface Props {
    row: DeviceRow;
    /** Devices this one let in, which go with it unless kept. */
    others: DeviceRow[];
    onClose: () => void;
    onDone: (name: string) => void;
  }
  let { row, others, onClose, onDone }: Props = $props();

  let text = $state('');
  let kept = $state<string[]>([]);
  let busy = $state(false);
  let error = $state('');

  const words = $derived(splitWords(text));
  // The one in your hands stays: it is the one asking.
  const asked = $derived(others.filter((o) => !o.this));

  async function remove(): Promise<void> {
    busy = true;
    error = '';
    try {
      const gone = asked.filter((o) => !kept.includes(o.id)).map((o) => o.id);
      await removeRow(row, gone, words);
      onDone(row.name);
    } catch (e) {
      error =
        e instanceof WrongWordsError
          ? t('Those are another account’s words. Use the 24 words of this one.')
          : explain(e);
      busy = false;
    }
  }
</script>

<OverlaySheet
  open
  title={t('Remove “{device}”?', { device: row.name })}
  labelledById="remove-device"
  rootClass="setting-sheet"
  {onClose}
>
  {#if row.kind === 'browser'}
    <p class="setting-hint">{t('It will be signed out of your account.')}</p>
  {:else}
    <p class="setting-hint">{t('It can’t post, vote or act as you any more.')}</p>
    <p class="device-note">
      {t(
        'It keeps what it already downloaded, and may still get new messages in private chats it was in. If it was stolen, tell the people in those chats.',
      )}
    </p>
  {/if}
  {#each asked as other (other.id)}
    <SettingSwitch
      label={t('Keep {device}', { device: other.name })}
      note={t('It was added with the one you are removing.')}
      checked={kept.includes(other.id)}
      onToggle={() =>
        (kept = kept.includes(other.id) ? kept.filter((k) => k !== other.id) : [...kept, other.id])}
    />
  {/each}
  <label class="device-words">
    <span>{t('Your 24 words')}</span>
    <textarea
      bind:value={text}
      rows="4"
      autocapitalize="none"
      spellcheck="false"
      placeholder={t('Type or paste them')}></textarea>
  </label>
  {#if error}<p class="setting-hint error" role="alert">{error}</p>{/if}
  {#snippet footer()}
    <div class="sheet-actions">
      <button
        class="sheet-submit danger"
        type="button"
        disabled={busy || !phraseIsValid(words)}
        onclick={() => void remove()}>{busy ? t('Removing…') : t('Remove device')}</button
      >
    </div>
  {/snippet}
</OverlaySheet>
