<script lang="ts">
  import { t } from '#lib/i18n/index.ts';
  import { shortDate } from '#lib/domain/botReview.ts';
  import type { VoteChoice } from '#lib/domain/governance.ts';
  import { kindOf } from '#lib/domain/kindGlyphs.ts';
  import type { LinkRow } from '#lib/domain/linkRows.ts';
  import type { LinkSide, ProjectLink } from '#lib/domain/links.ts';
  import { howLinked, linkLabel, type LinkEdge } from '#lib/domain/linkWeb.ts';

  import { focusLinkCard } from './focusLinkCard.ts';
  import LinkCard from './LinkCard.svelte';
  import LinkVoteCard from './LinkVoteCard.svelte';

  import '#lib/components/styles/links.css';
  import '#lib/components/styles/ux/maplinks.css';

  /** What a space is linked to, one row a place (drawing "Links and commons, tidied", 23 Dec
   * 2026). A row opens to what moved between them, and for a voted link to its details and "End
   * this link", or to the vote that would end it. */
  interface Props {
    /** The space whose tab this is. */
    space: string;
    rows: LinkRow[];
    names: Record<string, string>;
    allowSever: boolean;
    /** The link or request id an action is running for. */
    pendingId: string | null;
    onSever: (link: ProjectLink) => void;
    onVote: (requestId: string, side: LinkSide, choice: VoteChoice) => void;
    /** A sever request a link asks to show (web's `?linkRequest=…`). */
    highlight?: string | null;
  }

  let {
    space,
    rows,
    names,
    allowSever,
    pendingId,
    onSever,
    onVote,
    highlight = null,
  }: Props = $props();

  /** What moved, each kind once with its latest date: "Lent", or "Lent to us" when it came here. */
  const movedIn = (row: LinkRow): { what: string; edge: LinkEdge }[] =>
    row.moved
      .map((edge) => ({ what: linkLabel(edge.kind, edge.b === space), edge }))
      .filter((m, i, all) => all.findIndex((x) => x.what === m.what) === i);

  let expanded = $state<Record<string, boolean>>({});
  let shown: string | null = null;

  $effect(() => {
    const match = highlight ? rows.find((r) => r.voted?.sever?.id === highlight) : undefined;
    if (!match || !highlight || shown === highlight) return;
    shown = highlight;
    expanded = { ...expanded, [match.id]: true };
    void focusLinkCard(highlight);
  });
</script>

<section class="network-stack">
  <h2 class="links-heading">
    {#if rows.length === 0}{t('Links')}{:else if rows.length === 1}{t(
        'Linked to 1 place',
      )}{:else}{t('Linked to {n} places', { n: rows.length })}{/if}
  </h2>
  {#if rows.length === 0}
    <p class="links-quiet">{t('Not linked to anything yet.')}</p>
  {:else}
    <div class="link-list">
      {#each rows as row (row.id)}
        {@const sever = row.voted?.sever ?? null}
        <LinkCard
          title={row.title}
          metaLine={`${howLinked(row)}${row.active ? '' : ` · ${t('ended')}`}`}
          dashed={!row.kinds.includes('voted')}
          kind={kindOf(row.mode)}
          voteLine={sever ? t('A vote to end this link is open') : null}
          projectId={row.id}
          expanded={!!expanded[row.id]}
          domId={sever ? `link-request-${sever.id}` : `link-${row.id}`}
          onToggle={() => (expanded = { ...expanded, [row.id]: !expanded[row.id] })}
        >
          {#if row.voted}
            <p class="detail-description">
              {row.voted.create.target.description || row.voted.create.summary}
            </p>
            <small class="links-quick-note"
              >{t('linked {date}', { date: shortDate(row.voted.create.createdAt / 1000) })}</small
            >
          {/if}
          {#if row.moved.length}
            <ul class="link-moved">
              {#each movedIn(row) as { what, edge: e } (what)}
                <li class:ended={!e.active}>
                  <i class="links-swatch dashed" aria-hidden="true"></i>
                  <span>{what}</span>
                  <small>{shortDate(e.at)}{e.active ? '' : ` · ${t('ended')}`}</small>
                </li>
              {/each}
            </ul>
          {/if}
          {#if sever}
            <LinkVoteCard
              request={sever}
              proposer={names[sever.proposedBy] ?? '…'}
              yesLabel={t('Remove link')}
              noLabel={t('Keep link')}
              danger
              pending={pendingId === sever.id}
              onVote={(side, choice) => onVote(sever.id, side, choice)}
            />
          {:else if row.voted && allowSever}
            {@const link = row.voted}
            <button
              class="danger-button end-link"
              disabled={pendingId === link.id}
              type="button"
              onclick={() => onSever(link)}>{t('End this link')}</button
            >
          {/if}
        </LinkCard>
      {/each}
    </div>
  {/if}
</section>
