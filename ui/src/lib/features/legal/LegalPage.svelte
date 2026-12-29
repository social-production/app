<script lang="ts">
  import type { LegalSection } from './content.ts';

  import '#lib/components/styles/ux/safetypages.css';

  /** A public page of plain text (privacy policy, child safety rules, agreement). It opens signed
   * out, because Google Play links to it. */
  import type { Snippet } from 'svelte';

  interface Props {
    title: string;
    intro?: string;
    sections: LegalSection[];
    children?: Snippet;
  }

  let { title, intro = '', sections, children }: Props = $props();
</script>

<div class="legal-page">
  <section class="page">
    <header class="page-header"><h1>{title}</h1></header>
    {#if intro}<p>{intro}</p>{/if}
    {#each sections as section (section.title)}
      <h2>{section.title}</h2>
      {#each section.text as paragraph (paragraph)}<p>{paragraph}</p>{/each}
    {/each}
    {@render children?.()}
  </section>
</div>
