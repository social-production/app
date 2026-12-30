/**
 * Opt-in timing of what the app asks, to find slow reads: `localStorage['sp-trace'] = '1'` logs
 * each call's name and milliseconds to the console as `[sp-trace] fn ms` (a warning, which the
 * lint allows), and keeps when each began and ended in `window.spTrace` for a test to read. Off by default.
 */
interface Traced {
  what: string;
  from: number;
  /** Missing while it is under way. */
  to?: number;
}

function tracing(): boolean {
  try {
    return globalThis.localStorage?.getItem('sp-trace') === '1';
  } catch {
    return false;
  }
}

const list = (): Traced[] => ((globalThis as { spTrace?: Traced[] }).spTrace ??= []);

/** Something happened, at this moment. */
export function mark(what: string): void {
  if (tracing()) list().push({ what, from: performance.now(), to: performance.now() });
}

export async function traced<T>(what: string, call: () => Promise<T>): Promise<T> {
  if (!tracing()) return call();
  const one: Traced = { what, from: performance.now() };
  list().push(one);
  try {
    return await call();
  } finally {
    one.to = performance.now();
    console.warn(`[sp-trace] ${what} ${Math.round(one.to - one.from)}`);
  }
}
