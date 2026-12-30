/** The page you opened goes before background refreshes (holo/priority.ts, ADR 0161). */
import { askPageAgain, pageStillOpening, pageWaits } from '#lib/holo/index.ts';
import { inForeground, wantNow } from '#lib/holo/priority.ts';
import { forgetSharedReads } from '#lib/holo/sharedReads.ts';

import { cellOf } from './projects.ts';

/** Pulled down: all the page on screen asked for, asked again (ADR 0206). */
export const readPageAgain = askPageAgain;

/** What was answered in the last seconds isn't used again: somebody pulled the page down. */
export const forgetRecentAnswers = forgetSharedReads;

/** Load the page of the project, event, thread or scope `id`, ahead of everything else. */
export function pageFirst<R>(id: string, task: () => Promise<R>): Promise<R> {
  return inForeground(
    task,
    cellOf(id).then((c) => c.seed),
  );
}

/** The page being opened lists these spaces: its reads of them don't wait behind a background
 * task that is on one of them. */
export function pageLists(seeds: string[]): void {
  if (pageStillOpening()) wantNow(seeds);
}

/** `list` for a chat you just opened: its first read goes ahead, its later refreshes don't. */
export function chatFirst<R>(seed: string, list: () => Promise<R>): () => Promise<R> {
  let opened = false;
  return () => {
    if (opened) return list();
    opened = true;
    return inForeground(list, Promise.resolve(seed));
  };
}

/** How often a page asks again for something not found yet. */
const AGAIN_MS = 1_000;

/**
 * `read`, tried again while the page is still opening: something just made can take a few
 * seconds to arrive. Once the page has shown (20 s at most, ADR 0205) the last failure stands.
 */
export function untilRead<R>(read: () => Promise<R>): Promise<R> {
  const tries = async (): Promise<R> => {
    for (;;) {
      try {
        return await read();
      } catch (e) {
        if (!pageStillOpening()) throw e;
        await new Promise((done) => setTimeout(done, AGAIN_MS));
      }
    }
  };
  return pageWaits(tries());
}
