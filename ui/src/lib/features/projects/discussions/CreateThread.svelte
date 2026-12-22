<script lang="ts">
  import { t } from '#lib/i18n/index.ts';
  import CreateSheet from '#lib/components/create/CreateSheet.svelte';
  import RequiredLabel from '#lib/components/create/RequiredLabel.svelte';
  import PhotoField from '#lib/components/photos/PhotoField.svelte';
  import { splitPicks, type PhotoPick } from '#lib/components/photos/photoPicks.ts';
  import { createThread, POST_PHOTOS_MAX } from '#lib/services/discussions.ts';
  import { explain } from '#lib/services/errors.ts';
  import ScopeTagsStep from '../scopes/ScopeTagsStep.svelte';

  import { goto } from '$app/navigation';
  import { page } from '$app/state';
  import { resolve } from '$app/paths';

  /** web's CreateThreadPage: Basics (title, opening post) → Tags (ADR 0070). */
  const steps = [
    { id: 'basics', title: t('Basics'), question: t('Start a conversation') },
    { id: 'scope', title: t('Tags'), question: t('Where should people find it?') },
  ];

  let step = $state(0);
  let title = $state('');
  let body = $state('');
  // An empty channel's or community's "Start a thread" passes its tag (Scope Filters §2a).
  const preset = page.url.searchParams.get('tag');
  let tags = $state<string[]>(preset ? [preset] : []);
  let photos = $state<PhotoPick[]>([]);
  let submitting = $state(false);
  let statusMessage = $state('');

  const missing = $derived(
    step === 0
      ? [!title.trim() && t('Thread title'), !body.trim() && t('Opening post')].filter(
          (m): m is string => !!m,
        )
      : tags.length === 0
        ? [t('Primary tag')]
        : [],
  );

  async function publish(): Promise<void> {
    if (submitting) return;
    submitting = true;
    statusMessage = '';
    try {
      const id = await createThread(title, body, tags, splitPicks(photos).add);
      await goto(resolve('/threads/[id]', { id }));
    } catch (e) {
      statusMessage = explain(e);
    } finally {
      submitting = false;
    }
  }
</script>

<CreateSheet
  title={t('Create thread')}
  description={t(
    'A thread is a discussion people can follow and reply to. Tag it to a channel or community so it shows up where that topic already lives.',
  )}
  {steps}
  stepIndex={step}
  {missing}
  submitLabel={t('Publish thread')}
  {submitting}
  onStep={(i) => (step = i)}
  onSubmit={() => void publish()}
  onClose={() => void goto(resolve('/'))}
>
  {#if step === 0}
    <div class="form-stack">
      <label>
        <RequiredLabel>{t('Thread title')}</RequiredLabel>
        <input bind:value={title} maxlength="200" aria-required="true" />
      </label>
      <label>
        <RequiredLabel>{t('Opening post')}</RequiredLabel>
        <textarea bind:value={body} rows="5" aria-required="true"></textarea>
      </label>
      <PhotoField picks={photos} max={POST_PHOTOS_MAX} onChange={(next) => (photos = next)} />
    </div>
  {:else}
    <div class="form-stack">
      <ScopeTagsStep {tags} onChange={(t) => (tags = t)} variant="thread" />
      {#if tags.length === 0}
        <p class="status-note">{t('Add one primary channel or community tag.')}</p>
      {/if}
      {#if statusMessage}<p class="status-note">{statusMessage}</p>{/if}
    </div>
  {/if}
</CreateSheet>
