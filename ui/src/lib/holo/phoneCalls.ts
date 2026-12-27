// Calls that reach a closed Android app (ADR 0181). A push wakes the native side (`Calls.kt`),
// which rings by itself; the page learns about that call here, shows the call screen, and says
// when the ringing is over. All through `window.SpPush`, as push itself (holo/phonePush.ts).

interface Bridge {
  /** JSON: who may ring this phone while the app is closed. */
  setCallers?(list: string): void;
  /** JSON: the call this phone rings for now, or null. */
  call?(): string | null;
  /** Stop ringing for `id`; `live` when it was answered in the app. */
  ringOver?(id: string, live: boolean): void;
  /** The call left the screen (`over`: and has ended): the lock screen closes over the app. */
  callGone?(over: boolean): void;
  /** Open the system's page for showing calls over the lock screen (Android 14 and later). */
  askFullScreen?(): void;
}

export interface PhoneCall {
  id: string;
  chat: string;
  name: string;
  /**
   * `ringing`: the phone rings. `shown`: the app was open, so the page rings. `answer` and
   * `declined`: a button on the notification. `over`: the caller gave up, someone answered
   * elsewhere, or the time ran out.
   */
  state: 'ringing' | 'shown' | 'answer' | 'declined' | 'over';
}

/** An older app has no such functions: it rings as it did. */
function bridge(): Bridge | null {
  return (window as unknown as { SpPush?: Bridge }).SpPush ?? null;
}

export function phoneCall(): PhoneCall | null {
  try {
    const text = bridge()?.call?.();
    return text ? (JSON.parse(text) as PhoneCall) : null;
  } catch {
    return null;
  }
}

/** Hear when `phoneCall()` changed. */
export function onPhoneCall(listener: () => void): () => void {
  window.addEventListener('sp-call', listener);
  return () => window.removeEventListener('sp-call', listener);
}

export function phoneRingOver(id: string, live: boolean): void {
  bridge()?.ringOver?.(id, live);
}

export function phoneCallGone(over: boolean): void {
  bridge()?.callGone?.(over);
}

export function askFullScreenCalls(): void {
  bridge()?.askFullScreen?.();
}

/** Hand the phone its list of callers. False outside the Android app. */
export function setPhoneCallers(list: string): boolean {
  const b = bridge();
  if (!b?.setCallers) return false;
  b.setCallers(list);
  return true;
}
