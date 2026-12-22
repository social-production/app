<script lang="ts">
  import AvatarBadge from '#lib/components/icons/AvatarBadge.svelte';
  import QuotedCard from '#lib/components/cards/QuotedCard.svelte';
  import { quoteOf } from '#lib/domain/quote.ts';
  import { msg, t } from '#lib/i18n/index.ts';
  import CreateSheet from '#lib/components/create/CreateSheet.svelte';
  import PhotoField from '#lib/components/photos/PhotoField.svelte';
  import { splitPicks, type PhotoPick } from '#lib/components/photos/photoPicks.ts';
  import { createPost, POST_PHOTOS_MAX } from '#lib/services/discussions.ts';
  import { explain } from '#lib/services/errors.ts';
  import { viewer } from '#lib/stores/viewer.svelte.ts';

  import { goto } from '$app/navigation';
  import { resolve } from '$app/paths';
  import { page } from '$app/state';

  /**
   * web's CreatePostPage: one public note for your personal feed (ADR 0070), with up to ten
   * photos (ADR 0101), each resized to fit 1 MB as chat photos are.
   */
  let body = $state(page.url.searchParams.get('prefill')?.trim() ?? '');
  // A quote post (Share › Quote in a post, §6): the quoted card shows under your words, and
  // its link is added after them on publish.
  const quoted = page.url.searchParams.get('quote') ?? '';
  const quote = quoted ? quoteOf(quoted, location.origin) : null;
  const text = $derived(quote ? `${body.trim()}\n${quoted}`.trim() : body);
  let submitting = $state(false);
  let statusMessage = $state('');
  let photos = $state<PhotoPick[]>([]);

  async function publish(): Promise<void> {
    if (!text.trim() || submitting) return;
    submitting = true;
    statusMessage = '';
    try {
      const id = await createPost(text, splitPicks(photos).add);
      await goto(resolve('/posts/[id]', { id }));
    } catch (e) {
      statusMessage = explain(e) || t('The post could not be created.');
    } finally {
      submitting = false;
    }
  }
</script>

<CreateSheet
  title={t('New post')}
  description={t('A post is a short public note on your personal feed.')}
  steps={[{ id: 'post', title: msg('Post') }]}
  stepIndex={0}
  missing={[]}
  canSubmit={text.trim().length > 0}
  submitLabel={t('Publish post')}
  submittingLabel={t('Posting...')}
  composer
  {submitting}
  onStep={() => undefined}
  onSubmit={() => void publish()}
  onClose={() => void goto(resolve('/'))}
>
  <div class="composer">
    <div class="composer-row">
      <span class="composer-avatar" aria-hidden="true"
        ><AvatarBadge name={viewer.name} avatar={viewer.avatar} /></span
      >
      <textarea
        bind:value={body}
        rows="6"
        aria-label={t("What's on your mind?")}
        placeholder={t("What's on your mind?")}
        aria-required="true"></textarea>
    </div>
    {#if quote}<QuotedCard id={quote.id} href={quote.href} />{/if}
    <PhotoField
      picks={photos}
      max={POST_PHOTOS_MAX}
      disabled={submitting}
      label={false}
      inputLabel={t('Photos for this post')}
      onChange={(next) => (photos = next)}
    >
      {#snippet aside()}<span class="composer-audience">{t('Public · your feed')}</span>{/snippet}
    </PhotoField>
    {#if statusMessage}<p class="status-note">{statusMessage}</p>{/if}
  </div>
</CreateSheet>
