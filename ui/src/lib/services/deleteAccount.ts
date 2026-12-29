/**
 * Deleting an account (ADR 0088, 0133): first everything the person wrote is taken from view, then
 * the account is closed, because a closed account can't write any more, deletes included. Each step
 * looks up what is left, so an interrupted one simply starts again, on any of the person's devices.
 */
import { t } from '#lib/i18n/index.ts';
import { callZome, hashToString, type ActionHash } from '#lib/holo/index.ts';

import { deactivateAccount } from './account.ts';
import { deleteMessage, queued } from './chat.ts';
import { myAgent, saveProfile } from './people.ts';
import { setCover, unnoteComment } from './profileNotes.ts';
import { deleteSpace } from './spaceEdits.ts';

export interface TakenDown {
  done: number;
  /** All that were found so far. */
  total: number;
}

/** A name is required (integrity), so the empty profile gets this one. */
export async function emptyProfile(): Promise<void> {
  await queued(() =>
    saveProfile({ name: t('Deleted account'), bio: '', home_area: '', avatar: null }),
  );
  await queued(() => setCover(null));
}

interface Item {
  key: string;
  remove: () => Promise<void>;
}

async function posts(): Promise<Item[]> {
  const ids = await callZome<ActionHash[]>('directory', 'identity', 'my_posts', null);
  return ids
    .map(hashToString)
    .map((id) => ({ key: id, remove: () => queued(() => deleteSpace(id)) }));
}

/** The newest 50 at a time: each one removed makes room for the next. */
async function comments(): Promise<Item[]> {
  const me = await callZome<Uint8Array>('directory', 'identity', 'my_agent', null);
  const notes = await callZome<{ note: { space: ActionHash; message: ActionHash } }[]>(
    'directory',
    'identity',
    'comments_of',
    me,
  );
  return notes.map(({ note }) => {
    const message = hashToString(note.message);
    return {
      key: message,
      remove: async () => {
        await deleteMessage(hashToString(note.space), message);
        await unnoteComment(message);
      },
    };
  });
}

/** Take down every post, thread and comment that can be reached. Asks again until nothing new
 * turns up, since another device may still be writing. */
export async function takeDownPosts(
  progress: (now: TakenDown) => void,
  find: (() => Promise<Item[]>)[] = [posts, comments],
): Promise<TakenDown> {
  const tried = new Set<string>();
  let done = 0;
  for (;;) {
    const found = (await Promise.all(find.map((f) => f()))).flat();
    const fresh = found.filter((item) => !tried.has(item.key));
    if (fresh.length === 0) return { done, total: tried.size };
    for (const item of fresh) tried.add(item.key);
    progress({ done, total: tried.size });
    for (const item of fresh) {
      if (await removed(item)) done++;
      progress({ done, total: tried.size });
    }
  }
}

/** A write can lose a race with another one, so each gets a second go. */
async function removed(item: Item): Promise<boolean> {
  for (let go = 0; go < 2; go++) {
    try {
      await item.remove();
      return true;
    } catch (e) {
      console.warn('not taken down:', e);
    }
  }
  return false;
}

export { deactivateAccount as closeAccount, myAgent };
