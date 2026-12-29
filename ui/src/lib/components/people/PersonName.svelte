<script lang="ts">
  import { NAME_COMING } from '#lib/domain/people.ts';
  import { t } from '#lib/i18n/index.ts';

  import '#lib/components/styles/ux/loading.css';

  /** A name, or a quiet grey bar in its place while it is being read (never "someone", which is
   * only for a person who can't be found). It is as tall as the text it stands in, so nothing moves
   * when the name comes. Inside a sentence "…" stands for it instead. */
  let { name }: { name: string | undefined } = $props();
</script>

{#if name && name !== NAME_COMING}{name}{:else}<span
    class="sk sk-name"
    role="img"
    aria-label={t('Loading')}
  ></span>{/if}
