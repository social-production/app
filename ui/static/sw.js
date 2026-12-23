// The service worker for Web Push (ADR 0108). A push is either a notice the seed sent for an
// account it hosts ({ kind, category, title, body, link }), or a relay's wake-up (ADR 0150):
// { relay: { from, id, call, nonce, data } }, where `data` is the notice sealed to this
// browser's own notice key. The worker opens it with that key (kept in IndexedDB by the app)
// and the sender's public key, so neither the relay nor the push service can read it.
// It only shows notifications and opens their links: no caching, no fetch handling.
/* global importScripts */
try {
  importScripts('/sodium/libsodium.js', '/sodium/libsodium-wrappers.js');
} catch {
  // Without libsodium a relay's push still says something is new.
}

self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (event) => event.waitUntil(self.clients.claim()));

self.addEventListener('push', (event) => {
  event.waitUntil(readPush(event.data).then(show));
});

async function readPush(data) {
  let payload;
  try {
    payload = data ? data.json() : {};
  } catch {
    return {};
  }
  if (!payload.relay) return payload;
  return (await openRelayed(payload.relay).catch(() => null)) ?? {};
}

/** A push that can't be opened says this, in the device's language (ADR 0166): a service worker
 *  can't read the language chosen in Settings. */
const SOMETHING_NEW = {
  ru: 'Есть новое в Social Production',
  es: 'Hay algo nuevo en Social Production',
  zh: 'Social Production 有新内容',
  fr: 'Du nouveau sur Social Production',
  hi: 'Social Production पर कुछ नया है',
  pt: 'Há algo novo no Social Production',
  id: 'Ada yang baru di Social Production',
  bn: 'Social Production-এ নতুন কিছু আছে',
  ar: 'هناك جديد على Social Production',
};
const somethingNew = () =>
  SOMETHING_NEW[(self.navigator.language ?? '').toLowerCase().split('-')[0]] ??
  'Something new on Social Production';

/** The same notice can come twice (from the seed and from a relay, or from two relays): one
 *  notification per link and title, so the second replaces the first. */
function show(notice) {
  const title = notice.title || somethingNew();
  return self.registration.showNotification(title, {
    body: notice.body || '',
    icon: '/icon-192.v5.png',
    badge: '/badge-96.v1.png',
    tag: `${notice.link || notice.kind || 'sp'}|${notice.title || ''}`,
    data: { link: notice.link || '/notifications' },
  });
}

async function openRelayed(relay) {
  const sodium = self.sodium;
  if (!sodium) return null;
  await sodium.ready;
  const key = await deviceKey();
  if (!key) return null;
  const from = fromBase64Url(relay.from).slice(3, 35);
  const plain = sodium.crypto_box_open_easy(
    fromBase64Url(relay.data),
    fromBase64Url(relay.nonce),
    sodium.crypto_sign_ed25519_pk_to_curve25519(from),
    sodium.crypto_sign_ed25519_sk_to_curve25519(key.secret),
  );
  return JSON.parse(new TextDecoder().decode(plain)).notice;
}

function deviceKey() {
  return new Promise((resolve) => {
    const open = indexedDB.open('sp-relay', 1);
    open.onupgradeneeded = () => open.result.createObjectStore('device');
    open.onerror = () => resolve(null);
    open.onsuccess = () => {
      const get = open.result.transaction('device').objectStore('device').get('me');
      get.onsuccess = () => resolve(get.result ?? null);
      get.onerror = () => resolve(null);
    };
  });
}

function fromBase64Url(text) {
  const base64 = text.replace(/-/g, '+').replace(/_/g, '/');
  const raw = atob(base64 + '='.repeat((4 - (base64.length % 4)) % 4));
  return Uint8Array.from(raw, (c) => c.charCodeAt(0));
}

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const link = new URL(event.notification.data?.link || '/notifications', self.location.origin);
  if (link.origin !== self.location.origin) return;
  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((windows) => {
      const open = windows.find((w) => new URL(w.url).origin === link.origin);
      // navigate() works only on a page this worker controls; otherwise open a new one.
      if (open?.navigate)
        return open
          .navigate(link.href)
          .then((w) => (w ?? open).focus())
          .catch(() => self.clients.openWindow(link.href));
      return self.clients.openWindow(link.href);
    }),
  );
});
