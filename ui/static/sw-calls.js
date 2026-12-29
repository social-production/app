// Calls that reach a closed browser app (ADR 0181), loaded by sw.js. A push arrives when nothing
// can be looked up, so the page writes down who may ring (`services/callers.ts`, in IndexedDB) and
// this checks a call against it: the sender's pass says whose device it is, signed by that person,
// and only the other person of one of your direct chats rings. Everyone else is dropped silently.
// `push/Sender.kt` and `push/Calls.kt` do the same in the Android app.

self.spCalls = (() => {
  const KINDS = ['call', 'missed-call', 'call-over'];
  const PASS_STEPS_MAX = 8;

  const unhex = (text) =>
    Uint8Array.from({ length: text.length / 2 }, (_, i) =>
      parseInt(text.slice(i * 2, i * 2 + 2), 16),
    );
  const same = (a, b) => a.length === b.length && a.every((byte, i) => byte === b[i]);
  /** A key's own 32 bytes, without the prefix and the network location around them. */
  const core = (key) => key.slice(3, 35);

  function signed(person, device) {
    const label = new TextEncoder().encode('sp-pass/1');
    const out = new Uint8Array(label.length + person.length + device.length);
    out.set(label);
    out.set(person, label.length);
    out.set(device, label.length + person.length);
    return out;
  }

  /** The person whose device `from` (39 bytes) is, by the pass shown with the notice
   *  (`pass_proof::check`); its own key without one; null if the pass doesn't hold. */
  function personOf(sodium, from, pass) {
    if (from.length !== 39) return null;
    if (!pass) return from;
    try {
      const person = unhex(pass.person);
      if (person.length !== 39 || !pass.steps.length || pass.steps.length > PASS_STEPS_MAX)
        return null;
      let signer = person;
      for (const step of pass.steps) {
        const device = unhex(step.device);
        const signature = unhex(step.signature);
        const message = signed(person, device);
        if (device.length !== 39) return null;
        if (!sodium.crypto_sign_verify_detached(signature, message, core(signer))) return null;
        signer = device;
      }
      return same(signer, from) ? person : null;
    } catch {
      return null;
    }
  }

  /** Whether you blocked this person, or this device of theirs. */
  function blocked(list, from, person, keyOf) {
    return (list?.blocked ?? []).some((key) => {
      const bytes = core(keyOf(key));
      return same(bytes, core(person)) || same(bytes, core(from));
    });
  }

  /** The caller a call's notice is from, if they may ring this browser. */
  function callerOf(list, notice, person, keyOf) {
    const query = new URLSearchParams(String(notice.link).split('?')[1] ?? '');
    const chat = query.get('conversation');
    const id = query.get('call');
    if (!chat || !id) return null;
    const found = (list?.callers ?? []).find(
      (c) => c.chat === chat && same(core(keyOf(c.person)), core(person)),
    );
    return found ? { ...found, id } : null;
  }

  /** Ring, leave a missed call, or stop ringing. One notification for each call: the missed call
   *  takes the ring's place. */
  async function show(registration, list, notice, caller) {
    const tag = `call:${caller.id}`;
    const shown = await registration.getNotifications({ tag });
    if (notice.kind === 'call-over') {
      for (const n of shown) n.close();
      return;
    }
    const ringing = notice.kind === 'call';
    // The end of the call can come first; it stays.
    if (ringing && shown.length) return;
    const chat = `/messages?conversation=${encodeURIComponent(caller.chat)}`;
    await registration.showNotification(caller.name, {
      body: ringing ? (list.words?.call ?? '') : (list.words?.missed ?? ''),
      icon: caller.face ?? '/icon-192.v5.png',
      badge: '/badge-96.v2.png',
      tag,
      renotify: ringing,
      requireInteraction: ringing,
      ...(ringing
        ? { vibrate: [400, 200, 400, 1500, 400, 200, 400] }
        : { silent: shown.length > 0 }),
      data: { link: ringing ? notice.link : chat },
    });
  }

  const sameKey = (a, b) => same(core(a), core(b));
  return { isCall: (kind) => KINDS.includes(kind), personOf, blocked, callerOf, sameKey, show };
})();
