import { untrack } from 'svelte';

import { rememberedAccount } from '#lib/services/account.ts';
import { myAgent } from '#lib/services/people.ts';
import { readPageCopy, savePageCopy } from '#lib/stores/pageCopies.ts';

import type { DetailState } from './detailState.svelte.ts';

type PageCopy = Pick<
  DetailState,
  'project' | 'proposals' | 'plans' | 'values' | 'names' | 'members' | 'fund'
>;

/** Whose page each open page is, for its copy. */
const viewers = new WeakMap<DetailState, string>();

/** Whether this device kept the page for whoever was signed in here last. */
export function hasPageCopy(id: string): boolean {
  const viewer = rememberedAccount();
  return !!viewer && !!readPageCopy<PageCopy>(viewer, id)?.project;
}

/** Show this device's last copy of the page, if any, while the fresh read runs (ADR 0160). */
export async function showPageCopy(state: DetailState): Promise<void> {
  // Known before the connection is made, for whoever was signed in here (ADR 0173).
  const viewer = rememberedAccount() ?? (await myAgent().catch(() => 'guest'));
  viewers.set(state, viewer);
  const copy = readPageCopy<PageCopy>(viewer, state.id);
  // An effect opens the page; following `project` would open it again after every read, for ever.
  if (copy?.project && !untrack(() => state.project)) Object.assign(state, copy);
}

/** Keep the page as just read, for next time. */
export function keepPageCopy(state: DetailState): void {
  const viewer = viewers.get(state);
  if (!viewer) return;
  const { project, proposals, plans, values, names, members, fund } = state;
  savePageCopy(viewer, state.id, { project, proposals, plans, values, names, members, fund });
}
