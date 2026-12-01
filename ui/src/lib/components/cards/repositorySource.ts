import { getContext, setContext } from 'svelte';

/** A software space's repository link, for its card's repository row. The shell provides it
 * (CODE_RULES: components don't read services). */
export interface RepositorySource {
  /** The space's current repository URL, or null when it has none yet. */
  of: (id: string) => Promise<string | null>;
}

const KEY = Symbol('repository-source');

export function provideRepositorySource(source: RepositorySource): void {
  setContext(KEY, source);
}

export function repositorySource(): RepositorySource | undefined {
  return getContext<RepositorySource | undefined>(KEY);
}
