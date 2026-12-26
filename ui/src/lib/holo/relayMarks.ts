// What this device remembers about its place with the push relays (ADR 0150, 0186), so that it
// doesn't register at every start, and doesn't forget to finish leaving.

/** What was registered last. The number goes up when everyone has to register again: before 2,
 *  relays kept a device's token under the device's key and never found it for the person
 *  (ADR 0181). */
const JOINED = 'sp_relays_joined.2';
/** Some relay may still have this device's token. */
const LEAVING = 'sp_relays_leaving';

function read(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null; // Storage refused: register again; the relays keep the newest.
  }
}

function write(key: string, value: string | null): void {
  try {
    if (value === null) localStorage.removeItem(key);
    else localStorage.setItem(key, value);
  } catch {
    // As above.
  }
}

export const isJoined = (mark: string): boolean => read(JOINED) === mark;

export function rememberJoin(mark: string): void {
  write(JOINED, mark);
  write(LEAVING, null);
}

/** Whether there is anything to take back; from now on this device counts as leaving. */
export function startLeaving(): boolean {
  if (!read(JOINED) && !read(LEAVING)) return false;
  write(LEAVING, '1');
  write(JOINED, null);
  return true;
}

export function markLeft(): void {
  write(LEAVING, null);
}

/** Nothing here was ever registered. */
export function forgetJoin(): true {
  write(JOINED, null);
  markLeft();
  return true;
}
