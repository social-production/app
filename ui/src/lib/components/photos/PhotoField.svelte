<script lang="ts">
  import type { Snippet } from 'svelte';

  import { t } from '#lib/i18n/index.ts';

  import PhotoIcon from './PhotoIcon.svelte';
  import { addPicks, dropPick, type PhotoPick } from './photoPicks.ts';

  import '#lib/components/styles/ux/photos.css';

  /**
   * The create and edit forms' photos (ADR 0101, 0151): thumbnails with ×, then Add photos.
   * `label` shows "Photos (optional, up to 10)" above them; the post composer has none.
   */
  interface Props {
    picks: PhotoPick[];
    max: number;
    disabled?: boolean;
    label?: boolean;
    onChange: (picks: PhotoPick[]) => void;
    /** The file input's name for screen readers (and tests). */
    inputLabel?: string;
    /** Beside Add photos (the post composer's audience line). */
    aside?: Snippet;
  }

  let {
    picks,
    max,
    disabled = false,
    label = true,
    onChange,
    inputLabel = t('Add photos'),
    aside,
  }: Props = $props();
  let picker = $state<HTMLInputElement>();
  let problem = $state('');

  async function pick(): Promise<void> {
    const files = [...(picker?.files ?? [])];
    if (picker) picker.value = '';
    const added = await addPicks(picks, files, max);
    problem = added.problem;
    onChange(added.picks);
  }
</script>

<div class="photo-field">
  {#if label}
    <span class="photo-field-label"
      >{t('Photos')} <em>{t('(optional, up to {n})', { n: max })}</em></span
    >
  {/if}
  {#if picks.length > 0}
    <div class="post-photo-picks">
      {#each picks as photo, i (photo.kept ? photo.kept.chunks.join('.') : photo.url)}
        <div class="post-photo-pick">
          {#if photo.url}<img src={photo.url} alt={t('Photo {n}', { n: i + 1 })} />{/if}
          <button
            type="button"
            aria-label={t('Remove photo {n}', { n: i + 1 })}
            onclick={() => onChange(dropPick(picks, i))}>×</button
          >
        </div>
      {/each}
    </div>
  {/if}
  <input
    bind:this={picker}
    type="file"
    accept="image/jpeg,image/png,image/webp"
    multiple
    hidden
    aria-label={inputLabel}
    onchange={() => void pick()}
  />
  <div class={aside ? 'composer-tools' : 'photo-field-row'}>
    <button
      class="post-photo-add"
      type="button"
      disabled={picks.length >= max || disabled}
      onclick={() => picker?.click()}
    >
      <PhotoIcon />
      {t('Add photos')}
    </button>
    {@render aside?.()}
  </div>
  {#if problem}<p class="status-note">{problem}</p>{/if}
</div>
