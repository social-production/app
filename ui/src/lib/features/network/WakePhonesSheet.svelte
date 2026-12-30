<script lang="ts">
  import { t } from '#lib/i18n/index.ts';
  import OverlaySheet from '#lib/components/overlay/OverlaySheet.svelte';
  import { explain } from '#lib/services/errors.ts';
  import { applyPushRelay, setPushRelayKeys } from '#lib/services/pushRelays.ts';

  /**
   * Offer this computer to wake people's phones and pass calls on (a relay, ADR 0150 and 0209).
   * Members vote first, once for both jobs; the box for the key to wake phones shows only once they
   * said yes (`accepted`). Keys stay on this computer.
   */
  interface Props {
    accepted: boolean;
    onClose: () => void;
    onChanged: () => void;
  }

  let { accepted, onClose, onChanged }: Props = $props();

  let name = $state('');
  let area = $state('');
  let key = $state('');
  let busy = $state(false);
  let done = $state<string>();
  let error = $state<string>();

  const full = $derived(accepted ? !!key.trim() : !!name.trim() && !!area.trim());

  function parsed(): unknown {
    try {
      return JSON.parse(key) as unknown;
    } catch {
      throw new Error(t('That isn’t the whole key. Copy all of it and paste it again.'));
    }
  }

  async function submit(): Promise<void> {
    busy = true;
    error = undefined;
    try {
      if (accepted) {
        await setPushRelayKeys(parsed());
        done = t('Saved. This computer starts waking phones the next time the app opens.');
      } else {
        await applyPushRelay(name.trim(), area.trim());
        done = t('Asked. Members are voting on this computer.');
      }
      onChanged();
    } catch (e) {
      error = explain(e);
    } finally {
      busy = false;
    }
  }
</script>

<OverlaySheet
  open
  title={accepted ? t('Members said yes') : t('Offer this computer')}
  rootClass="help-sheet"
  {onClose}
>
  {#if done}
    <p class="help-ok" role="status">{done}</p>
  {:else if accepted}
    <label class="help-field">
      <b>{t('Paste the key you were given')}</b>
      <textarea bind:value={key} rows="4" spellcheck="false"></textarea>
      <small>{t('It stays on this computer.')}</small>
    </label>
  {:else}
    <p>
      {t(
        'One vote covers both jobs: waking people’s phones and passing calls on. Both need a computer that stays on.',
      )}
    </p>
    <label class="help-field">
      <b>{t('What should we call it?')}</b>
      <input bind:value={name} maxlength="60" />
    </label>
    <label class="help-field">
      <b>{t('Where is it?')}</b>
      <input bind:value={area} maxlength="60" />
    </label>
    <p>
      {t('If members agree, you choose which jobs to turn on. Nothing changes until then.')}
    </p>
  {/if}
  {#if error}<p class="help-note" role="alert">{error}</p>{/if}

  {#snippet footer()}
    {#if !done}
      <div class="sheet-actions">
        <button
          class="sheet-submit"
          type="button"
          disabled={!full || busy}
          onclick={() => void submit()}>{accepted ? t('Save key') : t('Ask members')}</button
        >
      </div>
    {/if}
  {/snippet}
</OverlaySheet>
