<script lang="ts">
  import { untrack } from 'svelte';

  import { t } from '#lib/i18n/index.ts';
  import '#lib/components/styles/ux/newposts.css';

  import type { CatchUp } from './catchUp.svelte.ts';

  /** Over a feed while newer posts wait: they come in when you ask, never while you read. */
  let { news }: { news: CatchUp } = $props();

  // Loaded in full (another filter, scope or place too): nothing older is waiting.
  $effect(() => {
    if (news.since()) untrack(() => news.loaded());
  });

  function show(): void {
    news.show();
    scrollTo({ top: 0 });
  }
</script>

<div class="new-posts" role="status">
  {#if news.waiting}
    <button type="button" onclick={show}>
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 19V5M6 11l6-6 6 6" /></svg>
      {t('New posts')}
    </button>
  {/if}
</div>
