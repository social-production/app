<script lang="ts">
  import { t } from '#lib/i18n/index.ts';
  import { plural } from '#lib/i18n/index.ts';
  import PhotoViewer from '#lib/components/overlay/PhotoViewer.svelte';
  import type { ChatAttachment } from '#lib/domain/chat.ts';

  import type { ResolvedPathname } from '$app/types';

  import { knownLists, knownUrls, postPhotoSource, urlKey } from './postPhotoSource.ts';

  import '#lib/components/styles/ux/loading.css';
  import '#lib/components/styles/ux/photos.css';

  /**
   * A post's photos (ADR 0101): up to ten, the first four in a rounded grid under its text and
   * "+N" on the fourth when there are more (Twitter's layout, mockup option A, 2026-12-03). They load
   * when the post scrolls into view. A photo opens full screen, where you swipe between them
   * (Profiles and Comments mockups §5); in the feed (`postHref`) a bar along the bottom shows
   * the text and opens the post.
   */
  interface Props {
    post: string;
    /** On the post's own page (no footer). */
    open?: boolean;
    postHref?: ResolvedPathname | null;
    caption?: string;
    commentCount?: number;
    /** A comment's photos (ADR 0151), already read with it: `post` is then its space. */
    attachments?: ChatAttachment[] | null;
    /** A feed's comment row (ADR 0151): this message's photos, read when it scrolls in. */
    message?: string | null;
    /** How many tiles show: a post four, a comment two (owner, 2026-12-16). */
    max?: number;
  }

  let {
    post,
    open = false,
    postHref = null,
    caption = '',
    commentCount = 0,
    attachments = null,
    message = null,
    max = 4,
  }: Props = $props();

  const source = postPhotoSource();
  // svelte-ignore state_referenced_locally
  const listKey = message ? `${post}/${message}` : post;
  // svelte-ignore state_referenced_locally
  let photos = $state<ChatAttachment[]>(attachments ?? knownLists.get(listKey) ?? []);
  $effect(() => {
    if (attachments) photos = attachments;
  });
  let viewing = $state<{ url: string; name: string; index: number } | null>(null);
  /** Every photo's address once asked for, for the viewer's strip. */
  let thumbs = $state<(string | null)[]>([]);
  const shown = $derived(photos.slice(0, max));
  const hidden = $derived(photos.length - shown.length);

  function load(node: HTMLElement): { destroy: () => void } {
    if (attachments) return { destroy: () => undefined };
    const read = (): void => {
      const read = message
        ? (source.message?.(post, message) ?? Promise.resolve([]))
        : source.list(post);
      void read.then(
        (list) => {
          knownLists.set(listKey, list);
          photos = list;
        },
        () => undefined,
      );
    };
    if (knownLists.has(listKey)) {
      read();
      return { destroy: () => undefined };
    }
    if (typeof IntersectionObserver === 'undefined') {
      read();
      return { destroy: () => undefined };
    }
    const seen = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          seen.disconnect();
          read();
        }
      },
      { rootMargin: '300px' },
    );
    seen.observe(node);
    return { destroy: () => seen.disconnect() };
  }

  /** Each shown photo's address; a photo without one yet is a plain tile, never alt text. */
  let urls = $state<Record<string, string>>({});
  // Only stops asking twice; nothing renders from it.
  // eslint-disable-next-line svelte/prefer-svelte-reactivity
  const asked = new Set<string>();

  function src(photo: ChatAttachment): string | undefined {
    const key = urlKey(photo);
    const known = urls[key] ?? knownUrls.get(key);
    if (known || asked.has(key)) return known;
    asked.add(key);
    void source.url(post, photo).then(
      (url) => {
        knownUrls.set(key, url);
        urls[key] = url;
      },
      () => undefined,
    );
    return undefined;
  }

  function loadThumbs(): void {
    if (thumbs.length === photos.length) return;
    thumbs = photos.map(() => null);
    photos.forEach((photo, i) => {
      void source.url(post, photo).then(
        (url) => (thumbs[i] = url),
        () => undefined,
      );
    });
  }

  async function view(index: number): Promise<void> {
    const photo = photos[index];
    if (!photo) return;
    loadThumbs();
    const url = await source.url(post, photo).catch(() => null);
    if (url) viewing = { url, name: photo.name, index };
  }
</script>

<div class="post-photos-anchor" use:load>
  {#if photos.length > 0}
    <div class="post-photos" class:open class:compact={max < 4} data-count={shown.length}>
      {#each shown as photo, i (i)}
        {@const url = src(photo)}
        <button
          type="button"
          aria-label={t('View photo {n}', { n: i + 1 })}
          onclick={() => void view(i)}
        >
          {#if url}
            <img alt={t('Photo {n} of {total}', { n: i + 1, total: photos.length })} src={url} />
          {:else}
            <span class="post-photo-wait sk" aria-hidden="true"></span>
          {/if}
          {#if hidden > 0 && i === shown.length - 1}
            <span
              class="post-photo-more"
              aria-label={plural(hidden, '{n} more photo', '{n} more photos')}>+{hidden}</span
            >
          {/if}
        </button>
      {/each}
    </div>
  {/if}
</div>
<!-- Always mounted: the viewer hides itself without a url. Wrapping it in {#if viewing} read
     viewing.url after closing, while the photo was still sliding out (owner's report, 3 Dec). -->
<PhotoViewer
  url={viewing?.url ?? null}
  alt={viewing?.name ?? t('Photo')}
  index={viewing?.index ?? 0}
  count={photos.length}
  thumbs={photos.length > 1 ? thumbs : undefined}
  onStep={(delta) => void view((viewing?.index ?? 0) + delta)}
  onClose={() => (viewing = null)}
  footer={postHref ? postFooter : undefined}
/>

{#snippet postFooter()}
  <p class="photo-caption">{caption}</p>
  <a class="photo-open" href={postHref}
    >{t('Open post')}{commentCount
      ? ` · ${plural(commentCount, '{n} comment', '{n} comments')}`
      : ''} ›</a
  >
{/snippet}
