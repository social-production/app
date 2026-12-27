<script lang="ts">
  import { t } from '#lib/i18n/index.ts';
  import CreateSheet from '#lib/components/create/CreateSheet.svelte';
  import RequiredLabel from '#lib/components/create/RequiredLabel.svelte';
  import PhotoField from '#lib/components/photos/PhotoField.svelte';
  import { splitPicks, type PhotoPick } from '#lib/components/photos/photoPicks.ts';
  import { POST_PHOTOS_MAX, postPhotoUrl } from '#lib/services/discussions.ts';
  import { explain } from '#lib/services/errors.ts';
  import { editSpace } from '#lib/services/spaceEdits.ts';

  import type { DiscussionState } from './discussionState.svelte.ts';

  /**
   * Edit your post or thread (ADR 0151): its words (and a thread's title) and its photos, which
   * you can remove or add to. The page then shows a quiet "Edited" after its time.
   */
  let {
    discussion,
    kind,
    onClose,
  }: { discussion: DiscussionState; kind: 'thread' | 'post'; onClose: () => void } = $props();

  // svelte-ignore state_referenced_locally
  const charter = discussion.project?.charter;
  // svelte-ignore state_referenced_locally
  const version = discussion.version;
  let title = $state(version?.title ?? charter?.title ?? '');
  let text = $state(version?.text ?? charter?.description ?? '');
  let picks = $state<PhotoPick[]>((version?.photos ?? []).map((kept) => ({ url: '', kept })));
  let submitting = $state(false);
  let statusMessage = $state('');

  $effect(() => {
    picks.forEach((pick, i) => {
      if (pick.url || !pick.kept) return;
      const kept = pick.kept;
      void postPhotoUrl(discussion.id, kept).then(
        (url) => {
          if (picks[i]?.kept === kept) picks[i] = { ...pick, url };
        },
        () => undefined,
      );
    });
  });

  const missing = $derived(
    [kind === 'thread' && !title.trim() && t('Thread title'), !text.trim() && t('Text')].filter(
      (m): m is string => !!m,
    ),
  );

  async function save(): Promise<void> {
    if (submitting || missing.length || !charter) return;
    submitting = true;
    statusMessage = '';
    try {
      await editSpace(discussion.id, charter, {
        title: kind === 'thread' ? title : null,
        text,
        photos: splitPicks(picks),
      });
      await discussion.readVersion();
      onClose();
    } catch (e) {
      statusMessage = explain(e);
    } finally {
      submitting = false;
    }
  }
</script>

<CreateSheet
  title={kind === 'post' ? t('Edit post') : t('Edit thread')}
  description={t('Change the words, remove photos or add more. It will show as edited.')}
  steps={[{ id: 'edit', title: t('Edit') }]}
  stepIndex={0}
  {missing}
  submitLabel={kind === 'post' ? t('Save') : t('Save changes')}
  submittingLabel={t('Saving…')}
  composer={kind === 'post'}
  composerLabel={t('Save')}
  {submitting}
  onStep={() => undefined}
  onSubmit={() => void save()}
  {onClose}
>
  <div class={kind === 'post' ? 'composer' : 'form-stack'}>
    {#if kind === 'thread'}
      <label>
        <RequiredLabel>{t('Thread title')}</RequiredLabel>
        <input bind:value={title} maxlength="200" aria-required="true" />
      </label>
    {/if}
    {#if kind === 'thread'}
      <label>
        <RequiredLabel>{t('Opening post')}</RequiredLabel>
        <textarea bind:value={text} rows="6" aria-required="true"></textarea>
      </label>
    {:else}
      <textarea bind:value={text} rows="6" aria-label={t('Your post')}></textarea>
    {/if}
    <PhotoField
      {picks}
      max={POST_PHOTOS_MAX}
      disabled={submitting}
      label={kind === 'thread'}
      onChange={(next) => (picks = next)}
    />
    {#if statusMessage}<p class="status-note">{statusMessage}</p>{/if}
  </div>
</CreateSheet>
