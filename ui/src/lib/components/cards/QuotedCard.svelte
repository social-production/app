<script lang="ts">
  import { spaceKind } from '#lib/domain/commentNotes.ts';
  import { t } from '#lib/i18n/index.ts';
  import { tagRef } from '#lib/domain/scopes.ts';

  import { quoteSource, type QuotedSpace } from './quoteSource.ts';
  import SpaceGlyph from './SpaceGlyph.svelte';

  import '#lib/components/styles/ux/quotecard.css';

  /**
   * The quoted card under a quote post's words (Owner Notes Mockups §6), drawn like the card
   * under a comment on a profile (`CommentActivityCard`).
   */
  let { id, href }: { id: string; href: string } = $props();

  const source = quoteSource();
  let space = $state<QuotedSpace | null>(null);

  $effect(() => {
    void source?.summary(id).then(
      (found) => (space = found),
      () => (space = null),
    );
  });

  const scope = $derived(space?.tag ? tagRef(space.tag).label : '');
</script>

<span class="quoted-card">
  <a class="quoted-link" {href} onclick={(e) => e.stopPropagation()}>
    <span class="quoted-glyph"
      ><SpaceGlyph mode={space?.mode ?? 'productive'} seed={space?.seed} /></span
    >
    <span class="quoted-copy">
      <small>{scope ? `${scope} · ` : ''}{t(spaceKind(space?.mode ?? 'productive'))}</small>
      <strong>{space?.title ?? '…'}</strong>
    </span>
  </a>
</span>
