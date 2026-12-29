import type { DiscussionComment } from '#lib/domain/discussions.ts';
import { inBackground, readingBehind } from '#lib/holo/priority.ts';

import { projectFunds } from './assets.ts';
import { listComments } from './discussions.ts';
import { listProposals } from './governance.ts';
import { getModeration } from './moderation.ts';
import { getPerson } from './people.ts';
import { listPlans } from './plans.ts';
import { cellOf, getProject } from './projects.ts';
import { spaceDeleted, spaceVersion } from './spaceEdits.ts';
import { listValues } from './values.ts';

/** What was read this lately opens as it is, so it isn't read again for a card. */
const FRESH_MS = 5 * 60_000;
/** Names worth having before the page asks: a big project's page reads the rest itself. */
const PEOPLE = 12;

const read = new Map<string, number>();
export const isReadAhead = (id: string): boolean => Date.now() - (read.get(id) ?? 0) < FRESH_MS;

/** A page's own reads, by the first part of its address. */
export type PageKind = 'projects' | 'events' | 'posts' | 'threads';

const writers = (comments: DiscussionComment[]): string[] =>
  comments.flatMap((c) => [c.author, ...writers(c.replies)]);

async function readPage(kind: PageKind, id: string): Promise<void> {
  const project = getProject(id);
  const others =
    kind === 'posts' || kind === 'threads'
      ? Promise.all([listComments(id), spaceVersion(id), spaceDeleted(id)]).then(([all]) =>
          writers(all),
        )
      : Promise.all([listProposals(id), listPlans(id), listValues(id), projectFunds(id)]).then(
          ([votes, board, values]) => [...votes, ...board.plans, ...values].map((x) => x.author),
        );
  const [space, authors] = await Promise.all([project, others, getModeration(id)]);
  const people = [...new Set([space.creator, ...authors, ...space.members])];
  await Promise.all(people.slice(0, PEOPLE).map(getPerson));
}

/**
 * Read a page before it is opened, so it opens whole at once (ADR 0205): what it is answered is
 * kept on the device (holo/keptAnswers.ts). `now`: a finger or the mouse is on it already.
 */
export async function readAhead(kind: PageKind, id: string, now = false): Promise<void> {
  if (isReadAhead(id)) return;
  read.set(id, Date.now());
  const page = () => readPage(kind, id);
  try {
    if (now) return await page();
    await inBackground(async () => readingBehind((await cellOf(id)).seed, page));
  } catch {
    // The page asks for itself.
  }
}

/** Signed out, or somebody else is here: what was kept is gone. */
export const forgetReadAhead = (): void => read.clear();
