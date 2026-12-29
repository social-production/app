<script lang="ts">
  import { locale, t } from '#lib/i18n/index.ts';
  import { NAME_COMING } from '#lib/domain/people.ts';
  import { shortDate } from '#lib/domain/botReview.ts';
  import type { TimelineRow } from '#lib/domain/handOver.ts';

  /**
   * A request's hand-over steps (approved mockup "Handover", 3 Dec): a tick for each one signed,
   * with who signed, when, their note and photos; a number for each still to come.
   */
  interface Props {
    rows: TimelineRow[];
    /** Signers' usernames by agent key. */
    names: Record<string, string>;
    /** Photo URLs by photo id, as they load. */
    photos: Record<string, string>;
  }

  let { rows, names, photos }: Props = $props();

  const time = (ms: number) =>
    `${shortDate(ms)}, ${new Date(ms).toLocaleTimeString(locale(), { hour: 'numeric', minute: '2-digit' })}`;
</script>

<ol class="ho-line">
  {#each rows as row, i (row.key)}
    <li class:done={row.done}>
      <span class="ho-dot" aria-hidden="true">
        {#if row.done}
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor"
            ><path d="M5 12l5 5 9-10" stroke-width="3" /></svg
          >
        {:else}{i + 1}{/if}
      </span>
      <div>
        <b>{t(row.label)}</b>
        {#if row.step}
          <small
            >{names[row.step.signer] ?? NAME_COMING} · {time(row.step.at)}{row.step.photos.length
              ? ` · ${t('photo')}`
              : ''}</small
          >
          {#if row.step.note}<small class="ho-note">“{row.step.note}”</small>{/if}
          {#each row.step.photos as p (p)}
            {#if photos[p]}<img class="ho-photo" src={photos[p]} alt={t('Hand-over photo')} />{/if}
          {/each}
        {:else if !row.done}
          <small>{t(row.todo)}</small>
        {/if}
      </div>
    </li>
  {/each}
</ol>
