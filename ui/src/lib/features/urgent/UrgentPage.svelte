<script lang="ts">
  import { plural, t } from '#lib/i18n/index.ts';
  import BackButton from '#lib/components/BackButton.svelte';
  import EmptyState from '#lib/components/empty/EmptyState.svelte';
  import LoadingLine from '#lib/components/loading/LoadingLine.svelte';
  import SkeletonRows from '#lib/components/loading/SkeletonRows.svelte';
  import StepButtons from '#lib/components/overlay/StepButtons.svelte';
  import PostPhotos from '#lib/components/cards/PostPhotos.svelte';
  import { relativeTime } from '#lib/domain/time.ts';
  import { reportedLine } from '#lib/domain/takedowns.ts';
  import { onReturn } from '#lib/stores/returns.ts';

  import { resolve } from '$app/paths';

  import { UrgentState } from './urgentState.svelte.ts';

  import '#lib/components/styles/ux/takedowns.css';

  /**
   * A moderator's urgent screen (Moderator powers drawings §2, ADR 0184): who posted it, how many
   * people reported it and what they said. The item stays covered, and isn't even read, until
   * the moderator chooses to see it. One moderator removes it alone.
   */
  const s = new UrgentState();
  $effect(() => {
    void s.load();
    return onReturn(() => void s.load());
  });
</script>

<section class="urgent-page">
  <header class="urgent-head">
    <BackButton />
    <h1>{t('Urgent report')}</h1>
    {#if s.reports.length > 1}<span>{t('1 of {n}', { n: s.reports.length })}</span>{/if}
  </header>

  {#if s.notice}
    <p class="urgent-notice" role="status">
      {s.notice === 'removed'
        ? t('Removed for everyone. It’s listed under Moderators › Activity.')
        : t(
            'Your answer is recorded. The report ends once more than half of the moderators agree.',
          )}
    </p>
  {/if}
  {#if s.error}<p class="urgent-error" role="alert">{s.error}</p>{/if}

  {#if !s.loaded}
    <LoadingLine /><SkeletonRows kind="row" count={3} />
  {:else if !s.current}
    {#if !s.error}
      <EmptyState
        icon="shield"
        title={t('Nothing urgent')}
        text={t('Reports of child abuse come here straight away for moderators.')}
      >
        <a class="empty-action" href={`${resolve('/platform')}?board=activity`}
          >{t('See what moderators did')}</a
        >
      </EmptyState>
    {/if}
  {:else}
    {@const report = s.current}
    <div class="urgent-fact">
      <b>{reportedLine(report.kind, report.authorName)}</b>
      <small
        >{plural(report.people, 'Reported by {n} person', 'Reported by {n} people')} · {relativeTime(
          report.at,
        )}</small
      >
    </div>
    {#if s.shown}
      <div class="urgent-item">
        {#if s.shown.text}<p>{s.shown.text}</p>{/if}
        {#if s.shown.photos.length}
          <PostPhotos post={s.shown.space} open attachments={s.shown.photos} />
        {/if}
        {#if !s.shown.text && !s.shown.photos.length}<p>
            {t('There is nothing left to show.')}
          </p>{/if}
      </div>
    {:else}
      <p class="urgent-cover">
        {t(
          'The words and pictures stay covered. You can decide from the report, or uncover them yourself.',
        )}
      </p>
    {/if}
    {#if report.said}
      <div class="urgent-fact">
        <b>{t('What they said')}</b>
        <small>“{report.said}”</small>
      </div>
    {/if}
    {#if s.shown}
      <button class="urgent-uncover" type="button" onclick={() => (s.shown = null)}
        >{t('Cover it again')}</button
      >
    {:else}
      <button
        class="urgent-uncover"
        type="button"
        disabled={s.busy}
        onclick={() => void s.uncover()}
        >{report.message ? t('Uncover the message') : t('Uncover the post')}</button
      >
    {/if}
    <div class="urgent-dock">
      <StepButtons
        back={t('It isn’t child abuse')}
        backDisabled={s.busy}
        onBack={() => void s.clear()}
        next={s.busy ? t('Working…') : t('Remove now')}
        disabled={s.busy}
        danger
        onNext={() => void s.remove()}
      />
    </div>
  {/if}
</section>
