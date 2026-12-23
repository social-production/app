import { myAgent } from '#lib/services/people.ts';
import { readPageCopy, savePageCopy } from '#lib/stores/pageCopies.ts';

import type { DetailState } from './detailState.svelte.ts';

type PageCopy = Pick<
  DetailState,
  'project' | 'proposals' | 'plans' | 'values' | 'names' | 'members' | 'fund'
>;

/** Whose page each open page is, for its copy. */
const viewers = new WeakMap<DetailState, string>();

/** Show this device's last copy of the page, if any, while the fresh read runs (ADR 0160). */
export async function showPageCopy(state: DetailState): Promise<void> {
  const viewer = await myAgent().catch(() => 'guest');
  viewers.set(state, viewer);
  const copy = readPageCopy<PageCopy>(viewer, state.id);
  if (copy?.project && !state.project) Object.assign(state, copy);
}

/** Keep the page as just read, for next time. */
export function keepPageCopy(state: DetailState): void {
  const viewer = viewers.get(state);
  if (!viewer) return;
  const { project, proposals, plans, values, names, members, fund } = state;
  savePageCopy(viewer, state.id, { project, proposals, plans, values, names, members, fund });
}
