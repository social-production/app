// A push service on this computer, for tests of what reaches a closed app: the relay's real,
// sealed Web Push arrives here, is decrypted as a browser would (RFC 8291), and is handed to the
// page's real service worker through Chromium's own tools (`ServiceWorker.deliverPushMessage`).
// The seed node pushes to `http://localhost` in debug builds only (services/push/src/vapid.rs).
import { createDecipheriv, createECDH, hkdfSync, randomBytes } from 'node:crypto';
import { createServer } from 'node:http';

import { BASE } from './lib.mjs';

const b64 = (bytes) => Buffer.from(bytes).toString('base64url');

/** One aes128gcm record (RFC 8188) sealed to `ecdh` and `auth`. */
function open(body, ecdh, auth) {
  const salt = body.subarray(0, 16);
  const theirs = body.subarray(21, 21 + body[20]);
  const mine = ecdh.getPublicKey();
  const info = Buffer.concat([Buffer.from('WebPush: info\0'), mine, theirs]);
  const secret = hkdfSync('sha256', ecdh.computeSecret(theirs), auth, info, 32);
  const derive = (label, size) => Buffer.from(hkdfSync('sha256', secret, salt, `Content-Encoding: ${label}\0`, size));
  const sealed = body.subarray(21 + body[20]);
  const decipher = createDecipheriv('aes-128-gcm', derive('aes128gcm', 16), derive('nonce', 12));
  decipher.setAuthTag(sealed.subarray(-16));
  const plain = Buffer.concat([decipher.update(sealed.subarray(0, -16)), decipher.final()]);
  return plain.subarray(0, plain.lastIndexOf(2)).toString();
}

const phones = new Map();
const server = createServer((request, response) => {
  const parts = [];
  request.on('data', (part) => parts.push(part));
  request.on('end', () => {
    response.writeHead(201).end();
    phones.get(request.url)?.(Buffer.concat(parts));
  });
});
await new Promise((ready) => server.listen(0, 'localhost', ready));
server.unref();

/**
 * Turn push on for `page`'s account. The returned device keeps getting its pushes when the app is
 * closed: `pushes` counts them, `shown()` says what its notifications say now.
 */
export async function pushable(page) {
  const context = page.context();
  await context.grantPermissions(['notifications'], { origin: BASE });
  const ecdh = createECDH('prime256v1');
  ecdh.generateKeys();
  const auth = randomBytes(16);
  const path = `/${b64(randomBytes(9))}`;
  const subscription = {
    endpoint: `http://localhost:${server.address().port}${path}`,
    keys: { p256dh: b64(ecdh.getPublicKey()), auth: b64(auth) },
  };
  // No push service answers here, so the browser is told it already has this subscription.
  await context.addInitScript((json) => {
    const mine = { endpoint: json.endpoint, toJSON: () => json, unsubscribe: async () => true };
    PushManager.prototype.getSubscription = async () => mine;
    PushManager.prototype.subscribe = async () => mine;
  }, subscription);

  // A page of the same site without the app in it: what is left when the app is closed.
  const outside = await context.newPage();
  await outside.goto(`${BASE}/icon-192.v5.png`);
  await outside.evaluate(async () => {
    await navigator.serviceWorker.register('/sw.js', { scope: '/' });
    await navigator.serviceWorker.ready;
  });
  const cdp = await context.newCDPSession(outside);
  let registrationId;
  cdp.on('ServiceWorker.workerRegistrationUpdated', ({ registrations }) => {
    registrationId = registrations[0]?.registrationId ?? registrationId;
  });
  await cdp.send('ServiceWorker.enable');

  const device = {
    pushes: 0,
    outside,
    shown: () =>
      outside.evaluate(async () => {
        const registration = await navigator.serviceWorker.getRegistration('/');
        const all = await registration.getNotifications();
        return all.map((n) => ({ title: n.title, body: n.body, tag: n.tag, link: n.data?.link, heard: n.data?.heard }));
      }),
    clear: () =>
      outside.evaluate(async () => {
        const registration = await navigator.serviceWorker.getRegistration('/');
        for (const n of await registration.getNotifications()) n.close();
      }),
    async until(what, wanted, seconds = 60) {
      let now;
      for (let i = 0; i < seconds * 4; i++) {
        now = await device.shown();
        if (wanted(now)) return now;
        await outside.waitForTimeout(250);
      }
      throw new Error(`${what}: ${JSON.stringify(now)} after ${device.pushes} pushes`);
    },
  };
  phones.set(path, (body) => {
    device.pushes++;
    const data = open(body, ecdh, auth);
    void cdp.send('ServiceWorker.deliverPushMessage', { origin: BASE, registrationId, data });
  });
  await page.goto(`${BASE}/`);
  await page.waitForFunction(() => localStorage.getItem('sp_relays_joined.2'), null, { timeout: 120_000 });
  return device;
}
