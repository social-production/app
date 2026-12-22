/** The page you opened goes before background refreshes (holo/priority.ts, ADR 0161). */
import { inForeground } from '#lib/holo/priority.ts';

import { cellOf } from './projects.ts';

/** Load the page of the project, event, thread or scope `id`, ahead of everything else. */
export function pageFirst<R>(id: string, task: () => Promise<R>): Promise<R> {
  return inForeground(
    task,
    cellOf(id).then((c) => c.seed),
  );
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
