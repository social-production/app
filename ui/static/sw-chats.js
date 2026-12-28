// A private chat's message in a closed browser app (ADR 0199), loaded by sw.js. The page wrote down
// this person's chats (`services/chatList.ts`), and this judges a message against them, as
// `domain/chatNotices.ts` and `push/Chats.kt` do: nothing from a muted chat, the names this person
// knows, and the sender's words only when they are in that chat. One notification for each chat.

self.spChats = (() => {
  /** A chat that made a sound stays silent for this long, however much is written in it. */
  const QUIET_MS = 60_000;
  const ASK_MS = 500;
  const APP = 'Social Production';

  const isChat = (notice) =>
    notice.kind === 'message' || String(notice.link ?? '').startsWith('/messages?');

  function chatNamed(link) {
    const query = new URLSearchParams(String(link).split('?')[1] ?? '');
    const chat = query.get('conversation') ?? '';
    return /^[\w-]+\.(direct|group)\.[\w-]+$/.test(chat) ? chat : null;
  }

  /** `is(key)`: whether a key the page wrote is the sender's. Null for silence. */
  function judge(list, choices, notice, is, fallback) {
    const off = choices?.off ?? [];
    const may = notice.kind === 'mention' ? ['messages', 'comments'] : ['messages'];
    if (may.every((c) => off.includes(c))) return null;
    const chat = chatNamed(notice.link);
    const known = (list?.chats ?? []).find((c) => c.chat === chat);
    if (known?.quiet) return null;
    const words = list?.words ?? {};
    const shown = {
      tag: `chat:${known ? chat : 'new'}`,
      chat,
      link: chat ? `/messages?conversation=${encodeURIComponent(chat)}` : '/messages',
    };
    const sender = known?.people.find(is);
    if (known && !known.group && !sender) return null;
    if (choices?.details === false) return { ...shown, title: APP, body: words.hidden || fallback };
    if (!sender) return { ...shown, title: known?.title || APP, body: words.message || fallback };
    const name = list.names?.[sender] || APP;
    const body = notice.body === 'Photo' ? words.photo : notice.body;
    return {
      ...shown,
      title: known.group ? `${name} · ${known.title}` : name,
      body: body || words.message || fallback,
    };
  }

  /** The chats a page shows; a page that doesn't answer shows none. */
  function onScreen(client) {
    return new Promise((resolve) => {
      const { port1, port2 } = new MessageChannel();
      port1.onmessage = (event) => resolve(event.data ?? []);
      setTimeout(() => resolve([]), ASK_MS);
      client.postMessage({ sp: 'chats-on-screen' }, [port2]);
    });
  }

  async function isOpen(chat) {
    const windows = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    const inView = windows.filter((w) => w.visibilityState === 'visible');
    const all = await Promise.all(inView.map(onScreen));
    return all.some((chats) => chats.includes(chat));
  }

  async function show(registration, judged) {
    if (judged.chat && (await isOpen(judged.chat))) return;
    const [before] = await registration.getNotifications({ tag: judged.tag });
    const now = Date.now();
    const heard = before?.data?.heard ?? 0;
    const loud = now - heard >= QUIET_MS;
    await registration.showNotification(judged.title, {
      body: judged.body,
      icon: '/icon-192.v5.png',
      badge: '/badge-96.v2.png',
      tag: judged.tag,
      renotify: loud,
      silent: !loud,
      data: { link: judged.link, heard: loud ? now : heard },
    });
  }

  return { isChat, judge, show };
})();
