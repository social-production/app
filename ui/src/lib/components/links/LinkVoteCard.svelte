<script lang="ts">
  import { t } from '#lib/i18n/index.ts';
  import { resolve } from '$app/paths';
  import PersonName from '#lib/components/people/PersonName.svelte';
  import VoteChoiceBar from '#lib/components/governance/VoteChoiceBar.svelte';
  import { APPROVAL_PERCENT, type VoteChoice } from '#lib/domain/governance.ts';
  import { resultNote, type LinkHalf, type LinkRequest, type LinkSide } from '#lib/domain/links.ts';

  import '#lib/components/styles/links.css';
  import '#lib/components/styles/ux/loading.css';

  /**
   * One open link vote as a single card (Polish Pass mockups, 2026-11-16): what is asked, who
   * asked, a bar per project, and No / Yes on the side you belong to (ADR 0190), also for ending
   * a link: the title says what is asked.
   */
  interface Props {
    request: LinkRequest;
    proposer: string;
    pending?: boolean;
    /** Class names the card answers to (a request in "Votes open" is a `link-card`). */
    cardClass?: string;
    domId?: string;
    onVote?: (side: LinkSide, choice: VoteChoice) => void;
  }

  let { request, proposer, pending = false, cardClass = '', domId, onVote }: Props = $props();

  const title = $derived(
    request.sever
      ? t('End the link with {title}', { title: request.target.title })
      : t('Link with {title}', { title: request.target.title }),
  );
  const percent = (h: LinkHalf | null): number =>
    h && h.yes + h.no > 0 ? Math.round((h.yes / (h.yes + h.no)) * 100) : 0;
  // The mockup's "1 of 1 · 100%": who has voted of the members, and the share saying yes.
  const tally = (h: LinkHalf | null): string =>
    h
      ? `${t('{n} of {total}', { n: h.yes + h.no, total: h.population })} · ${percent(h)}%`
      : t('Not received yet');
  // One No / Yes pair for the side the viewer belongs to (Polish Pass mockups §6); in both, the
  // side still waiting for their vote.
  const sides = $derived([request.thisSide, request.otherSide]);
  const mine = $derived(
    sides.find((s) => s.canVote && !s.half?.myVote) ??
      sides.find((s) => s.canVote || s.half?.myVote),
  );
  const open = $derived(request.status === 'Open');
</script>

<article id={domId} class={`link-vote ${cardClass}`}>
  <strong class="link-vote-title">{title}</strong>
  <span class="link-vote-meta">{t('Proposed by {name}', { name: proposer })}</span>
  {#each [request.thisSide, request.otherSide] as side (side.projectId)}
    {@const half = side.half}
    <div class="link-vote-side">
      <div class="link-vote-line">
        {#if side === request.thisSide}
          <b>{t('This project')}</b>
        {:else}
          <a class="link-vote-other" href={resolve('/projects/[id]', { id: side.projectId })}
            ><PersonName name={side.projectTitle} /></a
          >
        {/if}
        {#if side.coming}
          <span class="sk sk-name" role="img" aria-label={t('Loading')}></span>
        {:else}<span>{tally(half)}</span>{/if}
      </div>
      <div class="link-vote-bar" class:done={half?.status === 'Approved'}>
        <i style={`width: ${Math.max(percent(half), 3)}%`}></i>
      </div>
      {#if !open}
        <span class="link-vote-note">{resultNote(half)}</span>
      {/if}
    </div>
  {/each}
  {#if open}<span class="link-vote-note"
      >{t('Each side needs {percent}% of its members.', { percent: APPROVAL_PERCENT })}</span
    >{/if}
  {#if onVote && mine}
    {@const side = mine}
    {@const voted = side.half?.myVote ?? null}
    <VoteChoiceBar
      mine={voted}
      disabled={pending}
      closed={!side.canVote}
      onChoose={(choice) => onVote(side, choice)}
    />
  {/if}
</article>
