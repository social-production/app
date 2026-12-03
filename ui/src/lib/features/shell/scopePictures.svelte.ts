import { scopeImageUrl } from '#lib/services/scopeImages.ts';
import { findScope } from '#lib/services/scopes.ts';

/**
 * Pictures of the channels and communities tags name (ADR 0109), looked up once per slug the
 * first time a tag shows and kept for the session. The shell puts `of` in context.
 */
export class ScopePictures {
  private urls = $state<Record<string, string | null>>({});
  // Not reactive on purpose: it only stops asking twice.
  // eslint-disable-next-line svelte/prefer-svelte-reactivity
  private asked = new Set<string>();

  of = (slug: string): string | null => {
    if (!this.asked.has(slug)) {
      this.asked.add(slug);
      void this.load(slug);
    }
    return this.urls[slug] ?? null;
  };

  private async load(slug: string): Promise<void> {
    const scope = await findScope(slug).catch(() => null);
    if (!scope?.picture) return;
    this.urls[slug] = await scopeImageUrl(scope.picture);
  }

  private byHash = $state<Record<string, string | null>>({});
  // eslint-disable-next-line svelte/prefer-svelte-reactivity
  private hashesAsked = new Set<string>();

  /** A project's or event's picture (ADR 0117), by its image hash. */
  ofHash = (hash: string): string | null => {
    // A bad hash must never throw here: this runs inside the shell's reactive reads, and one
    // throw stops every later update (the activity rail stopped opening; owner, 2026-12-03).
    if (typeof hash !== 'string') return null;
    if (!this.hashesAsked.has(hash)) {
      this.hashesAsked.add(hash);
      void Promise.resolve()
        .then(() => scopeImageUrl(hash))
        .then(
          (url) => (this.byHash[hash] = url),
          () => undefined,
        );
    }
    return this.byHash[hash] ?? null;
  };
}
