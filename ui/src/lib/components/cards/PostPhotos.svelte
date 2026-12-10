<script lang="ts" module>
  import type { ChatAttachment as Photo } from '#lib/domain/chat.ts';

  /** Lists and addresses already read this session, so a post seen before shows its photos at
   * once instead of an empty space that fills in (owner, 2026-12-10: "images reload under
   * posts"), and coming back to the feed finds cards at the height they had. */
  // Plain maps on purpose: nothing re-renders from them; they only seed a card's first state.
  // eslint-disable-next-line svelte/prefer-svelte-reactivity
  const knownLists = new Map<string, Photo[]>();
  // eslint-disable-next-line svelte/prefer-svelte-reactivity
  const knownUrls = new Map<string, string>();
  const urlKey = (photo: Photo): string => photo.chunks.join('.');
</script>

<script lang="ts">
  import { t } from '#lib/i18n/index.ts';
  import { plural } from '#lib/i18n/index.ts';
  import PhotoViewer from '#lib/components/overlay/PhotoViewer.svelte';
  import type { ChatAttachment } from '#lib/domain/chat.ts';

  import type { ResolvedPathname } from '$app/types';

  import { postPhotoSource } from './postPhotoSource.ts';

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
  }

  let { post, open = false, postHref = null, caption = '', commentCount = 0 }: Props = $props();

  const source = postPhotoSource();
  // svelte-ignore state_referenced_locally
  let photos = $state<ChatAttachment[]>(knownLists.get(post) ?? []);
  let viewing = $state<{ url: string; name: string; index: number } | null>(null);
  /** Every photo's address once asked for, for the viewer's strip. */
  let thumbs = $state<(string | null)[]>([]);
  const shown = $derived(photos.slice(0, 4));
  const hidden = $derived(photos.length - shown.length);

  function load(node: HTMLElement): { destroy: () => void } {
    const read = (): void => {
      void source.list(post).then(
        (list) => {
          knownLists.set(post, list);
          photos = list;
        },
        () => undefined,
      );
    };
    if (knownLists.has(post)) {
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

  function src(node: HTMLImageElement, photo: ChatAttachment): void {
    const known = knownUrls.get(urlKey(photo));
    if (known) {
      node.src = known;
      return;
    }
    void source.url(post, photo).then(
      (url) => {
        knownUrls.set(urlKey(photo), url);
        node.src = url;
      },
      () => undefined,
    );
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
    <div class="post-photos" class:open data-count={shown.length}>
      {#each shown as photo, i (i)}
        <button type="button" aria-label={`View photo ${i + 1}`} onclick={() => void view(i)}>
          <img
            alt={t('Photo {n} of {total}', { n: i + 1, total: photos.length })}
            use:src={photo}
          />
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
  <!-- eslint-disable-next-line svelte/no-navigation-without-resolve -- postHref arrives resolved -->
  <a class="photo-open" href={postHref}
    >{t('Open post')}{commentCount
      ? ` · ${plural(commentCount, '{n} comment', '{n} comments')}`
      : ''} ›</a
  >
{/snippet}
