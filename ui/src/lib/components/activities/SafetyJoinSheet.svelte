<script lang="ts">
  import { t } from '#lib/i18n/index.ts';
  import ToolbarIcon from '#lib/components/icons/ToolbarIcon.svelte';
  import OverlaySheet from '#lib/components/overlay/OverlaySheet.svelte';
  import { safetyList, type Safety } from '#lib/domain/safety.ts';

  import '#lib/components/styles/ux/safety.css';

  /** Before joining an activity with safety steps (approved drawing, 23 Dec 2026; ADR 0170):
   * what you need and one tick. The app can't check a licence, so the organiser still should. */
  interface Props {
    safety: Safety;
    onJoin: () => void;
    onClose: () => void;
  }

  let { safety, onJoin, onClose }: Props = $props();
  let ticked = $state(false);
</script>

<OverlaySheet
  open
  elevated
  title={t('Before you join, you’ll need')}
  labelledById="safety-join-title"
  rootClass="safety-join"
  {onClose}
>
  <ul>
    {#each safetyList(safety) as line (line)}
      <li><ToolbarIcon name="check" />{line}</li>
    {/each}
  </ul>
  <label>
    <input type="checkbox" bind:checked={ticked} />
    <span>{t('I have these, and I’ll follow the organiser’s safety instructions.')}</span>
  </label>
  <p>{t('Missing something? Ask in the chat before you come.')}</p>
  {#snippet footer()}
    <div class="sheet-actions">
      <button class="sheet-submit" type="button" disabled={!ticked} onclick={onJoin}
        >{t('Join')}</button
      >
    </div>
  {/snippet}
</OverlaySheet>
