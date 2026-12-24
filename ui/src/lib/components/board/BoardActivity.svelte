<script lang="ts">
  import { t } from '#lib/i18n/index.ts';
  import EmptyState from '#lib/components/empty/EmptyState.svelte';
  import ToolbarIcon from '#lib/components/icons/ToolbarIcon.svelte';
  import SkeletonRows from '#lib/components/loading/SkeletonRows.svelte';
  import { actedAt, putBackLine, removedLine, type BoardAct } from '#lib/domain/takedowns.ts';

  import { resolve } from '$app/paths';

  import '#lib/components/styles/ux/takedowns.css';

  /**
   * The Moderators sheet's Activity tab (Moderator powers drawings §4, ADR 0184): what moderators
   * removed and why, what they put back, and the pull requests they merged after a vote, newest
   * first, for anyone to read. Never what was removed, nor a link to it.
   */
  interface Props {
    acts: BoardAct[] | null;
    nameOf: (agent: string) => string;
    error?: string | undefined;
    onRetry?: (() => void) | undefined;
    /** Open a removal's decision, where moderators can put it back. */
    onOpen: (id: string) => void;
  }

  let { acts, nameOf, error, onRetry, onOpen }: Props = $props();

  const voteHref = (act: Extract<BoardAct, { type: 'merged' }>): string =>
    `${resolve('/projects/[id]', { id: act.project })}?open=vote&voteTarget=${encodeURIComponent(act.pullRequest)}&voteKind=pull_request_merge`;
</script>

{#if acts === null && error}
  <div class="board-empty board-failed" role="alert">
    <p>{t('The activity couldn’t load.')} {error}</p>
    {#if onRetry}<button class="board-how-link" type="button" onclick={onRetry}
        >{t('Try again')}</button
      >{/if}
  </div>
{:else if acts === null}
  <SkeletonRows count={3} kind="row" />
{:else if acts.length === 0}
  <div class="board-card">
    <EmptyState
      icon="shield"
      title={t('Nothing yet')}
      text={t('What moderators remove, put back and merge is listed here for everyone.')}
    />
  </div>
{:else}
  <ul class="board-acts">
    {#each acts as act (act.id)}
      <li>
        <span class={['act-icon', act.type]} aria-hidden="true">
          {#if act.type === 'removed'}
            <ToolbarIcon name="trash" />
          {:else if act.type === 'merged'}
            <svg viewBox="0 0 24 24"
              ><circle cx="6" cy="5" r="2" /><circle cx="6" cy="19" r="2" /><circle
                cx="18"
                cy="14"
                r="2"
              /><path d="M6 7v10M6 7c0 5 5 7 10 7" /></svg
            >
          {:else}
            <svg class="flip" viewBox="0 0 24 24"
              ><path d="M9 6 4 11l5 5M4 11h10a5 5 0 0 1 0 10h-2" /></svg
            >
          {/if}
        </span>
        <div>
          {#if act.type === 'removed'}
            <b>{removedLine(act.takedown.kind, nameOf(act.takedown.by))}</b>
            <small>{t('Reason: child abuse')} · {actedAt(act.at)}</small>
            <button type="button" onclick={() => onOpen(act.takedown.id)}
              >{t('See the decision')}</button
            >
          {:else if act.type === 'put-back'}
            <b>{putBackLine(act.takedown.kind)}</b>
            <small
              >{t('{yes} of {n} agreed it was a mistake', {
                yes: act.takedown.putBack?.yes ?? 0,
                n: act.takedown.putBack?.of ?? 0,
              })} · {actedAt(act.at)}</small
            >
            <button type="button" onclick={() => onOpen(act.takedown.id)}
              >{t('See the decision')}</button
            >
          {:else}
            <b>{t('{name} merged “{title}”', { name: nameOf(act.by), title: act.title })}</b>
            <small
              >{t('Members voted {yes} yes, {no} no', { yes: act.yes, no: act.no })} · {actedAt(
                act.at,
              )}</small
            >
            <a href={voteHref(act)}>{t('See the vote')}</a>
          {/if}
        </div>
      </li>
    {/each}
  </ul>
{/if}
