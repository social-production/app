import { callersFrom, type Caller } from '#lib/domain/callNotices.ts';
import { t } from '#lib/i18n/index.ts';
import { devicesOf, pushIsOn, saveCallers, setPhoneCallers } from '#lib/holo/index.ts';

import { blockedNow } from './blocks.ts';
import { faceOf, forgetFaces } from './callFaces.ts';
import { directPeer, nameOf } from './calls.ts';
import { myChats } from './messages.ts';
import { myAgent } from './people.ts';
import { phonePush } from './phonePush.ts';

/**
 * Who may ring this device while the app is closed (ADR 0181). A push arrives when nothing can be
 * looked up, so the list is written down while the app is open: the Android app and the service
 * worker check each call against it, and don't ring for anyone who isn't on it.
 */

/** What was found before, so a start doesn't read every chat again: a chat's people never change. */
const KEY = 'sp_callers';

interface Kept {
  me: string;
  direct: Caller[];
}

function kept(me: string): Caller[] {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) ?? 'null') as Kept | null;
    return saved?.me === me ? saved.direct : [];
  } catch {
    return [];
  }
}

function keep(value: Kept): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(value));
  } catch {
    // Storage refused: the chats are read again at the next start.
  }
}

/** Names already read in this run; a person may have renamed themselves since the last one. */
const fresh = new Set<string>();
/** The chats and blocks of the list written last, so a round that finds nothing new ends early. */
let written = '';
let count = 0;

async function callerOf(chat: string, before: Caller | undefined): Promise<Caller | null> {
  const person = before?.person ?? (await directPeer(chat));
  if (!person) return null;
  if (before && fresh.has(person)) return before;
  const [name, face] = await Promise.all([nameOf(person), faceOf(chat)]);
  fresh.add(person);
  return { chat, person, name, ...(face ? { face } : {}) };
}

async function inBrowser(): Promise<boolean> {
  return !phonePush() && (await pushIsOn().catch(() => false));
}

/** Write the list down for this device. Returns how many people may ring it. */
export async function syncCallers(): Promise<number> {
  const phone = phonePush() !== null;
  if (!phone && !(await inBrowser())) return 0;
  const chats = (await myChats()).map((c) => c.seed).filter((s) => s.split('.')[1] === 'direct');
  const people = await blockedNow();
  const now = JSON.stringify([chats, people]);
  if (now === written) return count;
  const me = await myAgent();
  const before = new Map(kept(me).map((c) => [c.chat, c]));
  const direct: Caller[] = [];
  // One at a time: this runs behind whatever the person is doing.
  for (const chat of chats) {
    const caller = await callerOf(chat, before.get(chat)).catch(() => before.get(chat) ?? null);
    if (caller) direct.push(caller);
  }
  keep({ me, direct });
  const callers = callersFrom(direct, new Set(people));
  const devices = await Promise.all(people.map((p) => devicesOf(p).catch(() => [])));
  const list = { callers, blocked: [...new Set([...people, ...devices.flat()])] };
  if (!setPhoneCallers(JSON.stringify(list))) {
    const words = { call: t('Incoming voice call'), missed: t('Missed call') };
    await saveCallers({ ...list, words });
  }
  count = callers.length;
  // A chat whose other person wasn't found is looked for again next time.
  written = direct.length === chats.length ? now : '';
  return count;
}

/** Signed out: nobody may ring this device. */
export async function forgetCallers(): Promise<void> {
  written = '';
  forgetFaces();
  try {
    localStorage.removeItem(KEY);
  } catch {
    // Nothing was kept either.
  }
  if (!setPhoneCallers(JSON.stringify({ callers: [], blocked: [] }))) await saveCallers(null);
}
