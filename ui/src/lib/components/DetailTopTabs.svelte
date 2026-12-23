<script lang="ts">
  import { t } from '#lib/i18n/index.ts';
  import ToolbarIcon from '#lib/components/icons/ToolbarIcon.svelte';
  import type { DetailTabId } from '#lib/domain/projects.ts';

  import '#lib/components/styles/detail.css';
  import '#lib/components/styles/ux/detail.css';

  /** web's DetailTopTabs. `available` lists the tabs built so far (M3–M5 add the rest). */
  interface Props {
    active: DetailTabId;
    available: DetailTabId[];
    ariaLabel: string;
    onSelect: (tab: DetailTabId) => void;
    /** A count shown on a tab, such as link votes waiting for the viewer. */
    badges?: Partial<Record<DetailTabId, number>>;
  }

  let { active, available, ariaLabel, onSelect, badges = {} }: Props = $props();

  const all: { id: DetailTabId; label: string; short?: string; icon: string }[] = [
    { id: 'context', label: t('Details'), icon: 'list' },
    { id: 'participation', label: t('Participation'), short: t('Take part'), icon: 'people' },
    { id: 'assets', label: t('Commons'), icon: 'box' },
    { id: 'chat', label: t('Chat'), icon: 'message' },
    { id: 'links', label: t('Links'), icon: 'link' },
    { id: 'history', label: t('History'), icon: 'clock' },
  ];
  const tabs = $derived(all.filter((t) => available.includes(t.id)));
  /** How many letters the row holds, so the words shrink to fit in every language: a Chinese
   * character is two letters wide, a Russian one a little over one, and a mark on a letter takes
   * no room. */
  const width = (letter: string): number =>
    /\p{M}/u.test(letter)
      ? 0
      : /\p{Script=Han}/u.test(letter)
        ? 2
        : /\p{Script=Cyrillic}/u.test(letter)
          ? 1.2
          : 1;
  const letters = $derived(
    tabs.flatMap((tab) => [...tab.label]).reduce((sum, letter) => sum + width(letter), 0),
  );
</script>

<div
  class="top-tab-row"
  class:chat-immersive={active === 'chat'}
  style:--tab-letters={letters}
  role="tablist"
  aria-label={ariaLabel}
>
  {#each tabs as tab (tab.id)}
    <button
      class:active-tab={active === tab.id}
      class:participation-tab={tab.id === 'participation'}
      class="top-tab detail-surface-tab"
      role="tab"
      type="button"
      aria-label={tab.label}
      title={tab.label}
      aria-selected={active === tab.id}
      onclick={() => onSelect(tab.id)}
    >
      <span class="tab-icon" aria-hidden="true"><ToolbarIcon name={tab.icon} /></span>
      <span class="tab-label">{t(tab.label)}</span>
      {#if tab.short}<span class="tab-label-short">{tab.short}</span>{/if}
      {#if badges[tab.id]}<span
          class="tab-badge"
          aria-label={t('{n} waiting for your vote', { n: badges[tab.id] ?? 0 })}
          >{badges[tab.id]}</span
        >{/if}
    </button>
  {/each}
</div>
