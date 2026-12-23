import { getContext, setContext } from 'svelte';

import type { FundLine } from '#lib/domain/funds.ts';
import type { CharterMode } from '#lib/domain/projects.ts';

/** What a quote post's card shows of the quoted space (Owner Notes Mockups §6). The shell
 * provides it (CODE_RULES: components don't read services). */
export interface QuotedSpace {
  title: string;
  mode: CharterMode;
  tag: string | null;
  seed?: string;
}

export interface QuoteSource {
  summary: (id: string) => Promise<QuotedSpace | null>;
  /** A fund of that space, when the link shares one (`?donate=<fund>`). */
  fund?: (id: string, fund: string) => Promise<FundLine | null>;
  /** The space's own picture hash (ADR 0117), or null: shown in place of its type's glyph. */
  picture?: (seed: string, mode: CharterMode) => Promise<string | null>;
}

const KEY = Symbol('quote-source');

export function provideQuoteSource(source: QuoteSource): void {
  setContext(KEY, source);
}

export function quoteSource(): QuoteSource | undefined {
  return getContext<QuoteSource | undefined>(KEY);
}
