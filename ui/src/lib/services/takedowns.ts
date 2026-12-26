import {
  boardActs,
  type BoardAct,
  type Takedown,
  type TakedownKind,
} from '#lib/domain/takedowns.ts';
import { isSoftwareProject } from '#lib/domain/software.ts';
import {
  callZome,
  hashToString,
  stringToHash,
  type ActionHash,
  type AgentPubKey,
} from '#lib/holo/index.ts';

import { feed } from './projects.ts';
import { loadSoftware } from './software.ts';

/** Moderators' removals and what they merged (ADR 0184), from the directory and #platform's
 * software projects. Guests read it too. */
interface TakedownWire {
  id: ActionHash;
  by: AgentPubKey;
  at: number;
  kind: TakedownKind;
  put_back: { at: number; yes: number; of: number } | null;
  yes: number;
  of: number;
  mine: boolean | null;
  may_vote: boolean;
}

const identity = <T>(fn: string, payload?: unknown) =>
  callZome<T>('directory', 'identity', fn, payload);

const takedown = (w: TakedownWire): Takedown => ({
  id: hashToString(w.id),
  by: hashToString(w.by),
  at: w.at,
  kind: w.kind,
  putBack: w.put_back,
  yes: w.yes,
  of: w.of,
  mine: w.mine,
  mayVote: w.may_vote,
});

/** The merges moderators recorded on every software project tagged #platform. */
async function merges(): Promise<Extract<BoardAct, { type: 'merged' }>[]> {
  const tag = '#platform';
  const page = await feed({ sort: 'oldest', window: 'all', q: '', offset: 0, tag, limit: 50 });
  const software = page.items.filter((c) => isSoftwareProject(c));
  const read = await Promise.allSettled(
    software.map(async (card) => {
      const { pullRequests } = await loadSoftware(card.id);
      return pullRequests.flatMap((pr) => {
        const at = pr.merge?.at;
        if (!pr.merge || !at) return [];
        const vote = pr.approval ?? pr.tally;
        return [
          {
            type: 'merged' as const,
            id: pr.merge.proposal,
            at,
            by: pr.merge.by,
            title: pr.title,
            yes: vote.yes,
            no: vote.no,
            project: card.id,
            pullRequest: pr.id,
          },
        ];
      });
    }),
  );
  return read.flatMap((r) => (r.status === 'fulfilled' ? r.value : []));
}

/** Everything moderators did, newest first. */
export async function boardActivity(): Promise<BoardAct[]> {
  const [removed, merged] = await Promise.all([
    identity<TakedownWire[]>('takedowns'),
    // The software projects can fail to load without hiding a removal.
    merges().catch(() => []),
  ]);
  return boardActs(removed.map(takedown), merged);
}

/** Vote to put a removed item back, or to keep it removed after all. */
export async function voteToPutBack(id: string, yes: boolean): Promise<void> {
  await identity<TakedownWire[]>('vote_put_back', { takedown: stringToHash(id), yes });
}
