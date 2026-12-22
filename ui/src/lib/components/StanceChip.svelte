<script lang="ts">
  import { t } from '#lib/i18n/index.ts';
  import type { Stance } from '#lib/domain/projects.ts';

  /**
   * The middle of a detail dock (ADR 0125): your stance and the support %. Outlined before you
   * vote (Support / Oppose sit in a row above it); green, or red when you oppose, after. A tap
   * opens or folds the row.
   */
  interface Props {
    mine: Stance | null;
    percent: string;
    open: boolean;
    onToggle: () => void;
  }

  let { mine, percent, open, onToggle }: Props = $props();
</script>

<button
  type="button"
  class="dock-chip"
  class:neutral={!mine}
  class:opposed={mine === 'Oppose'}
  aria-expanded={open}
  aria-label={mine
    ? mine === 'Oppose'
      ? t('You oppose this, {percent} support. Change', { percent })
      : t('You support this, {percent} support. Change', { percent })
    : t('{percent} support. Support or oppose', { percent })}
  title={t('Change your stance')}
  onclick={onToggle}
>
  <svg aria-hidden="true" viewBox="0 0 24 24" class:flipped={mine === 'Oppose'}
    ><path
      d="M12 5.5 5 13h4v5.5h6V13h4L12 5.5Z"
      fill={mine ? 'currentColor' : 'none'}
      stroke="currentColor"
      stroke-width="1.8"
      stroke-linejoin="round"
    /></svg
  >
  <span>{percent}</span>
</button>
