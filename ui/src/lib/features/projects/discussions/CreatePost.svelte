<script lang="ts">
  import AvatarBadge from '#lib/components/icons/AvatarBadge.svelte';
  import QuotedCard from '#lib/components/cards/QuotedCard.svelte';
  import { quoteOf } from '#lib/domain/quote.ts';
  import { t } from '#lib/i18n/index.ts';
  import CreateSheet from '#lib/components/create/CreateSheet.svelte';
  import {
    compressChatPhoto,
    rejectOutgoingAttachment,
  } from '#lib/components/chat/attachmentLimits.ts';
  import { createPost, POST_PHOTOS_MAX } from '#lib/services/discussions.ts';
  import { explain } from '#lib/services/errors.ts';
  import { viewer } from '#lib/stores/viewer.svelte.ts';

  import { goto } from '$app/navigation';
  import { resolve } from '$app/paths';
  import { page } from '$app/state';

  import '#lib/components/styles/ux/photos.css';

  /**
   * web's CreatePostPage: one public note for your personal feed (ADR 0070), with up to four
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
  let photos = $state<{ file: File; url: string }[]>([]);
  let picker = $state<HTMLInputElement>();

  async function pick(): Promise<void> {
    const files = [...(picker?.files ?? [])];
    if (picker) picker.value = '';
    statusMessage = '';
    for (const file of files) {
      if (photos.length >= POST_PHOTOS_MAX) {
        statusMessage = `A post carries up to ${POST_PHOTOS_MAX} photos.`;
        break;
      }
      const rejection = file.type.startsWith('image/')
        ? rejectOutgoingAttachment(file)
        : 'Use a JPEG, PNG, or WebP photo.';
      if (rejection) {
        statusMessage = rejection;
        continue;
      }
      try {
        const small = await compressChatPhoto(file);
        photos = [...photos, { file: small, url: URL.createObjectURL(small) }];
      } catch (e) {
        statusMessage = e instanceof Error ? e.message : t('Could not process image.');
      }
    }
  }

  function drop(index: number): void {
    const gone = photos[index];
    if (gone) URL.revokeObjectURL(gone.url);
    photos = photos.filter((_, i) => i !== index);
  }

  async function publish(): Promise<void> {
    if (!text.trim() || submitting) return;
    submitting = true;
    statusMessage = '';
    try {
      const id = await createPost(
        text,
        photos.map((p) => p.file),
      );
      await goto(resolve('/posts/[id]', { id }));
    } catch (e) {
      statusMessage = explain(e) || 'The post could not be created.';
    } finally {
      submitting = false;
    }
  }
</script>

<CreateSheet
  title={t('New post')}
  description={t('A post is a short public note on your personal feed.')}
  steps={[{ id: 'post', title: 'Post' }]}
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
    {#if photos.length > 0}
      <div class="post-photo-picks">
        {#each photos as photo, i (photo.url)}
          <div class="post-photo-pick">
            <img src={photo.url} alt={`Photo ${i + 1}`} />
            <button type="button" aria-label={`Remove photo ${i + 1}`} onclick={() => drop(i)}
              >×</button
            >
          </div>
        {/each}
      </div>
    {/if}
    <input
      bind:this={picker}
      type="file"
      accept="image/jpeg,image/png,image/webp"
      multiple
      hidden
      aria-label={t('Photos for this post')}
      onchange={() => void pick()}
    />
    <div class="composer-tools">
      <button
        class="post-photo-add"
        type="button"
        disabled={photos.length >= POST_PHOTOS_MAX || submitting}
        onclick={() => picker?.click()}
      >
        <svg aria-hidden="true" viewBox="0 0 24 24"
          ><rect
            x="3.5"
            y="5.5"
            width="17"
            height="13"
            rx="2.5"
            fill="none"
            stroke="currentColor"
            stroke-width="1.8"
          /><circle cx="8.5" cy="10" r="1.4" fill="currentColor" /><path
            d="m20.5 15.5-4.5-4.5-7.500 7.500"
            fill="none"
            stroke="currentColor"
            stroke-width="1.8"
            stroke-linejoin="round"
          /></svg
        >
        {t('Add photos')}
      </button>
      <span class="composer-audience">{t('Public · your feed')}</span>
    </div>
    {#if statusMessage}<p class="status-note">{statusMessage}</p>{/if}
  </div>
</CreateSheet>
