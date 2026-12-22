<script lang="ts">
  import { t } from '#lib/i18n/index.ts';
  import type { Stance } from '#lib/domain/projects.ts';

  /**
   * web's VoteStrip in signals mode: ▲ support · favorability % · ▼ oppose. Clicking your
   * current stance withdraws it. Counts update at once and roll back if the write fails.
   */
  interface Props {
    support: number;
    oppose: number;
    mine: Stance | null;
    disabled?: boolean;
    labeled?: boolean;
    corner?: boolean;
    /** Feed rows (ADR 0097): no box, drawn arrows, styled by styles/ux/feed.css. */
    bare?: boolean;
    onSignal: (next: Stance | null) => Promise<void>;
  }

  let {
    support,
    oppose,
    mine,
    disabled = false,
    labeled = false,
    corner = false,
    bare = false,
    onSignal,
  }: Props = $props();

  let local = $state<{ support: number; oppose: number; mine: Stance | null } | null>(null);
  const shown = $derived(local ?? { support, oppose, mine });
  const total = $derived(shown.support + shown.oppose);
  const percent = $derived(total > 0 ? `${Math.round((shown.support / total) * 100)}%` : '—');
  const tooltip = $derived(
    total > 0
      ? t('{support} support · {oppose} oppose · {percent} support', {
          support: shown.support,
          oppose: shown.oppose,
          percent,
        })
      : t('{support} support · {oppose} oppose · no signals yet', {
          support: shown.support,
          oppose: shown.oppose,
        }),
  );

  async function click(stance: Stance, event: MouseEvent): Promise<void> {
    event.stopPropagation();
    if (disabled) return;
    const before = shown;
    const next = before.mine === stance ? null : stance;
    const count = (s: Stance) =>
      (s === 'Demand' ? before.support : before.oppose) -
      Number(before.mine === s) +
      Number(next === s);
    local = { support: count('Demand'), oppose: count('Oppose'), mine: next };
    try {
      await onSignal(next);
    } catch {
      local = before;
    }
  }

  import '#lib/components/styles/cards.css';
  import '#lib/components/styles/ux/feed.css';
</script>

<div
  class={bare ? 'feed-vote' : 'vote-strip signal-strip'}
  class:disabled
  class:labeled
  class:corner={corner && !bare}
  title={tooltip}
>
  <button
    aria-label={`${t('Support')} · ${shown.support}`}
    aria-pressed={shown.mine === 'Demand'}
    class:active-support={shown.mine === 'Demand'}
    class="signal-button vote-button"
    {disabled}
    type="button"
    onclick={(e) => click('Demand', e)}
  >
    {#if bare}<svg aria-hidden="true" viewBox="0 0 24 24" class="feed-vote-icon"
        ><path
          d="M12 5.5 5 13h4v5.5h6V13h4L12 5.5Z"
          fill="none"
          stroke="currentColor"
          stroke-width="1.8"
          stroke-linejoin="round"
        /></svg
      >{:else}▲{/if}
    {#if labeled}<span class="signal-label">{t('Support')}</span><span class="signal-count"
        >{shown.support}</span
      >{/if}
  </button>
  <span
    class:active-up={shown.mine === 'Demand'}
    class:active-down={shown.mine === 'Oppose'}
    class="signal-percent"
    aria-label={tooltip}>{percent}</span
  >
  <button
    aria-label={`${t('Oppose')} · ${shown.oppose}`}
    aria-pressed={shown.mine === 'Oppose'}
    class:active-oppose={shown.mine === 'Oppose'}
    class="signal-button vote-button"
    {disabled}
    type="button"
    onclick={(e) => click('Oppose', e)}
  >
    {#if labeled}<span class="signal-label">{t('Oppose')}</span><span class="signal-count"
        >{shown.oppose}</span
      >{/if}
    {#if bare}<svg aria-hidden="true" viewBox="0 0 24 24" class="feed-vote-icon"
        ><path
          d="M12 18.5 5 11h4V5.5h6V11h4l-7 7.5Z"
          fill="none"
          stroke="currentColor"
          stroke-width="1.8"
          stroke-linejoin="round"
        /></svg
      >{:else}▼{/if}
  </button>
</div>
