// Where a call's sound comes out on the Android app (native CallSound.kt, `window.SpSound`): its page
// can't choose an output itself.

interface Bridge {
  speaker(on: boolean): boolean;
  done(): void;
}

function bridge(): Bridge | null {
  if (typeof window === 'undefined') return null;
  return (window as unknown as { SpSound?: Bridge }).SpSound ?? null;
}

/** False in browsers, on computers and in an app from before this. */
export const phonePicksSpeaker = (): boolean => bridge() !== null;

export function phoneSpeaker(on: boolean): boolean {
  try {
    return bridge()?.speaker(on) ?? false;
  } catch {
    return false;
  }
}

export function phoneSoundDone(): void {
  try {
    bridge()?.done();
  } catch {
    /* The phone decides by itself once the call's microphone is closed. */
  }
}
