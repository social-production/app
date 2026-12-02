<script lang="ts">
  import { t } from '#lib/i18n/index.ts';
  import { resolve } from '$app/paths';

  import AvatarBadge from '#lib/components/icons/AvatarBadge.svelte';
  import {
    canVote,
    compactVoteStatus,
    externalUrl,
    inProgress,
    stageFilled,
    stageHelperCopy,
    stageTooltip,
    type SoftwarePullRequest,
  } from '#lib/domain/software.ts';
  import { SOFTWARE_LICENSE_LABEL } from '#lib/domain/policy.ts';
  import { relativeTime } from '#lib/domain/time.ts';

  import type { SoftwareState } from './softwareState.svelte.ts';

  import '#lib/components/styles/software.css';

  /**
   * web's ProjectSoftwareGovernancePanel (ADR 0086) as drawn (Invites, Help Requests and
   * Software Screens, 3): the repository and who may merge as one soft group, the pull
   * requests in progress as cards with a three-step line and their action, and the
   * repository replacement history. The wizard opens from here and from the dock.
   */
  let { sw }: { sw: SoftwareState } = $props();

  let expanded = $state('');

  const g = $derived(sw.governance);
  const open = $derived(g?.pullRequests.filter(inProgress) ?? []);
  const history = $derived(g?.repositoryRequests.filter((r) => r.tally.status === 'Passed') ?? []);
  const name = (agent: string): string => sw.names[agent] || 'unknown';
  /** "owner/repo" for GitHub-style links, else the link without its scheme. */
  const shortRepo = (url: string): string =>
    url
      .replace(/^https?:\/\/(www\.)?(github\.com|gitlab\.com|codeberg\.org)\//, '')
      .replace(/^https?:\/\//, '');
  const hostName = (url: string): string =>
    /github\.com/.test(url) ? 'GitHub' : /gitlab\.com/.test(url) ? 'GitLab' : t('Open');
  const prId = (hash: string): string =>
    g?.pullRequests.find((p) => p.id === hash)?.pullRequestId ?? hash;

  $effect(() => {
    if (sw.activeId) {
      expanded = sw.activeId;
    }
  });

  function canAct(pr: SoftwarePullRequest): boolean {
    return pr.stage === 'awaiting-merge' ? pr.canRecordMerge : canVote(pr);
  }

  function act(pr: SoftwarePullRequest): void {
    sw.open(pr.stage === 'awaiting-merge' ? 'record-merge' : 'vote-pr', pr);
  }

  const STAGE_NAMES = ['Approval', 'Merge', 'Confirmation'];

  /** The card's action: vote while approving, record the merge, then confirm it. */
  function actionLabel(pr: SoftwarePullRequest): string {
    if (pr.stage === 'awaiting-merge') return t('Record merge');
    return pr.stage === 'confirmation' ? t('Confirm merge') : t('Vote');
  }

  function toggle(id: string): void {
    expanded = expanded === id ? '' : id;
  }
</script>

<!-- eslint-disable svelte/no-navigation-without-resolve -- the repository's links are off the app -->
{#if g}
  <section id="software-governance-panel" class="software-panel software-ux">
    <div class="repo-card">
      <div class="repo-head">
        <span class="repo-glyph" aria-hidden="true">
          <svg viewBox="0 0 24 24"><path d="M8 7 3 12l5 5M16 7l5 5-5 5M13.5 4.5l-3 15" /></svg>
        </span>
        <span class="repo-copy">
          <small class="repo-title">{t('Repository')}</small>
          <b class="repo-value" title={g.repositoryUrl}>{shortRepo(g.repositoryUrl)}</b>
        </span>
        <a class="repo-open" href={externalUrl(g.repositoryUrl)} rel="noreferrer" target="_blank"
          >{hostName(g.repositoryUrl)}<svg aria-hidden="true" viewBox="0 0 24 24"
            ><path d="M14 4h6v6M20 4l-9 9M18 14v6H4V6h6" /></svg
          ></a
        >
      </div>
      <div class="repo-facts">
        <span class="repo-facts-label">{t('Mergers')}</span>
        {#if g.platform}
          <span class="repo-fact">{t('Platform moderators')}</span>
        {:else}
          {#each g.mergers as member (member.agent)}
            <a class="repo-fact person" href={resolve('/profile/[agent]', { agent: member.agent })}
              ><AvatarBadge size="xs" name={name(member.agent)} agent={member.agent} />{name(
                member.agent,
              )}</a
            >
          {:else}
            <span class="repo-fact">{t('No one yet')}</span>
          {/each}
        {/if}
        <span class="repo-fact plain">{SOFTWARE_LICENSE_LABEL}</span>
      </div>
    </div>

    <div class="pr-head">
      <h3>{t('Pull requests')}</h3>
      <span>{t('{n} open', { n: open.length })}</span>
    </div>
    {#each open as pr (pr.id)}
      {@const isOpen = expanded === pr.id}
      {@const filled = stageFilled(pr.stage)}
      <article class="pr-card" class:expanded={isOpen} id={`software-pr-card-${pr.id}`}>
        <div class="pr-card-top">
          <button
            class="pr-card-body-shell"
            type="button"
            aria-expanded={isOpen}
            onclick={() => toggle(pr.id)}><strong class="pr-card-title">{pr.title}</strong></button
          >
          {#if canAct(pr)}
            <button
              class="pr-action"
              class:merge={pr.stage !== 'approval'}
              type="button"
              onclick={() => act(pr)}>{t(actionLabel(pr))}</button
            >
          {/if}
        </div>
        <span class="pr-meta">
          <a href={externalUrl(pr.pullRequestUrl)} rel="noreferrer" target="_blank"
            >{pr.pullRequestId}</a
          >
          · by {name(pr.author)} · {relativeTime(pr.createdAt)}
        </span>
        <span class="pr-steps" aria-label={stageTooltip(pr.stage)}>
          {#each [1, 2, 3] as step (step)}
            <i class:done={step < filled} class:now={step === filled}></i>
          {/each}
        </span>
        <span class="pr-meta"
          >Step {filled} of 3 · {STAGE_NAMES[filled - 1]} · {compactVoteStatus(pr.tally)}</span
        >
        {#if isOpen}
          <div class="pr-card-body">
            <span class="stage-copy">{stageHelperCopy(pr.stage)}</span>
            {#if pr.summary}<span class="summary-copy">{pr.summary}</span>{/if}
            {#if pr.merge}
              <span class="merge-row">
                {t('Merge')}
                <a href={externalUrl(pr.merge.mergeUrl)} rel="noreferrer" target="_blank"
                  >{pr.merge.mergeId}</a
                >
              </span>
            {/if}
          </div>
        {/if}
      </article>
    {:else}
      <div class="pr-empty-card">
        <strong>{t('No pull requests open')}</strong>
        <p>{t('Propose a change to the code; members vote on it before a merger merges it.')}</p>
        {#if g.canPropose}
          <button class="pr-propose" type="button" onclick={() => sw.open('create-pr')}
            >+ {t('Propose a change')}</button
          >
        {/if}
      </div>
    {/each}
    {#if open.length > 0 && g.canPropose}
      <!-- With pull requests open the empty card's button is gone; keep a way to add another
           from the Code tab (owner's demo, 2026-12-02). -->
      <button class="pr-propose pr-propose-more" type="button" onclick={() => sw.open('create-pr')}
        >+ {t('Propose a change')}</button
      >
    {/if}

    {#if history.length > 0}
      <div class="detail-card">
        <span>{t('Repository replacement history')}</span>
        <div class="history-list">
          {#each history as entry (entry.id)}
            <div class="history-item">
              <strong>
                <a
                  class="repo-link"
                  href={externalUrl(entry.repositoryUrl)}
                  rel="noreferrer"
                  target="_blank">{entry.repositoryUrl}</a
                >
              </strong>
              <small>
                {t('Replaced')}
                <a
                  class="repo-link"
                  href={externalUrl(entry.previousRepositoryUrl)}
                  rel="noreferrer"
                  target="_blank">{entry.previousRepositoryUrl}</a
                >
                {#if entry.pullRequest}after {prId(entry.pullRequest)}{/if}
              </small>
              <small>{entry.reason}</small>
              <small>
                Recorded by {name(entry.author)}
                {entry.tally.closedAt ? relativeTime(entry.tally.closedAt) : ''}
              </small>
            </div>
          {/each}
        </div>
      </div>
    {/if}
  </section>
{/if}
<!-- eslint-enable svelte/no-navigation-without-resolve -->
