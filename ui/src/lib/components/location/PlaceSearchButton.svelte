<script lang="ts">
  import { t } from '#lib/i18n/index.ts';
  import ToolbarIcon from '#lib/components/icons/ToolbarIcon.svelte';

  import '#lib/components/styles/ux/placesearch.css';

  /** The magnifier at the end of a place field: places are looked up when it is pressed (or on
   * Enter), never while typing (OpenStreetMap's rules, ADR 0185). */
  interface Props {
    searching: boolean;
    disabled?: boolean;
    onSearch: () => void;
  }

  let { searching, disabled = false, onSearch }: Props = $props();
</script>

<!-- The field keeps the focus (mousedown is prevented), so a tap here isn't "leaving" it. -->
<button
  aria-label={searching ? t('Searching') : t('Search')}
  title={t('Search')}
  class="place-search-go"
  type="button"
  disabled={disabled || searching}
  onmousedown={(e) => e.preventDefault()}
  onclick={onSearch}
>
  {#if searching}<span class="place-search-spinner"></span>{:else}<ToolbarIcon name="search" />{/if}
</button>
