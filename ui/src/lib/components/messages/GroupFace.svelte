<script lang="ts">
  import { t } from '#lib/i18n/index.ts';
  import AvatarBadge from '#lib/components/icons/AvatarBadge.svelte';

  /** A group's photo on its page; managers get a camera button and Change photo (ADR 0122). */
  interface Props {
    title: string;
    face: string | null;
    managing: boolean;
    onChoose: (file: File | undefined) => void;
  }

  let { title, face, managing, onChoose }: Props = $props();
  let picking = $state<HTMLInputElement | null>(null);
</script>

<div class="group-face">
  <span class="group-face-inner">
    {#if face}<img src={face} alt="" />{:else}<AvatarBadge name={title} />{/if}
    {#if managing}
      <button
        class="group-camera"
        type="button"
        aria-label={t('Change photo')}
        onclick={() => picking?.click()}
      >
        <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"
          ><path
            d="M4 8h3l2-3h6l2 3h3v11H4z"
            fill="none"
            stroke="currentColor"
            stroke-width="2.2"
            stroke-linejoin="round"
          /><circle
            cx="12"
            cy="13"
            r="3.5"
            fill="none"
            stroke="currentColor"
            stroke-width="2.2"
          /></svg
        >
      </button>
    {/if}
  </span>
  {#if managing}
    <button class="group-change" type="button" onclick={() => picking?.click()}
      >{t('Change photo')}</button
    >
    <input
      bind:this={picking}
      hidden
      type="file"
      accept="image/*"
      onchange={(e) => {
        onChoose(e.currentTarget.files?.[0]);
        e.currentTarget.value = '';
      }}
    />
  {/if}
</div>
