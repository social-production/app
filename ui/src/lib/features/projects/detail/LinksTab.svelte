<script lang="ts">
  import { t } from '#lib/i18n/index.ts';
  import SkeletonRows from '#lib/components/loading/SkeletonRows.svelte';
  import LinkComposer from '#lib/components/links/LinkComposer.svelte';
  import LinkRequestsSection from '#lib/components/links/LinkRequestsSection.svelte';
  import LinksSection from '#lib/components/links/LinksSection.svelte';
  import LinksPast from '#lib/components/links/LinksPast.svelte';

  import { linkRows } from '#lib/domain/linkRows.ts';
  import type { LinksPage } from '#lib/domain/linkWeb.ts';
  import type { Project } from '#lib/domain/projects.ts';
  import { listMapLinks } from '#lib/services/mapLinks.ts';
  import QrCardSheet from '../qrcard/QrCardSheet.svelte';
  import { LinksState } from './linksState.svelte.ts';
  import LinksOnMap from './LinksOnMap.svelte';

  import '#lib/components/styles/links.css';
  import '#lib/components/styles/ux/qrcard.css';

  /**
   * web's DetailLinksTab, as drawn in "Links and commons, tidied" (owner, 23 Dec 2026): the map
   * first, then one row a place, Propose a link, open votes as cards (only when there are any),
   * past links and votes folded away, and the QR card last.
   */
  interface Props {
    /** The space's page state: a project's or event's `DetailState`, a request's `HelpState`. */
    detail: { project?: Project | undefined };
    /** web's `?linkRequest=…`: the request (or sever vote) to open. */
    highlight?: string | null;
  }

  let { detail, highlight = null }: Props = $props();

  const links = new LinksState(() => detail.project);
  let composing = $state(false);
  // QR share cards (owner, 2026-11-24): a row at the end opens the download sheet.
  let qrOpen = $state(false);

  $effect(() => {
    void links.load();
  });

  const frame = $derived(links.frame);

  // What moved between this space and others, from the seed's index (ADR 0154). It also shows the
  // voted links while the tab's own read, with their votes, is on its way.
  let page = $state<LinksPage | null>(null);
  $effect(() => {
    void detail.project?.id;
    listMapLinks(true).then(
      (p) => (page = p),
      () => (page = null),
    );
  });
  const rows = $derived(
    linkRows(detail.project?.id ?? '', page, frame?.active ?? null, frame?.waiting),
  );

  async function submit(targetId: string, summary: string): Promise<void> {
    if (await links.propose(targetId, summary)) composing = false;
  }
</script>

{#snippet propose()}
  <button
    class="propose-link-button"
    type="button"
    onclick={() => {
      links.composerMessage = undefined;
      composing = true;
    }}
    ><svg aria-hidden="true" viewBox="0 0 24 24"><path d="M12 5v14M5 12h14" /></svg>{t(
      'Propose a link',
    )}</button
  >
{/snippet}

<section class="links-tab">
  {#if detail.project && rows.length > 0}<LinksOnMap project={detail.project} />{/if}
  {#if links.error}<p class="tab-loading" role="alert">{links.error}</p>{/if}

  {#if (!frame || frame.waiting) && rows.length === 0}
    <SkeletonRows count={2} kind="row" />
  {:else}
    <LinksSection
      space={detail.project?.id ?? ''}
      {rows}
      names={links.names}
      allowSever={!!frame?.canPropose}
      pendingId={links.pendingId}
      {highlight}
      onSever={(link) => void links.sever(link)}
      onVote={(side, choice) => links.vote(side, choice)}
    />
    {#if frame?.canPropose}{@render propose()}{/if}
  {/if}
  {#if frame}
    <LinkRequestsSection
      requests={frame.pending}
      names={links.names}
      pendingId={links.pendingId}
      {highlight}
      onVote={(side, choice) => links.vote(side, choice)}
    />
    <LinksPast links={frame.historical} votes={frame.past} names={links.names} />
  {:else if rows.length > 0}
    <p class="links-quick-note">{t('Loading open votes…')}</p>
  {/if}
  {#if detail.project?.charter}
    <button class="qr-card-row" type="button" onclick={() => (qrOpen = true)}>
      <span class="qr-card-icon" aria-hidden="true"
        ><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"
          ><rect x="4" y="4" width="6" height="6" rx="1" /><rect
            x="14"
            y="4"
            width="6"
            height="6"
            rx="1"
          /><rect x="4" y="14" width="6" height="6" rx="1" /><path
            d="M14 14h2v2h-2zM18 14h2M14 18h2M18 18h2v2"
            stroke-linecap="round"
          /></svg
        ></span
      >
      <span class="qr-card-copy">
        <strong>{t('Download QR card')}</strong>
        <small>{t('For posts, stories, stickers and flyers')}</small>
      </span>
      <svg
        class="flip"
        aria-hidden="true"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        stroke-width="2"
        ><path d="m9 6 6 6-6 6" stroke-linecap="round" stroke-linejoin="round" /></svg
      >
    </button>
  {/if}
</section>

{#if composing}
  <LinkComposer
    pending={links.saving}
    message={links.composerMessage}
    search={links.search}
    onSubmit={(id, summary) => void submit(id, summary)}
    onClose={() => (composing = false)}
  />
{/if}

{#if qrOpen && detail.project?.charter}
  <QrCardSheet
    id={detail.project.id}
    charter={detail.project.charter}
    onClose={() => (qrOpen = false)}
  />
{/if}
