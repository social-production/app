import type { FundItem } from '#lib/domain/assets.ts';
import type { FundLine } from '#lib/domain/funds.ts';
import { isGuest } from '#lib/holo/index.ts';

import { projectFunds } from './assets.ts';
import { createPost } from './discussions.ts';
import { getProfileOnly, myAgent } from './people.ts';

/** You, for the Donate sheet's "Show my username" (ADR 0158); `null` signed out. */
export async function donorMe(): Promise<{ agent: string; name: string } | null> {
  if (isGuest()) return null;
  const agent = await myAgent();
  const name = (await getProfileOnly(agent).catch(() => null))?.name ?? '';
  return name ? { agent, name } : null;
}

/** A shared fund as its post's card shows it now, with what has been raised since. */
export async function sharedFund(space: string, fund: string): Promise<FundLine | null> {
  return (await projectFunds(space)).find((f) => f.id === fund) ?? null;
}

/** Share a gift as a post (approved mockup "Donate"): your words and a link to the fund. */
export async function shareDonation(text: string, fund: FundItem, space: string): Promise<void> {
  const path = `/projects/${encodeURIComponent(space)}?tab=assets&donate=${encodeURIComponent(fund.id)}`;
  const link = typeof location === 'undefined' ? path : `${location.origin}${path}`;
  await createPost(`${text || fund.title}\n\n${link}`);
}
