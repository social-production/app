// What this device keeps to judge a message's push by itself (ADR 0199), and which chat is on
// screen. The Android app keeps it natively (`push/Chats.kt`, through `window.SpPush`); a browser in
// IndexedDB, where its service worker reads it (`static/sw-chats.js`).
import { inNativeApp } from './nodes.ts';
import { pushIsOn, pushSupported } from './push.ts';
import { saveForWorker } from './relays.ts';

interface Bridge {
  setChats?(list: string): void;
  setChoices?(choices: string): void;
  /** JSON: the chats on screen now; none when the page is hidden or shows something else. */
  chatOpen?(chats: string): void;
}

const bridge = (): Bridge | null => (window as unknown as { SpPush?: Bridge }).SpPush ?? null;

/** Keep the list of chats. False when nothing here can be woken, so there is nothing to keep. */
export async function saveChats(list: object | null): Promise<boolean> {
  const b = bridge();
  if (b) {
    b.setChats?.(JSON.stringify(list ?? {}));
    return true;
  }
  if (inNativeApp() || (list && !(await pushIsOn().catch(() => false)))) return false;
  if (pushSupported()) await saveForWorker(list, 'chats');
  return true;
}

/** The categories switched off, and "Show what it's about", as Settings has them. */
export async function saveNoticeChoices(choices: {
  off: string[];
  details: boolean;
}): Promise<void> {
  const b = bridge();
  if (b) b.setChoices?.(JSON.stringify(choices));
  else if (pushSupported()) await saveForWorker(choices, 'choices');
}

let onScreen: string[] = [];
let answering = false;

/** The worker asks a page that is in view which chat it shows. */
function answerWorker(): void {
  if (answering || !pushSupported()) return;
  answering = true;
  navigator.serviceWorker.addEventListener('message', (event: MessageEvent) => {
    if ((event.data as { sp?: string } | null)?.sp === 'chats-on-screen')
      event.ports[0]?.postMessage(onScreen);
  });
  navigator.serviceWorker.startMessages();
}

/** These chats are on screen now (none: `[]`): their notifications go, and no new ones come. */
export function chatsOnScreen(chats: string[]): void {
  onScreen = chats;
  const b = bridge();
  if (b) return b.chatOpen?.(JSON.stringify(chats));
  if (inNativeApp()) return;
  answerWorker();
  if (chats.length) void dropShown(chats).catch(() => undefined);
}

async function dropShown(chats: string[]): Promise<void> {
  if (!pushSupported()) return;
  const registration = await navigator.serviceWorker.getRegistration('/');
  // `new`: the one for chats this device didn't know, which it does now.
  const tags = new Set([...chats, 'new'].map((c) => `chat:${c}`));
  for (const n of (await registration?.getNotifications()) ?? []) if (tags.has(n.tag)) n.close();
}
